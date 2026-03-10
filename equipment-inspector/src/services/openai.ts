import OpenAI from "openai";
import { InspectionData } from "../domain/models";
import { sanitizeLog } from "../domain/validation";

const API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY || "";

if (!API_KEY) {
  console.warn(
    "OpenAI API Key is missing. Please set EXPO_PUBLIC_OPENAI_API_KEY in your .env file.",
  );
}

const openai = new OpenAI({
  apiKey: API_KEY,
});

const SYSTEM_PROMPT = `You are an expert equipment inspector and safety compliance officer. 
Analyze the following voice note transcript describing equipment condition and extract a structured inspection report.

Extract the following fields:
- serial_number (string or null) - if provided by user or from QR code
- equipment_category (one of: Mechanical | Electrical | Safety | HVAC)
- condition (one of: Excellent | Good | Needs Attention | Critical)
- inspection_type (string) - infer from context: "Routine", "Maintenance", "Safety", "Compliance"
- compliance_status (string) - based on condition: "Compliant", "Non-Compliant", "Pending Review"
- condition_summary (string) - concise summary of overall equipment state  
- safety_concerns (list of strings) - any safety hazards or risks identified
- maintenance_actions (list of strings) - recommended maintenance tasks
- replacement_parts_needed (list of strings) - parts that need replacing
- percent_functional (number 0-100) - estimated functional capacity
- tags (list of relevant tags for categorization)
- confidence (number 0-1, likelihood of extraction accuracy)

Output the result as a raw JSON object ONLY.
If information is missing, use sensible defaults (e.g. condition "Good", equipment_category "Mechanical").
Ensure percent_functional is a number.
Be conservative with critical conditions - only use "Critical" for serious safety hazards.`;

export async function processInspectionLog(
  audioUri: string,
  qrCodeData?: string | null,
): Promise<InspectionData> {
  try {
    const transcription = await openai.audio.transcriptions.create({
      file: audioUri as any,
      model: "whisper-1",
      response_format: "text",
    });

    let userPrompt = `Transcription: ${transcription}`;
    if (qrCodeData) {
      userPrompt += `\n\nQR Code Data: ${qrCodeData}`;
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new Error("Empty response from OpenAI");
    }

    const parsed = JSON.parse(responseText);
    const sanitized = sanitizeLog(parsed);

    return {
      ...sanitized,
    };
  } catch (error) {
    console.error("OpenAI Error:", error);
    throw new Error(
      `Failed to process audio: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}

export async function processTextInput(
  textInput: string,
): Promise<InspectionData> {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Text Input: ${textInput}` },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new Error("Empty response from OpenAI");
    }

    const parsed = JSON.parse(responseText);
    const sanitized = sanitizeLog(parsed);

    return {
      ...sanitized,
    };
  } catch (error) {
    console.error("OpenAI Text Error:", error);
    throw new Error(
      `Failed to process text: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
}

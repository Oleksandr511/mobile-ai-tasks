import OpenAI from "openai";
import { MeetingPlanner } from "../domain/planner";
import {
  Constraint,
  AgentChunk,
  ConstraintType,
  ProposedTime,
  TimeConstraint,
} from "../domain/models";
import {
  CoordinationRepository,
  ParticipantRepository,
  AvailabilityRepository,
  ConstraintRepository,
} from "../data/database";
import { createId } from "../utils/id";

export class OpenAIAgentService {
  private planner: MeetingPlanner;
  private openai: OpenAI;

  constructor(
    private coordinationRepo: CoordinationRepository,
    private participantRepo: ParticipantRepository,
    private availabilityRepo: AvailabilityRepository,
    private constraintRepo: ConstraintRepository,
  ) {
    this.planner = new MeetingPlanner();
    const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

    if (!apiKey || apiKey === "YOUR_OPENAI_API_KEY_HERE") {
      console.warn(
        "OpenAI API Key is missing! Set EXPO_PUBLIC_OPENAI_API_KEY in .env",
      );
    }

    this.openai = new OpenAI({
      apiKey: apiKey || "dummy-key",
    });
  }

  async *sendMessage(
    coordinationId: string,
    userMessage: string,
    history: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [],
  ): AsyncIterable<AgentChunk> {
    const coordination = await this.coordinationRepo.getById(coordinationId);
    if (!coordination) {
      yield { type: "text", content: "Coordination not found." };
      return;
    }

    const participants =
      await this.participantRepo.getByCoordinationId(coordinationId);
    const existingConstraints =
      await this.constraintRepo.getByCoordinationId(coordinationId);

    const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
      {
        type: "function",
        function: {
          name: "add_constraint",
          description:
            "Add a scheduling constraint or preference for the meeting",
          parameters: {
            type: "object",
            properties: {
              description: {
                type: "string",
                description: "Human readable description of the constraint",
              },
              constraintType: {
                type: "string",
                enum: [
                  "time_preference",
                  "day_preference",
                  "availability_window",
                ],
                description: "Type of constraint",
              },
              startTime: {
                type: "string",
                description:
                  "Start time in ISO format (optional, for time-based constraints)",
              },
              endTime: {
                type: "string",
                description:
                  "End time in ISO format (optional, for time-based constraints)",
              },
            },
            required: ["description", "constraintType"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "get_proposals",
          description:
            "Get current meeting time proposals based on availability and constraints",
          parameters: {
            type: "object",
            properties: {},
            required: [],
          },
        },
      },
    ];

    const systemPrompt = `You are a meeting coordination assistant helping the host find the best time for "${coordination.title}".
Your goal is to help find a time slot of ${coordination.duration} minutes in the ${coordination.timezone} timezone.

There are ${participants.length} participants.
Current constraints: ${existingConstraints.length > 0 ? existingConstraints.map((c) => c.description).join(", ") : "None"}.

Guidelines:
1. ALWAYS use get_proposals after adding constraints to show updated options.
2. Be polite and concise.
3. If no times are found, explain why and suggest adjusting constraints.
4. When a user expresses a preference, add it as a constraint first.
5. If you receive a "Data updated" message, use get_proposals to fetch fresh availability.`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history,
      { role: "user", content: userMessage },
    ];

    try {
      const stream = await this.openai.chat.completions.create({
        model: "gpt-4-turbo",
        messages,
        tools,
        stream: true,
        temperature: 0.3,
      });

      let toolCallBuffer: any = null;
      let contentBuffer = "";

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          contentBuffer += delta.content;
          yield { type: "text", content: delta.content };
        }

        if (delta?.tool_calls) {
          for (const toolCall of delta.tool_calls) {
            if (toolCall.function?.name) {
              toolCallBuffer = {
                id: toolCall.id,
                name: toolCall.function.name,
                arguments: toolCall.function.arguments || "",
              };
            } else if (toolCallBuffer && toolCall.function?.arguments) {
              toolCallBuffer.arguments += toolCall.function.arguments;
            }
          }
        }

        if (
          toolCallBuffer &&
          chunk.choices[0]?.finish_reason === "tool_calls"
        ) {
          const result = await this.executeTool(
            coordinationId,
            toolCallBuffer.name,
            JSON.parse(toolCallBuffer.arguments),
          );

          yield {
            type: "tool_result",
            toolName: toolCallBuffer.name,
            content: result,
          };

          // Continue the conversation with the tool result
          const followUpMessages = [
            ...messages,
            {
              role: "assistant" as const,
              content: contentBuffer,
              tool_calls: [
                {
                  id: toolCallBuffer.id,
                  type: "function" as const,
                  function: {
                    name: toolCallBuffer.name,
                    arguments: toolCallBuffer.arguments,
                  },
                },
              ],
            },
            {
              role: "tool" as const,
              tool_call_id: toolCallBuffer.id,
              content: result,
            },
          ];

          // Get follow-up response
          const followUpStream = await this.openai.chat.completions.create({
            model: "gpt-4-turbo",
            messages: followUpMessages,
            tools,
            stream: true,
            temperature: 0.3,
          });

          for await (const followUpChunk of followUpStream) {
            const followUpDelta = followUpChunk.choices[0]?.delta;
            if (followUpDelta?.content) {
              yield { type: "text", content: followUpDelta.content };
            }
          }

          toolCallBuffer = null;
          contentBuffer = "";
        }
      }
    } catch (error) {
      console.error("OpenAI Error:", error);
      yield {
        type: "text",
        content:
          "Sorry, I encountered an error processing your request. Please try again.",
      };
    }
  }

  private async executeTool(
    coordinationId: string,
    name: string,
    args: any,
  ): Promise<string> {
    try {
      switch (name) {
        case "add_constraint": {
          const constraint: Omit<Constraint, "id"> = {
            coordinationId,
            description: args.description,
            type: args.constraintType as ConstraintType,
            values: {
              startTime: args.startTime,
              endTime: args.endTime,
            },
            createdAt: new Date().toISOString(),
          };

          const constraintToSave: Constraint = {
            ...constraint,
            id: createId(),
          };

          await this.constraintRepo.save(constraintToSave);

          return `Added constraint: ${args.description}`;
        }

        case "get_proposals": {
          const availability =
            await this.availabilityRepo.getByCoordinationId(coordinationId);
          const participants =
            await this.participantRepo.getByCoordinationId(coordinationId);
          const coordination =
            await this.coordinationRepo.getById(coordinationId);
          const constraints =
            await this.constraintRepo.getByCoordinationId(coordinationId);

          if (!coordination) {
            return "Coordination not found";
          }

          // Convert Constraint to TimeConstraint for planner
          const timeConstraints: TimeConstraint[] = constraints.map((c) => ({
            type: c.type,
            description: c.description,
            values: c.values,
          }));

          const proposals = this.planner.rankMeetingTimes(
            availability,
            coordination,
            participants,
            timeConstraints,
          );

          if (proposals.length === 0) {
            return "No meeting times found that work for all participants with current constraints.";
          }

          const topProposals = proposals.slice(0, 3);
          const proposalText = topProposals
            .map((p: ProposedTime, i: number) => {
              const score = Math.round(p.score * 100);
              return `${i + 1}. ${p.startUtc} - ${p.endUtc} (${score}% match)\n   ${p.reasoning}`;
            })
            .join("\n\n");

          return `Here are the best meeting times:\n\n${proposalText}`;
        }

        default:
          return `Unknown tool: ${name}`;
      }
    } catch (error) {
      console.error(`Tool execution error for ${name}:`, error);
      return `Error executing ${name}: ${error instanceof Error ? error.message : "Unknown error"}`;
    }
  }
}

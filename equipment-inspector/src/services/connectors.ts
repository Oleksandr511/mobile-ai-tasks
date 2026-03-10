import { DestinationConnector, JobsiteEntry } from "../domain/models";

export class HttpConnector implements DestinationConnector {
  id = "http-webhook";
  name = "Generic Webhook";

  constructor(private url: string) {}

  async upload(media: { photoUri: string; audioUri?: string }, metadata: JobsiteEntry): Promise<boolean> {
    try {
      // In a real app, we'd use FormData for file uploads
      // For this task, we'll simulate sending the metadata + file URIs
      const response = await fetch(this.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          media,
          metadata,
        }),
      });

      return response.ok;
    } catch (error) {
      console.error("HTTP Upload Error:", error);
      return false;
    }
  }
}

export class MockProcoreConnector implements DestinationConnector {
  id = "procore-stub";
  name = "Procore (Mock)";

  async upload(media: { photoUri: string; audioUri?: string }, metadata: JobsiteEntry): Promise<boolean> {
    console.log("[Mock Procore] Uploading to Procore...", {
      projectId: metadata.structuredLog.project || "default",
      photo: media.photoUri,
      status: metadata.structuredLog.status,
    });
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return true; // Always succeeds in mock
  }
}

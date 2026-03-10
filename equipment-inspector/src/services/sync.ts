import * as Network from "expo-network";
import { getPendingEntries, updateEntryStatus } from "./database";
import { HttpConnector, MockProcoreConnector } from "./connectors";

// In a real app, this would be configured globally
const CONNECTORS = [
  new HttpConnector("https://webhook.site/299c279a-1111-4444-8888-eb8f7e6f6655"), // Placeholder real URL
  new MockProcoreConnector(),
];

export async function syncPendingEntries() {
  const networkState = await Network.getNetworkStateAsync();
  
  // Relax check for simulators where isInternetReachable might be unreliable
  const isConnected = networkState.isConnected;
  // If isInternetReachable is null/undefined, we assume true if isConnected is true
  const isReachable = networkState.isInternetReachable ?? isConnected;

  if (!isConnected || !isReachable) {
    console.log("[Sync] Skipping sync: no network", { isConnected, isReachable });
    return;
  }

  const pending = await getPendingEntries();
  if (pending.length === 0) {
    console.log("[Sync] No pending entries to sync");
    return;
  }

  console.log(`[Sync] Attempting to sync ${pending.length} entries`);

  for (const entry of pending) {
    console.log(`[Sync] Syncing entry ${entry.id}...`);
    const failedConnectors: string[] = [];

    for (const connector of CONNECTORS) {
      try {
        console.log(`[Sync] Using connector ${connector.name}...`);
        const success = await connector.upload(
          { photoUri: entry.photoUri, audioUri: entry.audioUri },
          entry
        );
        console.log(`[Sync] Connector ${connector.name} result:`, success);
        if (!success) {
          failedConnectors.push(connector.name);
        }
      } catch (error) {
        console.error(`[Sync] Connector ${connector.id} failed for entry ${entry.id}:`, error);
        failedConnectors.push(connector.name);
      }
    }

    if (failedConnectors.length === 0) {
      console.log(`[Sync] Entry ${entry.id} synced successfully to all connectors`);
      await updateEntryStatus(entry.id, "Uploaded");
    } else {
      const reason = `Failed to sync with: ${failedConnectors.join(", ")}`;
      console.log(`[Sync] Entry ${entry.id} failed sync: ${reason}`);
      await updateEntryStatus(entry.id, "Failed", reason);
    }
  }
}

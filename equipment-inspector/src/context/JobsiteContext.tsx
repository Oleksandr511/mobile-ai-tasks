import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { JobsiteEntry } from "../domain/models";
import { 
  getAllEntries as fetchAllEntries, 
  saveEntry as dbSaveEntry, 
  deleteEntry as dbDeleteEntry 
} from "../services/database";
import { syncPendingEntries as performSync } from "../services/sync";

interface JobsiteContextType {
  entries: JobsiteEntry[];
  isLoading: boolean;
  isSyncing: boolean;
  refreshEntries: () => Promise<void>;
  saveEntry: (entry: JobsiteEntry) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  sync: () => Promise<void>;
}

const JobsiteContext = createContext<JobsiteContextType | undefined>(undefined);

export function JobsiteProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<JobsiteEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshEntries = useCallback(async () => {
    setIsLoading(true);
    try {
      const allEntries = await fetchAllEntries();
      setEntries(allEntries);
    } catch (error) {
      console.error("Failed to refresh entries:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveEntry = useCallback(async (entry: JobsiteEntry) => {
    try {
      await dbSaveEntry(entry);
      await refreshEntries();
    } catch (error) {
      console.error("Failed to save entry:", error);
      throw error;
    }
  }, [refreshEntries]);

  const deleteEntry = useCallback(async (id: string) => {
    try {
      await dbDeleteEntry(id);
      await refreshEntries();
    } catch (error) {
      console.error("Failed to delete entry:", error);
      throw error;
    }
  }, [refreshEntries]);

  const sync = useCallback(async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await performSync();
      await refreshEntries();
    } catch (error) {
      console.error("Sync failed:", error);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, refreshEntries]);

  useEffect(() => {
    refreshEntries();
  }, [refreshEntries]);

  return (
    <JobsiteContext.Provider
      value={{
        entries,
        isLoading,
        isSyncing,
        refreshEntries,
        saveEntry,
        deleteEntry,
        sync,
      }}
    >
      {children}
    </JobsiteContext.Provider>
  );
}

export function useJobsite() {
  const context = useContext(JobsiteContext);
  if (context === undefined) {
    throw new Error("useJobsite must be used within a JobsiteProvider");
  }
  return context;
}

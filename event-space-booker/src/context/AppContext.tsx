import React, { createContext, useContext, useEffect, useState } from "react";
import { SQLiteDatabase, openDatabaseAsync } from "expo-sqlite";
import {
  initializeDatabase,
  CoordinationRepository,
  ParticipantRepository,
  AvailabilityRepository,
  ConstraintRepository,
} from "../data/database";
import { OpenAIAgentService } from "../services/openaiAgentService";

interface AppContextType {
  db: SQLiteDatabase | null;
  coordinationRepo: CoordinationRepository | null;
  participantRepo: ParticipantRepository | null;
  availabilityRepo: AvailabilityRepository | null;
  constraintRepo: ConstraintRepository | null;
  agentService: OpenAIAgentService | null;
  isLoading: boolean;
  error: string | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [repos, setRepos] = useState<{
    coordination: CoordinationRepository;
    participant: ParticipantRepository;
    availability: AvailabilityRepository;
    constraint: ConstraintRepository;
  } | null>(null);
  const [agentService, setAgentService] = useState<OpenAIAgentService | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function setup() {
      try {
        const database = await openDatabaseAsync("findtime.db");
        await initializeDatabase(database);

        const coordination = new CoordinationRepository(database);
        const participant = new ParticipantRepository(database);
        const availability = new AvailabilityRepository(database);
        const constraint = new ConstraintRepository(database);

        setDb(database);
        setRepos({ coordination, participant, availability, constraint });
        setAgentService(
          new OpenAIAgentService(
            coordination,
            participant,
            availability,
            constraint,
          ),
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to initialize database",
        );
      } finally {
        setIsLoading(false);
      }
    }
    setup();
  }, []);

  return (
    <AppContext.Provider
      value={{
        db,
        coordinationRepo: repos?.coordination ?? null,
        participantRepo: repos?.participant ?? null,
        availabilityRepo: repos?.availability ?? null,
        constraintRepo: repos?.constraint ?? null,
        agentService,
        isLoading,
        error,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
};

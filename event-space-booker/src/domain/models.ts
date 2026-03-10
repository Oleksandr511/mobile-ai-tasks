/**
 * Core domain models for the Find Time Coordinator app
 * All timestamps stored in UTC internally
 */

export type CoordinationStatus =
  | "draft"
  | "collecting"
  | "proposing"
  | "confirmed"
  | "cancelled";

/**
 * Coordination: represents a meeting time coordination session for 2-5 people
 */
export interface Coordination {
  id: string;
  title: string; // meeting title/description
  duration: number; // duration in minutes (15, 30, 60)
  timezone: string; // IANA timezone, e.g., 'America/New_York'
  status: CoordinationStatus;
  createdAt: string; // ISO 8601 UTC
  updatedAt: string; // ISO 8601 UTC
}

/**
 * Participant: a person involved in the meeting coordination
 */
export interface Participant {
  id: string;
  coordinationId: string;
  name: string;
  email: string;
  createdAt: string; // ISO 8601 UTC
}

/**
 * AvailabilityWindow: a time window when a participant is available
 */
export interface AvailabilityWindow {
  id: string;
  coordinationId: string;
  participantId: string;
  startUtc: string; // ISO 8601 UTC
  endUtc: string; // ISO 8601 UTC
  createdAt: string; // ISO 8601 UTC
}

/**
 * ProposedTime: an AI-suggested meeting time with scoring and reasoning
 */
export interface ProposedTime {
  startUtc: string; // ISO 8601 UTC
  endUtc: string; // ISO 8601 UTC
  score: number; // 0-1, higher is better match
  reasoning: string; // why this time was recommended
  conflictingParticipants?: string[]; // participant IDs with conflicts
  availableParticipants: string[]; // participant IDs who are available
}

/**
 * TimeConstraint: user-defined preferences for meeting scheduling
 */
export interface TimeConstraint {
  type:
    | "prefer_time"
    | "avoid_time"
    | "prefer_day"
    | "avoid_day"
    | "this_week_only"
    | "custom";
  description: string; // human-readable, e.g., "Prefer afternoons"
  values?: Record<string, unknown>; // flexible structure for different constraint types
}

/**
 * Agent tool call result: structured data from AI agent tools
 */
export interface ToolCallResult {
  toolName: "rankMeetingTimes" | "summarizeConflicts" | "analyzeAvailability";
  result: unknown;
  reasoning?: string;
}

/**
 * Meeting time ranking criteria and results
 */
export interface MeetingTimeRanking {
  proposedTimes: ProposedTime[];
  totalCombinations: number;
  bestMatchScore: number;
  conflictsSummary: string;
  recommendations: string[];
}

/**
 * Availability analysis: comprehensive view of participant availability
 */
export interface AvailabilityAnalysis {
  totalWindows: number;
  participantCoverage: Record<string, number>; 
  timeZoneDistribution: Record<string, number>; 
  commonAvailableSlots: Array<{
    startUtc: string;
    endUtc: string;
    participantCount: number;
    participantIds: string[];
  }>;
  conflicts: Array<{
    participantId: string;
    conflictReason: string;
  }>;
}

/**
 * Constraint types for meeting scheduling
 */
export type ConstraintType =
  | "prefer_time"
  | "avoid_time"
  | "prefer_day"
  | "avoid_day"
  | "this_week_only"
  | "custom";

/**
 * Constraint: user-defined scheduling constraints
 */
export interface Constraint {
  id: string;
  coordinationId: string;
  type: ConstraintType;
  description: string;
  values?: Record<string, unknown>;
  createdAt?: string;
}

/**
 * Agent chunk types for streaming responses
 */
export type AgentChunk =
  | { type: "text"; content: string }
  | { type: "tool_call"; toolName: string; content: string }
  | { type: "tool_result"; toolName: string; content: string }
  | { type: "proposals"; content: string; proposals: ProposedTime[] };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string; // ISO 8601 UTC
}

export interface ChatContent {
  role: "user" | "assistant";
  content: string;
}

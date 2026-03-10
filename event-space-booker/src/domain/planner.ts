import { DateTime } from "luxon";
import {
  Coordination,
  Participant,
  AvailabilityWindow,
  ProposedTime,
  TimeConstraint,
} from "./models";

/**
 * MeetingPlanner: Core business logic for finding optimal meeting times
 * Implements the "AI agent" layer for the Find Time Coordinator
 */
export class MeetingPlanner {
  /**
   * rankMeetingTimes: Primary tool for finding and ranking potential meeting times
   * Returns top meeting time options based on participant availability
   */
  rankMeetingTimes(
    availabilityWindows: AvailabilityWindow[],
    coordination: Coordination,
    participants: Participant[],
    constraints: TimeConstraint[] = [],
  ): ProposedTime[] {
    if (availabilityWindows.length === 0 || participants.length === 0) {
      return [];
    }

    // Find all possible time slots that could work
    const candidateSlots = this.generateCandidateSlots(
      availabilityWindows,
      coordination,
      constraints,
    );

    // Score each slot based on participant availability and constraints
    const scoredProposals = candidateSlots.map((slot) => {
      const availability = this.analyzeSlotAvailability(
        slot,
        availabilityWindows,
        participants,
      );

      const score = this.calculateScore(
        availability,
        participants.length,
        constraints,
      );

      return {
        startUtc: slot.startUtc,
        endUtc: slot.endUtc,
        score,
        reasoning: this.generateReasoning(availability, constraints),
        availableParticipants: availability.available,
        conflictingParticipants: availability.conflicts.map(
          (c) => c.participantId,
        ),
      };
    });

    // Sort by score (highest first) and return top options
    return scoredProposals.sort((a, b) => b.score - a.score).slice(0, 3); // Return top 3 options
  }

  /**
   * summarizeConflicts: Tool for explaining why certain participants can't attend
   */
  summarizeConflicts(
    participants: Participant[],
    proposedTime: ProposedTime,
  ): string {
    if (
      !proposedTime.conflictingParticipants ||
      proposedTime.conflictingParticipants.length === 0
    ) {
      return "No conflicts - all participants are available!";
    }

    const conflictingNames = proposedTime.conflictingParticipants
      .map((participantId) => {
        const participant = participants.find((p) => p.id === participantId);
        return participant ? participant.name : "Unknown";
      })
      .filter((name) => name !== "Unknown");

    if (conflictingNames.length === 1) {
      return `${conflictingNames[0]} has a scheduling conflict for this time.`;
    } else {
      const lastName = conflictingNames.pop();
      return `${conflictingNames.join(", ")} and ${lastName} have scheduling conflicts for this time.`;
    }
  }

  /**
   * analyzeAvailability: Tool for understanding overall participant availability patterns
   */
  analyzeAvailability(
    availabilityWindows: AvailabilityWindow[],
    participants: Participant[],
  ) {
    const analysis = {
      totalWindows: availabilityWindows.length,
      participantCoverage: {} as Record<string, number>,
      overlappingSlots: [] as {
        startUtc: string;
        endUtc: string;
        participantCount: number;
        participantIds: string[];
      }[],
    };

    // Count availability windows per participant
    participants.forEach((participant) => {
      const count = availabilityWindows.filter(
        (window) => window.participantId === participant.id,
      ).length;
      analysis.participantCoverage[participant.id] = count;
    });

    // Find overlapping time slots
    const sortedWindows = availabilityWindows.sort((a, b) =>
      a.startUtc.localeCompare(b.startUtc),
    );

    // Simple overlap detection (could be optimized)
    for (let i = 0; i < sortedWindows.length; i++) {
      for (let j = i + 1; j < sortedWindows.length; j++) {
        const window1 = sortedWindows[i];
        const window2 = sortedWindows[j];

        const overlap = this.findOverlap(window1, window2);
        if (overlap) {
          // Check if we already have this overlap recorded
          const existingSlot = analysis.overlappingSlots.find(
            (slot) =>
              slot.startUtc === overlap.startUtc &&
              slot.endUtc === overlap.endUtc,
          );

          if (existingSlot) {
            if (!existingSlot.participantIds.includes(window2.participantId)) {
              existingSlot.participantIds.push(window2.participantId);
              existingSlot.participantCount =
                existingSlot.participantIds.length;
            }
          } else {
            analysis.overlappingSlots.push({
              startUtc: overlap.startUtc,
              endUtc: overlap.endUtc,
              participantCount: 2,
              participantIds: [window1.participantId, window2.participantId],
            });
          }
        }
      }
    }

    return analysis;
  }

  private generateCandidateSlots(
    availabilityWindows: AvailabilityWindow[],
    coordination: Coordination,
    constraints: TimeConstraint[],
  ) {
    const candidates: { startUtc: string; endUtc: string }[] = [];
    const durationMs = coordination.duration * 60 * 1000; // Convert minutes to milliseconds

    // For each availability window, generate potential start times
    availabilityWindows.forEach((window) => {
      const windowStart = DateTime.fromISO(window.startUtc);
      const windowEnd = DateTime.fromISO(window.endUtc);
      const windowDurationMs = windowEnd.toMillis() - windowStart.toMillis();

      if (windowDurationMs >= durationMs) {
        // Generate slots every 15 minutes within this window
        let currentTime = windowStart;
        while (currentTime.plus({ milliseconds: durationMs }) <= windowEnd) {
          const slotEnd = currentTime.plus({ milliseconds: durationMs });

          candidates.push({
            startUtc: currentTime.toISO()!,
            endUtc: slotEnd.toISO()!,
          });

          currentTime = currentTime.plus({ minutes: 15 });
        }
      }
    });

    // Remove duplicates
    const uniqueCandidates = candidates.filter((candidate, index, array) => {
      return (
        array.findIndex(
          (c) =>
            c.startUtc === candidate.startUtc && c.endUtc === candidate.endUtc,
        ) === index
      );
    });

    return uniqueCandidates;
  }

  private analyzeSlotAvailability(
    slot: { startUtc: string; endUtc: string },
    availabilityWindows: AvailabilityWindow[],
    participants: Participant[],
  ) {
    const available: string[] = [];
    const conflicts: { participantId: string; reason: string }[] = [];

    participants.forEach((participant) => {
      const participantWindows = availabilityWindows.filter(
        (window) => window.participantId === participant.id,
      );

      const isAvailable = participantWindows.some((window) => {
        const windowStart = DateTime.fromISO(window.startUtc);
        const windowEnd = DateTime.fromISO(window.endUtc);
        const slotStart = DateTime.fromISO(slot.startUtc);
        const slotEnd = DateTime.fromISO(slot.endUtc);

        return slotStart >= windowStart && slotEnd <= windowEnd;
      });

      if (isAvailable) {
        available.push(participant.id);
      } else {
        conflicts.push({
          participantId: participant.id,
          reason: "Not available during this time",
        });
      }
    });

    return { available, conflicts };
  }

  private calculateScore(
    availability: {
      available: string[];
      conflicts: { participantId: string; reason: string }[];
    },
    totalParticipants: number,
    constraints: TimeConstraint[],
  ): number {
    const availabilityRatio = availability.available.length / totalParticipants;

    // Base score from participant availability (0.0 to 1.0)
    let score = availabilityRatio;

    // Bonus for having all participants
    if (availability.available.length === totalParticipants) {
      score += 0.1; // 10% bonus
    }

    // Apply constraint penalties/bonuses
    constraints.forEach((constraint) => {
      switch (constraint.type) {
        case "prefer_time":
          // Could implement time preference logic
          break;
        case "avoid_time":
          // Could implement time avoidance logic
          break;
      }
    });

    return Math.min(score, 1.0); // Cap at 1.0
  }

  private generateReasoning(
    availability: {
      available: string[];
      conflicts: { participantId: string; reason: string }[];
    },
    constraints: TimeConstraint[],
  ): string {
    const availableCount = availability.available.length;
    const conflictCount = availability.conflicts.length;

    if (conflictCount === 0) {
      return "Perfect match - all participants are available!";
    } else if (availableCount > conflictCount) {
      return `Good option - ${availableCount} out of ${availableCount + conflictCount} participants available`;
    } else {
      return `Limited availability - only ${availableCount} participants can attend`;
    }
  }

  private findOverlap(
    window1: AvailabilityWindow,
    window2: AvailabilityWindow,
  ): { startUtc: string; endUtc: string } | null {
    const start1 = DateTime.fromISO(window1.startUtc);
    const end1 = DateTime.fromISO(window1.endUtc);
    const start2 = DateTime.fromISO(window2.startUtc);
    const end2 = DateTime.fromISO(window2.endUtc);

    const overlapStart = start1 > start2 ? start1 : start2;
    const overlapEnd = end1 < end2 ? end1 : end2;

    if (overlapStart < overlapEnd) {
      return {
        startUtc: overlapStart.toISO()!,
        endUtc: overlapEnd.toISO()!,
      };
    }

    return null;
  }
}

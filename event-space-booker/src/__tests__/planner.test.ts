import { MeetingPlanner } from "../domain/planner";
import {
  Coordination,
  Participant,
  AvailabilityWindow,
  ProposedTime,
} from "../domain/models";

describe("MeetingPlanner", () => {
  let planner: MeetingPlanner;

  beforeEach(() => {
    planner = new MeetingPlanner();
  });

  describe("rankMeetingTimes", () => {
    it("should return empty array when no availability windows", () => {
      const coordination: Coordination = {
        id: "coord1",
        title: "Team Meeting",
        duration: 60,
        timezone: "America/New_York",
        status: "draft",
        createdAt: "2025-03-10T00:00:00Z",
        updatedAt: "2025-03-10T00:00:00Z",
      };

      const participants: Participant[] = [
        {
          id: "p1",
          coordinationId: "coord1",
          name: "John Doe",
          email: "john@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "p2",
          coordinationId: "coord1",
          name: "Jane Smith",
          email: "jane@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const proposals = planner.rankMeetingTimes(
        [],
        coordination,
        participants,
      );
      expect(proposals).toEqual([]);
    });

    it("should find optimal meeting times with overlapping availability", () => {
      const coordination: Coordination = {
        id: "coord1",
        title: "Team Meeting",
        duration: 60, // 60 minutes
        timezone: "America/New_York",
        status: "draft",
        createdAt: "2025-03-10T00:00:00Z",
        updatedAt: "2025-03-10T00:00:00Z",
      };

      const participants: Participant[] = [
        {
          id: "p1",
          coordinationId: "coord1",
          name: "John Doe",
          email: "john@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "p2",
          coordinationId: "coord1",
          name: "Jane Smith",
          email: "jane@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const availabilityWindows: AvailabilityWindow[] = [
        // John's availability: 9 AM - 5 PM
        {
          id: "av1",
          coordinationId: "coord1",
          participantId: "p1",
          startUtc: "2025-03-11T14:00:00Z", // 9 AM EST
          endUtc: "2025-03-11T22:00:00Z", // 5 PM EST
          createdAt: "2025-03-10T00:00:00Z",
        },
        // Jane's availability: 10 AM - 3 PM
        {
          id: "av2",
          coordinationId: "coord1",
          participantId: "p2",
          startUtc: "2025-03-11T15:00:00Z", // 10 AM EST
          endUtc: "2025-03-11T20:00:00Z", // 3 PM EST
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const proposals = planner.rankMeetingTimes(
        availabilityWindows,
        coordination,
        participants,
      );

      expect(proposals.length).toBeGreaterThan(0);
      expect(proposals[0].score).toBeGreaterThan(0);
      expect(proposals[0].availableParticipants).toHaveLength(2);
      expect(proposals[0].availableParticipants).toContain("p1");
      expect(proposals[0].availableParticipants).toContain("p2");
    });

    it("should handle partial availability conflicts", () => {
      const coordination: Coordination = {
        id: "coord1",
        title: "Team Meeting",
        duration: 30,
        timezone: "UTC",
        status: "draft",
        createdAt: "2025-03-10T00:00:00Z",
        updatedAt: "2025-03-10T00:00:00Z",
      };

      const participants: Participant[] = [
        {
          id: "p1",
          coordinationId: "coord1",
          name: "Alice",
          email: "alice@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "p2",
          coordinationId: "coord1",
          name: "Bob",
          email: "bob@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "p3",
          coordinationId: "coord1",
          name: "Charlie",
          email: "charlie@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const availabilityWindows: AvailabilityWindow[] = [
        // Alice: 9-11 AM
        {
          id: "av1",
          coordinationId: "coord1",
          participantId: "p1",
          startUtc: "2025-03-11T09:00:00Z",
          endUtc: "2025-03-11T11:00:00Z",
          createdAt: "2025-03-10T00:00:00Z",
        },
        // Bob: 10 AM - 12 PM
        {
          id: "av2",
          coordinationId: "coord1",
          participantId: "p2",
          startUtc: "2025-03-11T10:00:00Z",
          endUtc: "2025-03-11T12:00:00Z",
          createdAt: "2025-03-10T00:00:00Z",
        },
        // Charlie: Not available until 2 PM
        {
          id: "av3",
          coordinationId: "coord1",
          participantId: "p3",
          startUtc: "2025-03-11T14:00:00Z",
          endUtc: "2025-03-11T16:00:00Z",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const proposals = planner.rankMeetingTimes(
        availabilityWindows,
        coordination,
        participants,
      );

      // Should find time for Alice & Bob (10-10:30 AM) with higher score
      // than time for just Charlie (2-2:30 PM)
      expect(proposals.length).toBeGreaterThan(0);

      const bestProposal = proposals[0];
      expect(bestProposal.availableParticipants.length).toBeGreaterThanOrEqual(
        2,
      );
    });

    it("should prefer times that work for all participants", () => {
      const coordination: Coordination = {
        id: "coord1",
        title: "All-hands Meeting",
        duration: 30,
        timezone: "UTC",
        status: "draft",
        createdAt: "2025-03-10T00:00:00Z",
        updatedAt: "2025-03-10T00:00:00Z",
      };

      const participants: Participant[] = [
        {
          id: "p1",
          coordinationId: "coord1",
          name: "Alice",
          email: "alice@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "p2",
          coordinationId: "coord1",
          name: "Bob",
          email: "bob@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const availabilityWindows: AvailabilityWindow[] = [
        // Both available 2-4 PM
        {
          id: "av1",
          coordinationId: "coord1",
          participantId: "p1",
          startUtc: "2025-03-11T14:00:00Z",
          endUtc: "2025-03-11T16:00:00Z",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "av2",
          coordinationId: "coord1",
          participantId: "p2",
          startUtc: "2025-03-11T14:00:00Z",
          endUtc: "2025-03-11T16:00:00Z",
          createdAt: "2025-03-10T00:00:00Z",
        },
        // Only Alice available 10-11 AM
        {
          id: "av3",
          coordinationId: "coord1",
          participantId: "p1",
          startUtc: "2025-03-11T10:00:00Z",
          endUtc: "2025-03-11T11:00:00Z",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const proposals = planner.rankMeetingTimes(
        availabilityWindows,
        coordination,
        participants,
      );

      expect(proposals.length).toBeGreaterThan(0);

      // Best proposal should have all participants (higher score)
      const bestProposal = proposals[0];
      expect(bestProposal.availableParticipants).toHaveLength(2);
      expect(bestProposal.score).toBeGreaterThan(0.5); // Should be high since everyone can attend
    });
  });

  describe("summarizeConflicts", () => {
    it("should identify scheduling conflicts accurately", () => {
      const participants: Participant[] = [
        {
          id: "p1",
          coordinationId: "coord1",
          name: "Alice",
          email: "alice@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
        {
          id: "p2",
          coordinationId: "coord1",
          name: "Bob",
          email: "bob@example.com",
          createdAt: "2025-03-10T00:00:00Z",
        },
      ];

      const proposedTime: ProposedTime = {
        startUtc: "2025-03-11T15:00:00Z", // 3 PM UTC
        endUtc: "2025-03-11T16:00:00Z", // 4 PM UTC
        score: 0.5,
        reasoning: "Test time",
        availableParticipants: ["p1"],
        conflictingParticipants: ["p2"],
      };

      const summary = planner.summarizeConflicts(participants, proposedTime);

      expect(summary).toContain("Bob");
      expect(summary.toLowerCase()).toContain("conflict");
    });
  });
});

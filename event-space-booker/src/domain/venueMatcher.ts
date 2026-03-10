import {
  Venue,
  VenueAvailability,
  BookingRequirement,
  ProposedVenue,
  EventBooking,
} from "./models";
import { DateTime } from "luxon";

export class VenueMatcher {
  rankVenues(
    venues: Venue[],
    availabilities: VenueAvailability[],
    booking: EventBooking,
    requirements: BookingRequirement[] = [],
  ): ProposedVenue[] {
    if (venues.length === 0) {
      return [];
    }

    const scored = venues.map((venue) =>
      this.scoreVenue(
        venue,
        availabilities.filter((a) => a.venueId === venue.id),
        booking,
        requirements,
      ),
    );

    const validProposals = scored.filter((p) => p.matchScore > 0);

    return validProposals
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 10);
  }

  findAvailableSlots(
    availability: VenueAvailability[],
    eventDuration: number,
    venueId: string,
  ): VenueAvailability[] {
    const venueSlots = availability.filter((a) => a.venueId === venueId);
    const durationMs = eventDuration * 60 * 60 * 1000; // convert hours to ms

    return venueSlots.filter((slot) => {
      const startMs = DateTime.fromISO(slot.startUtc).toMillis();
      const endMs = DateTime.fromISO(slot.endUtc).toMillis();
      return endMs - startMs >= durationMs;
    });
  }

  private scoreVenue(
    venue: Venue,
    availability: VenueAvailability[],
    booking: EventBooking,
    requirements: BookingRequirement[],
  ): ProposedVenue {
    let score = 100; // Start with perfect score
    const reasons: string[] = [];
    const missingRequirements: string[] = [];
    let hasCriticalIssues = false;

    // Check capacity
    const capacityRatio = venue.capacity / booking.guestCount;
    if (capacityRatio < 1) {
      // Venue too small - critical issue
      score = 0;
      hasCriticalIssues = true;
      reasons.push("Insufficient capacity");
      missingRequirements.push("Adequate capacity");
    } else if (capacityRatio < 1.2) {
      // Just enough room
      score -= 10;
      reasons.push("Tight capacity fit");
    } else if (capacityRatio <= 2) {
      // Good fit
      score += 10;
      reasons.push("Good capacity match");
    } else {
      // Too big, wasteful
      score -= 5;
      reasons.push("Over-capacity");
    }

    // Check availability first - critical requirement
    const availableSlots = this.findAvailableSlots(
      availability,
      booking.eventDuration,
      venue.id,
    );
    if (availableSlots.length === 0) {
      score = 0;
      hasCriticalIssues = true;
      reasons.push("No availability");
      missingRequirements.push("Time availability");
    } else {
      reasons.push(`${availableSlots.length} time slots available`);
    }

    // Only apply other scoring if there are no critical issues
    if (!hasCriticalIssues) {
      // Check equipment requirements
      const requiredEquipment = booking.equipment;
      const missingEquipment = requiredEquipment.filter(
        (eq) =>
          !venue.amenities.some((amenity) =>
            amenity.toLowerCase().includes(eq.toLowerCase()),
          ),
      );

      if (missingEquipment.length > 0) {
        score -= missingEquipment.length * 15;
        missingRequirements.push(...missingEquipment);
        reasons.push(`Missing: ${missingEquipment.join(", ")}`);
      } else if (requiredEquipment.length > 0) {
        reasons.push("All equipment available");
      }

      // Check catering requirement
      if (
        booking.catering &&
        !venue.amenities.includes("kitchen") &&
        !venue.amenities.includes("catering")
      ) {
        score -= 20;
        missingRequirements.push("Catering facilities");
        reasons.push("No catering facilities");
      } else if (booking.catering) {
        reasons.push("Catering facilities available");
      }

      // Price scoring
      const totalCost = venue.pricePerHour * booking.eventDuration;
      const costPerGuest = totalCost / booking.guestCount;

      if (costPerGuest <= 10) {
        score += 15;
        reasons.push("Budget-friendly");
      } else if (costPerGuest <= 25) {
        score += 5;
        reasons.push("Reasonable pricing");
      } else if (costPerGuest >= 100) {
        score -= 20;
        reasons.push("Premium pricing");
      }

      // Preference bonus
      if (venue.isPreferred) {
        score += 20;
        reasons.push("Preferred venue");
      }
    }

    const totalCost = venue.pricePerHour * booking.eventDuration;

    return {
      venue,
      matchScore: Math.max(0, score),
      totalCost,
      reasoning: reasons.join("; "),
      missingRequirements:
        missingRequirements.length > 0 ? missingRequirements : undefined,
      availableSlots,
    };
  }

  calculateCost(venue: Venue, eventDuration: number): number {
    return venue.pricePerHour * eventDuration;
  }

  summarizeSearch(
    proposedVenues: ProposedVenue[],
    booking: EventBooking,
  ): string {
    if (proposedVenues.length === 0) {
      return `No suitable venues found for ${booking.eventName} with ${booking.guestCount} guests.`;
    }

    const bestMatch = proposedVenues[0];
    const totalFound = proposedVenues.length;
    const priceRange = {
      min: Math.min(...proposedVenues.map((p) => p.totalCost)),
      max: Math.max(...proposedVenues.map((p) => p.totalCost)),
    };

    return `Found ${totalFound} venues for ${booking.eventName}. Best match: ${bestMatch.venue.venueName} (Score: ${bestMatch.matchScore}). Price range: $${priceRange.min} - $${priceRange.max}.`;
  }
}

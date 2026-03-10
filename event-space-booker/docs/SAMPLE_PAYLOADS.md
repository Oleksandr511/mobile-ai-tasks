# Sample Event Space Booking Payloads

This document provides sample JSON representations of the data used in the Event Space Booker app.

## 1. EventBooking Object

Represents the main event booking session.

```json
{
  "id": "booking-1741440000000-abcd",
  "eventName": "Annual Corporate Conference",
  "eventDuration": 8,
  "guestCount": 150,
  "catering": true,
  "equipment": ["projector", "sound_system", "stage", "lighting"],
  "timezone": "America/New_York",
  "status": "requested",
  "createdAt": "2025-03-08T10:00:00Z",
  "updatedAt": "2025-03-08T10:30:00Z"
}
```

## 2. Venue Object

Represents an available event venue.

```json
{
  "id": "venue-1741440001000-efgh",
  "bookingId": "booking-1741440000000-abcd",
  "venueName": "Grand Conference Center",
  "location": "Downtown Convention District",
  "capacity": 200,
  "pricePerHour": 500,
  "amenities": [
    "projector",
    "sound_system",
    "stage",
    "lighting",
    "kitchen",
    "wifi",
    "parking"
  ],
  "isPreferred": true
}
```

## 3. VenueAvailability Window

Represents a time slot when a venue is available.

```json
{
  "id": "avail-1741440002000-ijkl",
  "venueId": "venue-1741440001000-efgh",
  "startUtc": "2025-03-15T08:00:00Z",
  "endUtc": "2025-03-15T20:00:00Z"
}
```

## 4. BookingRequirement Object

Represents event requirements and preferences.

```json
{
  "id": "req-1741440003000-mnop",
  "bookingId": "booking-1741440000000-abcd",
  "type": "capacity",
  "description": "Minimum capacity for 150 guests with room for networking",
  "values": {
    "min": 150,
    "networking_space": true
  }
}
```

## 5. ProposedVenue (AI Output)

Represents a suggested venue ranked by the venue matcher.

```json
{
  "venue": {
    "id": "venue-1741440001000-efgh",
    "venueName": "Grand Conference Center",
    "location": "Downtown Convention District",
    "capacity": 200,
    "pricePerHour": 500,
    "amenities": [
      "projector",
      "sound_system",
      "stage",
      "lighting",
      "kitchen",
      "wifi",
      "parking"
    ],
    "isPreferred": true
  },
  "matchScore": 95,
  "totalCost": 4000,
  "reasoning": "Good capacity match; All equipment available; Catering facilities available; Preferred venue",
  "missingRequirements": [],
  "availableSlots": [
    {
      "id": "avail-1741440002000-ijkl",
      "venueId": "venue-1741440001000-efgh",
      "startUtc": "2025-03-15T08:00:00Z",
      "endUtc": "2025-03-15T20:00:00Z"
    }
  ]
}
```

## 6. VenueSearchResult (Complete Response)

Complete venue search result with multiple options.

```json
{
  "matches": [
    {
      "venue": {
        "id": "venue-001",
        "venueName": "Grand Conference Center",
        "location": "Downtown",
        "capacity": 200,
        "pricePerHour": 500,
        "amenities": ["projector", "sound_system", "kitchen"],
        "isPreferred": true
      },
      "matchScore": 95,
      "totalCost": 4000,
      "reasoning": "Perfect match for all requirements",
      "availableSlots": [...]
    },
    {
      "venue": {
        "id": "venue-002",
        "venueName": "Business Center Hall",
        "location": "Midtown",
        "capacity": 180,
        "pricePerHour": 350,
        "amenities": ["projector", "wifi", "parking"],
        "isPreferred": false
      },
      "matchScore": 78,
      "totalCost": 2800,
      "reasoning": "Good capacity; Missing: sound_system, kitchen",
      "missingRequirements": ["sound_system", "Catering facilities"],
      "availableSlots": [...]
    }
  ],
  "searchSummary": "Found 2 venues for Annual Corporate Conference. Best match: Grand Conference Center (Score: 95). Price range: $2800 - $4000."
}
```

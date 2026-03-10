# Find Time Coordinator - AI-Powered Meeting Scheduling

> React Native application for intelligent meeting time coordination using OpenAI agents and constraint-based scheduling

## 🎯 Overview

Find Time Coordinator is a sophisticated meeting scheduling application that uses AI agents to find optimal meeting times for groups. It combines participant availability management, intelligent constraint handling, and OpenAI-powered conversation agents to automate the complex process of coordinating meetings across multiple participants.

**Target Users:** Team leaders, executive assistants, project managers, and anyone who regularly coordinates meetings with multiple participants.

## ⚡ Key Features

### 🤝 **Intelligent Meeting Coordination**

- **Multi-Participant Scheduling**: Coordinate meetings for 2-5 participants
- **Availability Windows**: Flexible time slot management for each participant
- **Constraint Management**: Handle preferences, restrictions, and requirements
- **AI-Powered Suggestions**: OpenAI agents propose optimal meeting times
- **Real-time Optimization**: Dynamic recalculation as availability changes

### 🤖 **OpenAI Agent Integration**

- **Conversational Interface**: Natural language meeting coordination
- **Function Calling**: Structured tool invocation for scheduling operations
- **Streaming Responses**: Real-time AI agent communication
- **Context Awareness**: Maintains conversation history and meeting context
- **Constraint Analysis**: AI understands and processes scheduling preferences

### 📅 **Advanced Scheduling Logic**

- **Conflict Resolution**: Automatic detection and resolution of scheduling conflicts
- **Scoring Algorithm**: Rank meeting proposals based on participant preferences
- **Time Zone Support**: Full IANA timezone handling for global teams
- **Duration Flexibility**: Support for 15, 30, and 60-minute meetings
- **Availability Analysis**: Comprehensive coverage and conflict reporting

### 💡 **Smart Constraints**

- **Preference Types**: Prefer morning/afternoon, avoid specific times
- **Date Ranges**: This week only, next week, or custom ranges
- **Participant-Specific**: Individual constraints and preferences
- **Business Logic**: Working hours, holiday avoidance, travel time

## 🏗️ Architecture

### Technology Stack

- **Frontend**: Expo (React Native) + TypeScript
- **AI Services**: OpenAI GPT-4 with Function Calling
- **Navigation**: Expo Router (file-based routing)
- **State Management**: React Context with repositories
- **Database**: Local persistence with SQLite integration
- **Testing**: Jest with comprehensive domain logic coverage
- **Date/Time**: Luxon for timezone-aware date handling

### Clean Architecture Pattern

```
event-space-booker/
├── app/                    # Navigation & main screens
│   ├── (tabs)/            # Tab-based navigation
│   │   ├── index.tsx      # Meeting coordination home
│   │   └── explore.tsx    # Browse coordinations
│   └── modal.tsx          # Modal screens
├── src/
│   ├── context/           # Dependency injection & state
│   ├── data/              # Repository pattern & persistence
│   ├── domain/            # Pure business logic
│   │   ├── models.ts      # Core domain models
│   │   └── planner.ts     # Meeting planning algorithms
│   ├── services/          # AI agent orchestration
│   ├── ui/                # Feature screens & components
│   └── utils/             # Shared utilities
└── docs/                  # API documentation & samples
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Expo CLI: `npm install -g @expo/cli`
- OpenAI API key with GPT-4 access

### Installation

```bash
cd event-space-booker
npm install
```

### Configuration

1. Copy environment template:

   ```bash
   cp .env.example .env
   ```

2. Add your OpenAI API key to `.env`:
   ```
   EXPO_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here
   ```

### Development

```bash
# Start development server
npm start

# Run tests
npm test

# Type checking
npx tsc --noEmit
```

## 📱 Usage Flow

1. **Create Coordination**: Set meeting title, duration, and timezone
2. **Add Participants**: Invite 2-5 people to the meeting coordination
3. **Collect Availability**: Participants input their available time windows
4. **Set Constraints**: Add preferences like "prefer mornings" or "avoid Fridays"
5. **AI Analysis**: OpenAI agent analyzes all data and proposes optimal times
6. **Review Proposals**: Ranked meeting time suggestions with reasoning
7. **Confirm Meeting**: Select final time and notify all participants

## 🧪 Testing

The project includes comprehensive test coverage for critical scheduling logic:

```bash
npm test
# ✓ 5 tests passing
# - Meeting time ranking algorithms
# - Availability conflict detection
# - Participant preference handling
# - Optimal time selection
# - Edge case handling
```

## 🤖 AI Agent Capabilities

### OpenAI Function Tools

- **`rankMeetingTimes`**: Analyze availability and rank optimal meeting slots
- **`summarizeConflicts`**: Identify and explain scheduling conflicts
- **`analyzeAvailability`**: Comprehensive availability pattern analysis
- **`addConstraint`**: Process natural language scheduling preferences
- **`getProposals`**: Generate meeting time proposals with reasoning

### Conversational Features

- **Natural Language Processing**: "Find a time that works for everyone next week"
- **Context Retention**: Remembers previous conversation and constraints
- **Explanation Generation**: AI explains why certain times are recommended
- **Conflict Resolution**: Suggests solutions when no perfect times exist

## 📊 Scheduling Algorithm

### Meeting Time Scoring

The system scores potential meeting times based on:

- **Availability Match**: How many participants are available
- **Preference Alignment**: Matching stated participant preferences
- **Time Quality**: Business hours vs. early/late times
- **Conflict Severity**: Degree of overlap conflicts
- **Constraint Satisfaction**: Meeting all specified requirements

### Optimization Features

- **Multi-dimensional Ranking**: Considers multiple factors simultaneously
- **Tie-breaking Logic**: Intelligent selection when scores are equal
- **Preference Weighting**: Different constraint types have different priorities
- **Fallback Scenarios**: Graceful degradation when no perfect matches exist

## 🏷️ Core Data Models

### Coordination

```typescript
interface Coordination {
  id: string;
  title: string;
  duration: number; // 15, 30, or 60 minutes
  timezone: string; // IANA timezone
  status: CoordinationStatus;
  createdAt: string; // ISO 8601 UTC
}
```

### ProposedTime

```typescript
interface ProposedTime {
  startUtc: string;
  endUtc: string;
  score: number; // 0-100 optimization score
  reasoning: string; // AI-generated explanation
  participantCount: number;
  conflicts: string[];
}
```

### Constraint Types

- **prefer_time**: Morning, afternoon, evening preferences
- **avoid_time**: Specific times to avoid
- **require_all**: All participants must be available
- **this_week_only**: Limit to current week
- **custom**: Flexible constraint definitions

## 🔌 Integration Points

### OpenAI API

- **Model**: GPT-4 with function calling
- **Streaming**: Real-time conversation responses
- **Tools**: Custom meeting coordination functions
- **Context Management**: Conversation history preservation

### Local Data Layer

- **SQLite**: Local coordination and participant data
- **Repository Pattern**: Clean data access abstraction
- **Offline Support**: Full functionality without network
- **Sync Ready**: Architecture prepared for cloud sync

## 🔒 Privacy & Security

- **Local-First Architecture**: All meeting data stored locally
- **Minimal API Exposure**: Only coordination prompts sent to OpenAI
- **No Calendar Integration**: Avoids complex permission requirements
- **Data Isolation**: Each coordination is independently managed
- **Optional Sync**: Cloud synchronization is configurable, not required

## 🎨 UI/UX Features

- **Clean Interface**: Professional meeting coordination workflow
- **Real-time Updates**: Live updates as availability changes
- **Conversational AI**: Natural language meeting requests
- **Visual Scheduling**: Clear time slot visualization
- **Mobile Optimized**: Touch-friendly interface for mobile use

## 📝 License

MIT License - See LICENSE file for details

- **Capacity Matching**: Automatically filters venues based on guest count requirements
- **Equipment Requirements**: Match venues with necessary AV equipment, staging, etc.
- **Catering Integration**: Support for venues with kitchen/catering facilities
- **Cost Calculator**: Real-time pricing based on event duration and hourly rates
- **Preference System**: Mark preferred venues for priority matching

### 5. Tests

The project includes **9 unit tests** covering core scheduling logic and edge cases.

- **Planner Tests**: Verifies overlap detection, participant ranking, and constraint application.
- **Conflict Summary Tests**: Ensures accurate reporting of participant conflicts.

To run the tests:

```bash
cd find-time-coordinator
npm test
```

### 5. Sample Exported Payloads

Detailed JSON samples for all core entities (Coordination, Participant, Availability, Constraints, and Proposals) can be found in:
👉 [**docs/SAMPLE_PAYLOADS.md**](./docs/SAMPLE_PAYLOADS.md)

---

## Setup & Run

### Prerequisites

- Node.js 18+
- Expo Go app (for physical device testing) or an Emulator (iOS/Android).

### Environment Variables

Create a `.env` file in the root directory:

```
EXPO_PUBLIC_OPENAI_API_KEY=your_api_key_here
```

### Installation

```bash
npm install
```

### Execution

To start the development server:

```bash
npx expo start
```

From the terminal, you can press:

- `i` to open on an **iOS Simulator**
- `a` to open on an **Android Emulator**
- `w` to open in a **Web Browser**

Alternatively, you can run these directly:

```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

## Implementation Highlights

- **OpenAI GPT-4 Integration**: Uses the latest AI model for intelligent meeting coordination with function calling.
- **Timezone Integrity**: Internal UTC storage with dynamic participant-local display using `luxon`.
- **Social Scoring**: The planner penalizes meeting times that fall outside of 8 AM - 10 PM in a participant's local timezone.
- **Constraint Handling**: Supports natural language follow-ups like "Avoid Fridays" or "Prefer mornings".

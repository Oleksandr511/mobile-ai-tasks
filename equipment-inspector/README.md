# Equipment Inspector - AI-Powered Industrial Equipment Assessment

> React Native mobile application for professional equipment inspections with OpenAI-powered report generation

## 🎯 Overview

Equipment Inspector is a mobile application built with Expo/React Native that streamlines industrial equipment inspections. It captures multimodal inspection data (photos, voice notes, text descriptions, QR codes) and uses OpenAI's GPT-4 and Whisper models to generate comprehensive, professional inspection reports.

**Target Users:** Maintenance technicians, safety inspectors, facility managers, and construction professionals.

## ⚡ Key Features

### 📸 **Multimodal Data Capture**

- **Photography**: High-quality equipment photo capture with camera or gallery
- **Voice Recording**: Audio notes transcribed by OpenAI Whisper
- **Text Input**: Manual inspection note entry with keyboard avoidance
- **QR/Barcode Scanning**: Equipment serial number capture (ready for integration)
- **GPS Location**: Automatic location and timestamp capture

### 🤖 **AI-Powered Analysis**

- **OpenAI GPT-4 Turbo**: Converts unstructured notes into structured inspection data
- **Whisper Speech-to-Text**: High-accuracy audio transcription
- **Equipment Categorization**: Automatic classification (Mechanical, Electrical, Safety, HVAC)
- **Condition Assessment**: Four-tier system (Excellent, Good, Needs Attention, Critical)
- **Safety Detection**: Identifies critical safety issues and compliance concerns
- **Maintenance Recommendations**: AI-generated action items and part suggestions

### 📋 **Professional Reporting**

- **Compliance Status**: Automated regulatory compliance assessment
- **Percent Functional**: Quantitative equipment performance scoring
- **Maintenance Actions**: Prioritized maintenance task recommendations
- **Parts Identification**: Specific replacement part suggestions
- **Equipment Summary**: Professional inspection summaries

### 🔧 **Technical Capabilities**

- **Offline-First**: Local data persistence with sync capabilities
- **Real-time Processing**: Instant AI analysis and report generation
- **TypeScript**: Full type safety and development experience
- **Testing**: Comprehensive test coverage with Jest
- **Modular Architecture**: Clean separation of concerns

## 🏗️ Architecture

### Technology Stack

- **Frontend**: Expo (React Native) + TypeScript
- **AI Services**: OpenAI GPT-4 Turbo + Whisper
- **Navigation**: Expo Router (file-based routing)
- **State Management**: React hooks + Context API
- **Storage**: Local persistence with sync connectors
- **Testing**: Jest + React Native Testing Library
- **Permissions**: Camera, Microphone, Location access

### Project Structure

```
equipment-inspector/
├── app/                    # Navigation & screens
│   ├── (tabs)/            # Tab navigation
│   │   ├── index.tsx      # Main inspection screen
│   │   └── entries.tsx    # Inspection history
│   └── modals/            # Modal screens
├── src/
│   ├── components/        # Reusable UI components
│   ├── context/           # Global state management
│   ├── domain/            # Business logic & models
│   ├── hooks/             # Custom React hooks
│   ├── services/          # AI, database, sync services
│   └── utils/             # Utility functions
└── assets/                # Images and static files
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Expo CLI: `npm install -g @expo/cli`
- OpenAI API key with GPT-4 and Whisper access

### Installation

```bash
cd equipment-inspector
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

1. **Capture Equipment Photo**: Take or select photo of equipment
2. **Record Inspection Notes**: Use voice recording or text input
3. **Add Equipment Details**: Scan QR code or enter serial number (optional)
4. **Location Capture**: GPS coordinates automatically captured
5. **AI Processing**: OpenAI analyzes all data and generates report
6. **Review Results**: Complete inspection data with recommendations
7. **Sync & Export**: Data synced to configured endpoints

## 🧪 Testing

The project includes comprehensive test coverage:

```bash
npm test
# ✓ 6 tests passing
# - Inspection data validation
# - Equipment categorization
# - Safety condition detection
# - Compliance assessment
# - Data sanitization
```

## 🔌 API Integration

### OpenAI Services

- **GPT-4 Turbo**: Structured data extraction with JSON mode
- **Whisper**: Audio transcription with high accuracy
- **Function Calling**: Structured inspection data output

### Sync Connectors

- **HTTP Webhook**: Generic HTTP endpoint integration
- **Mock Procore**: Construction management system integration
- **Extensible**: Easy to add new connector types

## 🏷️ Data Models

### InspectionData

```typescript
interface InspectionData {
  equipment_category: EquipmentCategory;
  condition: EquipmentCondition;
  summary: string;
  maintenance_actions: string[];
  replacement_parts: string[];
  safety_concerns: string[];
  compliance_status: ComplianceStatus;
  percent_functional: number;
}
```

### Equipment Categories

- **Mechanical**: Motors, pumps, conveyors, machinery
- **Electrical**: Panels, wiring, controls, lighting
- **Safety**: Fire systems, emergency equipment, PPE
- **HVAC**: Heating, ventilation, air conditioning

### Condition Levels

- **Excellent**: Peak performance, no issues
- **Good**: Normal wear, functioning properly
- **Needs Attention**: Maintenance required soon
- **Critical**: Immediate action required

## 🔒 Privacy & Security

- **Local-First**: All data stored locally on device
- **API Security**: OpenAI API calls use secure HTTPS
- **No Cloud Storage**: Photos and audio stay on device
- **Permission-Based**: Only requests necessary device permissions
- **Configurable Sync**: Optional data synchronization to external systems

## 📝 License

MIT License - See LICENSE file for details

### Equipment Categories

- **Mechanical**: Pumps, motors, conveyors, and moving machinery
- **Electrical**: Control panels, wiring, switches, and electrical systems
- **Safety**: Emergency equipment, alarms, protective devices
- **HVAC**: Heating, ventilation, and air conditioning systems

### AI-Powered Features

- **Condition Recognition**: Automatically assess equipment condition from photos and descriptions
- **Safety Analysis**: Identify potential safety hazards and compliance issues
- **Maintenance Scheduling**: Generate recommended maintenance actions based on equipment condition
- **Parts Identification**: Suggest replacement parts and components needed

## Getting Started

### Prerequisites

- Node.js (v18 or newer)
- npm or yarn
- Expo Go app (for testing on physical devices) or an iOS/Android simulator

### Setup Instructions

1. **Clone and Install**:

   ```bash
   cd equipment-inspector
   npm install
   ```

2. **Configure Environment Variables**:
   Create a `.env` file in the root directory (you can copy `.env.example`):

   ```bash
   cp .env.example .env
   ```

   Add your OpenAI API Key to the `.env` file:

   ```text
   EXPO_PUBLIC_OPENAI_API_KEY=your_actual_key_here
   ```

3. **Start the Development Server**:

   ```bash
   npx expo start
   ```

4. **Run on Device/Simulator**:
   - Press `i` for iOS Simulator.
   - Press `a` for Android Emulator.
   - Scan the QR code with the Expo Go app to run on a physical device.

## Sync Connectors

The app currently supports two sync destinations configured in `src/services/sync.ts`:

1. **Generic Webhook**: Sends a POST request with JSON payload to a configurable HTTP endpoint.
2. **Procore (Mock)**: Simulates an integration with the Procore construction management platform.

## Testing

To run the validation and logic tests:

```bash
npm test
```

## Implementation Details

- **Permissions**: The app gracefully handles Camera, Microphone, and Location permissions with immediate action upon grant.
- **Audio Processing**: High-quality audio recording via `expo-audio`, transcribed with OpenAI Whisper and processed with GPT-4 for extraction.
- **Data Integrity**: Robust validation and sanitization layers ensure every log contains valid trades, statuses, and completion percentages.

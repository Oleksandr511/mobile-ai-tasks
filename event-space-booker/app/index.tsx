import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { DateTime } from "luxon";
import { AppProvider, useAppContext } from "../src/context/AppContext";
import { CreateCoordinationScreen } from "../src/ui/screens/CreateCoordinationScreen";
import { ParticipantsScreen } from "../src/ui/screens/ParticipantsScreen";
import { AvailabilityScreen } from "../src/ui/screens/AvailabilityScreen";
import {
  AgentChatScreen,
  ChatMessage,
} from "../src/ui/screens/AgentChatScreen";
import { ErrorBoundary } from "../src/ui/components/ErrorBoundary";
import { Coordination, ProposedTime } from "../src/domain/models";

type ScreenType =
  | "home"
  | "create"
  | "participants"
  | "availability"
  | "agent"
  | "confirmation";

const HomeScreen = ({
  onNavigate,
}: {
  onNavigate: (screen: ScreenType) => void;
}) => (
  <ScrollView style={styles.container}>
    <View style={styles.content}>
      <Text style={styles.title}>Time Coordinator</Text>
      <Text style={styles.subtitle}>
        AI-powered meeting coordination for 2-5 people
      </Text>

      <View style={styles.featureList}>
        <Text style={styles.featureItem}>• Propose & negotiate times</Text>
        <Text style={styles.featureItem}>• AI-powered suggestions</Text>
        <Text style={styles.featureItem}>• Timezone handling</Text>
        <Text style={styles.featureItem}>• Conflict resolution</Text>
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => onNavigate("create")}
      >
        <Ionicons
          name="calendar-outline"
          size={20}
          color="white"
          style={styles.buttonIcon}
        />
        <Text style={styles.primaryButtonText}>Coordinate New Meeting</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => console.log("View past meetings")}
      >
        <Ionicons
          name="time-outline"
          size={20}
          color="#007AFF"
          style={styles.buttonIcon}
        />
        <Text style={styles.secondaryButtonText}>Past Coordinations</Text>
      </TouchableOpacity>
    </View>
  </ScrollView>
);

const AppContent = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>("home");
  const [selectedCoordination, setSelectedCoordination] =
    useState<Coordination | null>(null);
  const [selectedProposal, setSelectedProposal] = useState<ProposedTime | null>(
    null,
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [lastDataUpdate, setLastDataUpdate] = useState(Date.now());
  const [lastProcessedDataUpdate, setLastProcessedDataUpdate] = useState(0);

  const {
    coordinationRepo,
    participantRepo,
    availabilityRepo,
    agentService,
    isLoading,
    error,
  } = useAppContext();

  const notifyDataChange = useCallback(() => {
    setLastDataUpdate(Date.now());
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loaderText}>Initializing database...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
      </View>
    );
  }

  if (
    !coordinationRepo ||
    !participantRepo ||
    !availabilityRepo ||
    !agentService
  ) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to initialize services</Text>
      </View>
    );
  }

  const handleCreateCoordination = async (coordination: Coordination) => {
    await coordinationRepo.save(coordination);
    setSelectedCoordination(coordination);
    setCurrentScreen("participants");
  };

  const handleNavigateToAvailability = () => {
    if (selectedCoordination) {
      setCurrentScreen("availability");
    }
  };

  const handleNavigateToAgent = () => {
    if (selectedCoordination) {
      if (chatMessages.length === 0) {
        setChatMessages([
          {
            id: "initial-msg",
            type: "agent",
            content:
              "Hello! I am your meeting coordinator assistant. Tell me your preferences and I will find the best times.",
            timestamp: new Date(),
          },
        ]);
      }
      setCurrentScreen("agent");
    }
  };

  const handleSelectProposal = async (proposal: ProposedTime) => {
    setSelectedProposal(proposal);
    setCurrentScreen("confirmation");
  };

  const handleNavigate = (screen: ScreenType) => {
    setCurrentScreen(screen);
  };

  const handleBack = () => {
    switch (currentScreen) {
      case "create":
        setCurrentScreen("home");
        setSelectedCoordination(null);
        setChatMessages([]);
        setLastProcessedDataUpdate(0);
        break;
      case "participants":
        setCurrentScreen("create");
        break;
      case "availability":
        setCurrentScreen("participants");
        break;
      case "agent":
        setCurrentScreen("availability");
        break;
      case "confirmation":
        setCurrentScreen("home");
        setSelectedCoordination(null);
        setSelectedProposal(null);
        setChatMessages([]);
        setLastProcessedDataUpdate(0);
        break;
      default:
        setCurrentScreen("home");
        setSelectedCoordination(null);
        setChatMessages([]);
        setLastProcessedDataUpdate(0);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.appContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            {currentScreen !== "home" && (
              <Ionicons name="arrow-back" size={24} color="#e5e7eb" />
            )}
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {getHeaderTitle(currentScreen)}
          </Text>
        </View>

        {currentScreen === "home" && <HomeScreen onNavigate={handleNavigate} />}

        {currentScreen === "create" && (
          <CreateCoordinationScreen
            onCreateCoordination={handleCreateCoordination}
            initialCoordination={selectedCoordination}
          />
        )}

        {currentScreen === "participants" && selectedCoordination && (
          <ParticipantsScreen
            coordinationId={selectedCoordination.id}
            onLoadParticipants={(id) => participantRepo.getByCoordinationId(id)}
            onAddParticipant={async (p) => {
              await participantRepo.save(p);
              notifyDataChange();
            }}
            onRemoveParticipant={async (id) => {
              await participantRepo.delete(id);
              notifyDataChange();
            }}
            onNavigateToAvailability={handleNavigateToAvailability}
          />
        )}

        {currentScreen === "availability" && selectedCoordination && (
          <AvailabilityScreen
            coordinationId={selectedCoordination.id}
            onLoadParticipants={(id) => participantRepo.getByCoordinationId(id)}
            onLoadAvailability={(id) =>
              availabilityRepo.getByCoordinationId(id)
            }
            onSaveAvailability={async (w) => {
              await availabilityRepo.save(w);
              notifyDataChange();
            }}
            onDeleteAvailability={async (id) => {
              await availabilityRepo.deleteById(id);
              notifyDataChange();
            }}
            onNavigateToAgent={handleNavigateToAgent}
          />
        )}

        {currentScreen === "agent" && selectedCoordination && (
          <AgentChatScreen
            coordinationId={selectedCoordination.id}
            coordinationTimezone={selectedCoordination.timezone}
            onSendMessage={(id, msg, history) =>
              agentService.sendMessage(id, msg, history)
            }
            onSelectProposal={handleSelectProposal}
            messages={chatMessages}
            setMessages={setChatMessages}
            lastDataUpdate={lastDataUpdate}
            lastProcessedDataUpdate={lastProcessedDataUpdate}
            setLastProcessedDataUpdate={setLastProcessedDataUpdate}
          />
        )}

        {currentScreen === "confirmation" &&
          selectedCoordination &&
          selectedProposal && (
            <ConfirmationScreen
              coordination={selectedCoordination}
              proposal={selectedProposal}
              onConfirm={() => {
                setCurrentScreen("home");
                setSelectedCoordination(null);
                setSelectedProposal(null);
                setChatMessages([]);
                setLastProcessedDataUpdate(0);
              }}
            />
          )}
      </View>
    </SafeAreaView>
  );
};

const ConfirmationScreen = ({
  coordination,
  proposal,
  onConfirm,
}: {
  coordination: Coordination;
  proposal: ProposedTime;
  onConfirm: () => void;
}) => {
  const start = DateTime.fromISO(proposal.startUtc).setZone(
    coordination.timezone,
  );
  const end = DateTime.fromISO(proposal.endUtc).setZone(coordination.timezone);
  const startTimeStr = start.toLocaleString(DateTime.DATETIME_MED);
  const endTimeStr = end.toLocaleString(DateTime.TIME_SIMPLE);

  return (
    <ScrollView style={styles.confirmContainer}>
      <View style={styles.confirmContent}>
        <View style={styles.confirmBox}>
          <Text style={styles.confirmTitle}>Meeting Confirmed!</Text>

          <View style={styles.confirmSection}>
            <Text style={styles.confirmLabel}>Meeting Title</Text>
            <Text style={styles.confirmValue}>{coordination.title}</Text>
          </View>

          <View style={styles.confirmSection}>
            <Text style={styles.confirmLabel}>Date & Time</Text>
            <Text style={styles.confirmValue}>{startTimeStr}</Text>
            <Text style={styles.confirmValue}>
              {" "}
              to {endTimeStr} ({coordination.timezone})
            </Text>
          </View>

          <View style={styles.confirmSection}>
            <Text style={styles.confirmLabel}>Duration</Text>
            <Text style={styles.confirmValue}>
              {coordination.duration} minutes
            </Text>
          </View>

          <View style={styles.confirmSection}>
            <Text style={styles.confirmLabel}>Timezone</Text>
            <Text style={styles.confirmValue}>{coordination.timezone}</Text>
          </View>

          <View style={styles.confirmSection}>
            <Text style={styles.confirmLabel}>Match Quality</Text>
            <Text style={styles.confirmValue}>
              {Math.round(proposal.score * 100)}% match
            </Text>
          </View>

          <View style={styles.confirmSection}>
            <Text style={styles.confirmLabel}>Reasoning</Text>
            <Text style={styles.confirmValue}>{proposal.reasoning}</Text>
          </View>

          <TouchableOpacity style={styles.confirmButton} onPress={onConfirm}>
            <Text style={styles.confirmButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

function getHeaderTitle(screen: ScreenType): string {
  switch (screen) {
    case "home":
      return "Find Time Coordinator";
    case "create":
      return "Create Meeting";
    case "participants":
      return "Add Participants";
    case "availability":
      return "Availability";
    case "agent":
      return "Meeting Suggestions";
    case "confirmation":
      return "Confirmed";
    default:
      return "";
  }
}

export default function App() {
  return (
    <AppProvider>
      <ErrorBoundary>
        <StatusBar style="light" />
        <AppContent />
      </ErrorBoundary>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0f172a",
  },
  appContainer: {
    flex: 1,
    backgroundColor: "#0b0f14",
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  header: {
    backgroundColor: "#0f172a",
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#1f2937",
  },
  backButton: {
    flexDirection: "row",
    paddingRight: 12,
  },
  backButtonText: {
    color: "#e5e7eb",
    fontSize: 16,
    fontWeight: "600",
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700",
    flex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#94a3b8",
    marginBottom: 24,
    textAlign: "center",
    lineHeight: 22,
  },
  featureList: {
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  featureItem: {
    fontSize: 16,
    color: "#cbd5e1",
    marginBottom: 8,
    lineHeight: 24,
  },
  primaryButton: {
    backgroundColor: "#3b82f6",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#334155",
  },
  secondaryButtonText: {
    color: "#94a3b8",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  buttonIcon: {
    marginRight: 4,
  },
  startButton: {
    backgroundColor: "#22c55e",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 32,
  },
  startButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14,
    color: "#94a3b8",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 16,
    textAlign: "center",
  },
  confirmContainer: {
    flex: 1,
    backgroundColor: "#0b0f14",
  },
  confirmContent: {
    padding: 20,
  },
  confirmBox: {
    backgroundColor: "#0f172a",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  confirmTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 20,
  },
  confirmSection: {
    marginBottom: 16,
  },
  confirmLabel: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  confirmValue: {
    fontSize: 16,
    color: "#e5e7eb",
    fontWeight: "500",
  },
  confirmButton: {
    backgroundColor: "#22c55e",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 20,
  },
  confirmButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});

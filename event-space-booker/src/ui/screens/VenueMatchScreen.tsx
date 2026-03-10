import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { DateTime } from "luxon";
import {
  AgentChunk,
  ProposedTime,
  ChatContent,
  ChatMessage,
} from "../../domain/models";
import { createId } from "../../utils/id";

interface AgentChatScreenProps {
  coordinationId: string;
  coordinationTimezone: string;
  onSendMessage: (
    coordinationId: string,
    message: string,
    history: ChatContent[],
  ) => AsyncIterable<AgentChunk>;
  onSelectProposal: (proposal: ProposedTime) => Promise<void>;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  lastDataUpdate: number;
  lastProcessedDataUpdate: number;
  setLastProcessedDataUpdate: (timestamp: number) => void;
}

export interface ChatMessage {
  id: string;
  type: "user" | "agent" | "tool" | "proposal" | "system";
  content: string;
  timestamp: Date;
  toolName?: string;
  proposal?: ProposedTime;
  rank?: number;
}

export const AgentChatScreen: React.FC<AgentChatScreenProps> = ({
  coordinationId,
  coordinationTimezone,
  onSendMessage,
  onSelectProposal,
  messages,
  setMessages,
  lastDataUpdate,
  lastProcessedDataUpdate,
  setLastProcessedDataUpdate,
}) => {
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const mapMessagesToHistory = (msgs: ChatMessage[]): ChatContent[] => {
    const history: ChatContent[] = [];
    msgs.forEach((msg) => {
      if (msg.type === "user") {
        history.push({ role: "user", content: msg.content });
      } else if (msg.type === "agent") {
        // Only add assistant messages if history already has a user message
        if (history.length > 0) {
          history.push({ role: "assistant", content: msg.content });
        }
      }
    });
    return history;
  };

  const processAgentResponse = useCallback(
    async (content: string, isAutoRefresh = false) => {
      setLoading(true);
      setError("");

      try {
        if (isAutoRefresh) {
          setMessages((prev) => [
            ...prev,
            {
              id: createId("system"),
              type: "system",
              content,
              timestamp: new Date(),
            },
          ]);
        }

        const history = mapMessagesToHistory(messages);

        for await (const chunk of onSendMessage(
          coordinationId,
          content,
          history,
        )) {
          if (chunk.type === "text") {
            setMessages((prev) => [
              ...prev,
              {
                id: createId("agent"),
                type: "agent",
                content: chunk.content,
                timestamp: new Date(),
              },
            ]);
          } else if (chunk.type === "tool_call") {
            setMessages((prev) => [
              ...prev,
              {
                id: createId("tool-call"),
                type: "tool",
                content: `🔧 Calling ${chunk.toolName}...`,
                timestamp: new Date(),
                toolName: chunk.toolName,
              },
            ]);
          } else if (chunk.type === "tool_result") {
            setMessages((prev) => [
              ...prev,
              {
                id: createId("tool-result"),
                type: "tool",
                content: `✓ ${chunk.content}`,
                timestamp: new Date(),
                toolName: chunk.toolName,
              },
            ]);
          } else if (chunk.type === "proposals" && chunk.proposals) {
            chunk.proposals.forEach((proposal, index) => {
              setMessages((prev) => [
                ...prev,
                {
                  id: createId("proposal"),
                  type: "proposal",
                  content: proposal.reasoning,
                  timestamp: new Date(),
                  proposal,
                  rank: index + 1,
                },
              ]);
            });
          }
        }
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : "Failed to process message";
        setError(errorMsg);
        setMessages((prev) => [
          ...prev,
          {
            id: createId("error"),
            type: "agent",
            content: `Error: ${errorMsg}`,
            timestamp: new Date(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [coordinationId, messages, onSendMessage, setMessages],
  );

  const handleAutoRefresh = useCallback(async () => {
    await processAgentResponse(
      "Data updated. Recalculating best times...",
      true,
    );
  }, [processAgentResponse]);

  useEffect(() => {
    if (lastDataUpdate > lastProcessedDataUpdate) {
      handleAutoRefresh();
      setLastProcessedDataUpdate(lastDataUpdate);
    }
  }, [
    lastDataUpdate,
    lastProcessedDataUpdate,
    handleAutoRefresh,
    setLastProcessedDataUpdate,
  ]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading) return;

    const userContent = inputValue.trim();
    setInputValue("");

    const userMessage: ChatMessage = {
      id: createId("user"),
      type: "user",
      content: userContent,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    await processAgentResponse(userContent);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    switch (item.type) {
      case "user":
        return (
          <View style={styles.userMessageContainer}>
            <View style={styles.userMessageBubble}>
              <Text style={styles.userMessageText}>{item.content}</Text>
            </View>
          </View>
        );

      case "agent":
        return (
          <View style={styles.agentMessageContainer}>
            <View style={styles.agentMessageBubble}>
              <Text style={styles.agentMessageText}>{item.content}</Text>
            </View>
          </View>
        );

      case "tool":
        return (
          <View style={styles.toolMessageContainer}>
            <View style={styles.toolMessageBubble}>
              <Text style={styles.toolMessageText}>{item.content}</Text>
            </View>
          </View>
        );

      case "system":
        return (
          <View style={styles.systemMessageContainer}>
            <View style={styles.systemBadge}>
              <Text style={styles.systemText}>{item.content}</Text>
            </View>
          </View>
        );

      case "proposal":
        const start = item.proposal
          ? DateTime.fromISO(item.proposal.startUtc).setZone(
              coordinationTimezone,
            )
          : null;
        const end = item.proposal
          ? DateTime.fromISO(item.proposal.endUtc).setZone(coordinationTimezone)
          : null;

        return (
          <View style={styles.proposalContainer}>
            <View style={styles.proposalCard}>
              <View style={styles.proposalHeaderRow}>
                <View style={styles.rankBadge}>
                  <Text style={styles.rankBadgeText}>#{item.rank}</Text>
                </View>
                <Text style={styles.scoreText}>
                  {Math.round(item.proposal?.score || 0)} pts
                </Text>
              </View>

              <View style={styles.proposalHeader}>
                <Ionicons name="time" size={16} color="#22c55e" />
                <Text style={styles.proposalTimeText}>
                  {start?.toLocaleString(DateTime.DATETIME_MED)}
                </Text>
              </View>
              <Text style={styles.proposalTimeSubtext}>
                Ends: {end?.toLocaleString(DateTime.TIME_SIMPLE)} (
                {coordinationTimezone})
              </Text>

              <View style={styles.proposalDivider} />

              <Text style={styles.proposalText}>
                {item.proposal?.reasoning}
              </Text>

              {item.proposal?.participantConflicts &&
                item.proposal.participantConflicts.length > 0 && (
                  <View style={styles.conflictBox}>
                    <Text style={styles.conflictLabel}>Cannot attend:</Text>
                    <Text style={styles.conflictText}>
                      {item.proposal.participantConflicts.join(", ")}
                    </Text>
                  </View>
                )}

              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => {
                  if (item.proposal) {
                    onSelectProposal(item.proposal);
                  }
                }}
              >
                <Text style={styles.selectButtonText}>Select This Time</Text>
              </TouchableOpacity>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>AI Coordinator</Text>
            <Text style={styles.headerSubtitle}>
              Refining options for your meeting
            </Text>
          </View>
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
        />

        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.inputArea}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder="Prefer afternoons, avoid Fridays..."
              placeholderTextColor="#94a3b8"
              value={inputValue}
              onChangeText={setInputValue}
              editable={!loading}
              multiline
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (loading || !inputValue.trim()) && styles.sendButtonDisabled,
              ]}
              onPress={handleSendMessage}
              disabled={loading || !inputValue.trim()}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Ionicons name="paper-plane" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0b0f14",
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#0f172a",
    borderBottomWidth: 1,
    borderBottomColor: "#1f2937",
  },
  headerTitle: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    marginTop: 2,
  },
  messageList: {
    padding: 16,
    paddingBottom: 24,
  },
  userMessageContainer: {
    alignItems: "flex-end",
    marginBottom: 16,
  },
  userMessageBubble: {
    backgroundColor: "#2563eb",
    borderRadius: 20,
    borderBottomRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: "80%",
  },
  userMessageText: {
    color: "#f8fafc",
    fontSize: 15,
  },
  agentMessageContainer: {
    alignItems: "flex-start",
    marginBottom: 16,
  },
  agentMessageBubble: {
    backgroundColor: "#111827",
    borderRadius: 20,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: "80%",
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  agentMessageText: {
    color: "#e5e7eb",
    fontSize: 15,
  },
  toolMessageContainer: {
    alignItems: "flex-start",
    marginBottom: 12,
  },
  toolMessageBubble: {
    backgroundColor: "#0f172a",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#1f2937",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toolMessageText: {
    color: "#94a3b8",
    fontSize: 12,
    fontStyle: "italic",
  },
  systemMessageContainer: {
    alignItems: "center",
    marginVertical: 16,
  },
  systemBadge: {
    backgroundColor: "rgba(234, 179, 8, 0.15)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.3)",
  },
  systemText: {
    color: "#eab308",
    fontSize: 12,
    fontWeight: "600",
  },
  proposalContainer: {
    alignItems: "flex-start",
    marginBottom: 16,
  },
  proposalCard: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22c55e",
    padding: 16,
    width: "90%",
  },
  proposalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  rankBadge: {
    backgroundColor: "#22c55e",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  rankBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  scoreText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  proposalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  proposalTimeText: {
    color: "#f8fafc",
    fontSize: 15,
    fontWeight: "700",
  },
  proposalTimeSubtext: {
    color: "#94a3b8",
    fontSize: 12,
    marginBottom: 8,
  },
  proposalDivider: {
    height: 1,
    backgroundColor: "#1f2937",
    marginBottom: 12,
  },
  proposalText: {
    color: "#dcfce7",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  conflictBox: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 8,
    padding: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
  },
  conflictLabel: {
    color: "#fca5a5",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  conflictText: {
    color: "#fca5a5",
    fontSize: 13,
  },
  selectButton: {
    backgroundColor: "#22c55e",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  selectButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  inputArea: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 10 : 20,
    paddingTop: 4,
    backgroundColor: "transparent",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1e293b",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 6,
    paddingVertical: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  input: {
    flex: 1,
    color: "#f1f5f9",
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 8 : 4,
    maxHeight: 120,
  },
  sendButton: {
    backgroundColor: "#2563eb",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#334155",
    opacity: 0.6,
  },
  errorContainer: {
    backgroundColor: "#450a0a",
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 8,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 12,
    textAlign: "center",
  },
});

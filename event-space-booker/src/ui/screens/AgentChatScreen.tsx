import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTime } from "luxon";
import { ProposedTime } from "../../domain/models";
import { ScreenHeader } from "../components/Typography";

export interface ChatMessage {
  id: string;
  type: "user" | "agent";
  content: string;
  timestamp: Date;
  proposedTimes?: ProposedTime[];
  isTyping?: boolean;
}

interface AgentChatScreenProps {
  coordinationId: string;
  coordinationTimezone: string;
  onSendMessage: (message: string) => Promise<{ 
    message: string; 
    proposedTimes?: ProposedTime[] 
  }>;
  onSelectProposal: (proposedTime: ProposedTime) => void;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  lastDataUpdate: number;
  lastProcessedDataUpdate: number;
  setLastProcessedDataUpdate: (timestamp: number) => void;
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
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const handleAutoSuggest = useCallback(async () => {
    const autoMessage = "Please suggest the best meeting times based on everyone's availability.";
    await handleSendMessage(autoMessage, false);
  }, []);

  // Auto-generate initial suggestions when data updates
  useEffect(() => {
    if (lastDataUpdate > lastProcessedDataUpdate && messages.length <= 1) {
      handleAutoSuggest();
      setLastProcessedDataUpdate(lastDataUpdate);
    }
  }, [lastDataUpdate, lastProcessedDataUpdate, messages.length, handleAutoSuggest, setLastProcessedDataUpdate]);

  const handleSendMessage = async (message: string, includeUserMessage = true) => {
    if ((!message.trim() && includeUserMessage) || isLoading) return;

    setIsLoading(true);
    
    if (includeUserMessage) {
      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}-user`,
        type: "user",
        content: message,
        timestamp: new Date(),
      };
      setMessages((prev: ChatMessage[]) => [...prev, userMessage]);
    }

    // Show typing indicator
    const typingMessage: ChatMessage = {
      id: "typing",
      type: "agent",
      content: "",
      timestamp: new Date(),
      isTyping: true,
    };
    setMessages((prev: ChatMessage[]) => [...prev, typingMessage]);

    try {
      const response = await onSendMessage(message);
      
      // Remove typing indicator and add actual response
      setMessages((prev: ChatMessage[]) => {
        const withoutTyping = prev.filter((m: ChatMessage) => !m.isTyping);
        const agentMessage: ChatMessage = {
          id: `msg-${Date.now()}-agent`,
          type: "agent",
          content: response.message,
          timestamp: new Date(),
          proposedTimes: response.proposedTimes,
        };
        return [...withoutTyping, agentMessage];
      });
    } catch (err) {
      // Remove typing indicator and show error
      setMessages((prev: ChatMessage[]) => {
        const withoutTyping = prev.filter((m: ChatMessage) => !m.isTyping);
        const errorMessage: ChatMessage = {
          id: `msg-${Date.now()}-error`,
          type: "agent",
          content: "I'm having trouble processing your request. Please try again.",
          timestamp: new Date(),
        };
        return [...withoutTyping, errorMessage];
      });
    }

    setIsLoading(false);
    setInputMessage("");
  };

  const handleSubmit = () => {
    handleSendMessage(inputMessage);
  };

  const formatTime = (time: string, timezone: string) => {
    const dt = DateTime.fromISO(time).setZone(timezone);
    return dt.toLocaleString(DateTime.DATETIME_MED);
  };

  const renderProposedTime = (proposedTime: ProposedTime) => {
    const startTime = formatTime(proposedTime.startUtc, coordinationTimezone);
    const endTime = formatTime(proposedTime.endUtc, coordinationTimezone);
    
    return (
      <TouchableOpacity
        key={`${proposedTime.startUtc}-${proposedTime.endUtc}`}
        style={styles.proposedTime}
        onPress={() => onSelectProposal(proposedTime)}
      >
        <View style={styles.timeHeader}>
          <Text style={styles.timeText}>
            {startTime} - {endTime}
          </Text>
          <Text style={styles.scoreText}>
            Score: {(proposedTime.score * 100).toFixed(0)}%
          </Text>
        </View>
        <Text style={styles.reasoningText}>
          {proposedTime.reasoning}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.type === "user";
    
    if (item.isTyping) {
      return (
        <View style={[styles.messageContainer, styles.agentMessage]}>
          <View style={styles.typingIndicator}>
            <ActivityIndicator size="small" color="#3b82f6" />
            <Text style={styles.typingText}>AI is thinking...</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={[
        styles.messageContainer,
        isUser ? styles.userMessage : styles.agentMessage
      ]}>
        <Text style={[
          styles.messageText,
          isUser ? styles.userText : styles.agentText
        ]}>
          {item.content}
        </Text>
        
        {item.proposedTimes && item.proposedTimes.length > 0 && (
          <View style={styles.proposalsContainer}>
            <Text style={styles.proposalsHeader}>Suggested Times:</Text>
            {item.proposedTimes.map(renderProposedTime)}
          </View>
        )}
        
        <Text style={styles.timestampText}>
          {item.timestamp.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="AI Meeting Coordinator" />
      
      <View style={styles.chatContainer}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />
        
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={inputMessage}
            onChangeText={setInputMessage}
            placeholder="Ask about meeting times..."
            multiline
            maxLength={500}
            onSubmitEditing={handleSubmit}
            editable={!isLoading}
          />
          
          <TouchableOpacity
            style={[styles.sendButton, (!inputMessage.trim() || isLoading) && styles.sendButtonDisabled]}
            onPress={handleSubmit}
            disabled={!inputMessage.trim() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  chatContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    paddingVertical: 16,
    flexGrow: 1,
  },
  messageContainer: {
    marginVertical: 4,
    maxWidth: "85%",
  },
  userMessage: {
    alignSelf: "flex-end",
  },
  agentMessage: {
    alignSelf: "flex-start",
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    padding: 12,
    borderRadius: 16,
  },
  userText: {
    backgroundColor: "#3b82f6",
    color: "#fff",
  },
  agentText: {
    backgroundColor: "#e5e7eb",
    color: "#000",
  },
  timestampText: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
    alignSelf: "flex-end",
  },
  proposalsContainer: {
    marginTop: 8,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    padding: 12,
  },
  proposalsHeader: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
  },
  proposedTime: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  timeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  timeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1e293b",
    flex: 1,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#059669",
  },
  reasoningText: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 16,
  },
  typingIndicator: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#e5e7eb",
    borderRadius: 16,
  },
  typingText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#6b7280",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    backgroundColor: "#fff",
  },
  textInput: {
    flex: 1,
    maxHeight: 100,
    marginRight: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 20,
    backgroundColor: "#f9fafb",
    fontSize: 16,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#3b82f6",
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#9ca3af",
  },
});
"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  MessageSquare,
  Plus,
  Send,
  Paperclip,
  MoreHorizontal,
  FileText,
  BarChart3,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Copy,
  X,
  AlertCircle,
  Shield,
  Trash2,
} from "lucide-react";
import { Message, Conversation, ShortcutPrompt } from "@/types";
import { scrubPii, containsPii, getDetectedPiiTypes } from "@/lib/pii-scrubber";
import { generateId, formatDate, truncate } from "@/lib/utils";

const shortcutPrompts: ShortcutPrompt[] = [
  {
    id: "policy-comparison",
    title: "Policy Comparison",
    description: "Compare multiple insurance policies side by side",
    icon: "file-text",
    prompt:
      "I need to compare insurance policies for a client. Please help me analyze the key differences between group medical insurance plans, focusing on: 1) Coverage limits and exclusions, 2) Premium costs, 3) Network providers, 4) Claims process efficiency. What are the most important factors to highlight in my comparison report?",
  },
  {
    id: "claim-trend-analysis",
    title: "Claim Trend Analysis",
    description: "Analyze claims data patterns and anomalies",
    icon: "bar-chart",
    prompt:
      "Please help me analyze our client's claims data trends for the past 12 months. I need to identify: 1) Seasonal patterns in claims frequency, 2) Categories with highest claim costs, 3) Any anomalies or unexpected spikes, 4) Recommendations for risk mitigation. What data visualization approach would you recommend for presenting this to the client?",
  },
  {
    id: "renewal-proposal",
    title: "Renewal Proposal Draft",
    description: "Generate a renewal proposal template",
    icon: "refresh",
    prompt:
      "I need to draft a renewal proposal for an employee benefits client. Please provide a professional template structure that includes: 1) Executive summary of current plan performance, 2) Market trends and benchmarking data, 3) Recommended plan adjustments with rationale, 4) Cost projections, 5) Timeline for renewal process. The tone should be professional and consultative.",
  },
];

export default function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<
    string | null
  >(null);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [showPiiWarning, setShowPiiWarning] = useState(false);
  const [piiDetectedTypes, setPiiDetectedTypes] = useState<string[]>([]);
  const [pendingMessage, setPendingMessage] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const currentConversation = conversations.find(
    (c) => c.id === currentConversationId
  );

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [currentConversation?.messages, streamingContent, scrollToBottom]);

  const createNewConversation = () => {
    const newConversation: Conversation = {
      id: generateId(),
      title: "Untitled Chat",
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setConversations((prev) => [newConversation, ...prev]);
    setCurrentConversationId(newConversation.id);
    setInputMessage("");
    setStreamingContent("");
    setUploadedFiles([]);
    inputRef.current?.focus();
  };

  const selectConversation = (id: string) => {
    setCurrentConversationId(id);
    setStreamingContent("");
    setInputMessage("");
    setUploadedFiles([]);
  };

  const deleteConversation = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setConversations((prev) => prev.filter((conv) => conv.id !== id));
    if (currentConversationId === id) {
      setCurrentConversationId(null);
      setStreamingContent("");
      setInputMessage("");
    }
  };

  const handleShortcutClick = (prompt: ShortcutPrompt) => {
    setInputMessage(prompt.prompt);
    inputRef.current?.focus();
  };

  const handleSendMessage = async (messageText: string = inputMessage) => {
    if (!messageText.trim() && uploadedFiles.length === 0) return;

    // Check for PII
    if (containsPii(messageText)) {
      const detectedTypes = getDetectedPiiTypes(messageText);
      setPiiDetectedTypes(detectedTypes);
      setPendingMessage(messageText);
      setShowPiiWarning(true);
      return;
    }

    await sendMessageToApi(messageText);
  };

  const sendMessageToApi = async (messageText: string, scrubPiiData = false) => {
    let contentToSend = messageText;

    if (scrubPiiData) {
      const { scrubbed } = scrubPii(messageText);
      contentToSend = scrubbed;
    }

    // Create conversation if none exists
    let conversationId = currentConversationId;
    if (!conversationId) {
      const newConversation: Conversation = {
        id: generateId(),
        title: truncate(messageText, 30),
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      conversationId = newConversation.id;
      setConversations((prev) => [newConversation, ...prev]);
      setCurrentConversationId(conversationId);
    }

    // Add user message (show scrubbed version if PII was removed)
    const userMessage: Message = {
      id: generateId(),
      role: "user",
      content: contentToSend,
      timestamp: new Date(),
    };

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? { ...conv, messages: [...conv.messages, userMessage] }
          : conv
      )
    );

    setInputMessage("");
    setIsLoading(true);
    setStreamingContent("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: contentToSend,
          conversationId,
          stream: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content || "";
                fullContent += content;
                setStreamingContent(fullContent);
              } catch (e) {
                // Ignore parsing errors for non-JSON lines
              }
            }
          }
        }
      }

      // Add assistant message
      const assistantMessage: Message = {
        id: generateId(),
        role: "assistant",
        content: fullContent,
        timestamp: new Date(),
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? { ...conv, messages: [...conv.messages, assistantMessage] }
            : conv
        )
      );
      setStreamingContent("");
    } catch (error) {
      console.error("Chat error:", error);
      const errorMessage: Message = {
        id: generateId(),
        role: "assistant",
        content: `**Error:** ${error instanceof Error ? error.message : "Unknown error"}\n\nPlease check:\n1. DeepSeek API Key is configured correctly\n2. Network connection is stable\n3. Try again in a few moments`,
        timestamp: new Date(),
      };
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === conversationId
            ? { ...conv, messages: [...conv.messages, errorMessage] }
            : conv
        )
      );
    } finally {
      setIsLoading(false);
      setPendingMessage("");
      setShowPiiWarning(false);
    }
  };

  const handlePiiConfirm = async (scrub: boolean) => {
    // Close modal immediately for better UX
    setShowPiiWarning(false);
    // Then send the message
    await sendMessageToApi(pendingMessage, scrub);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setUploadedFiles((prev) => [...prev, ...files]);
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="flex w-full h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 h-full bg-[#333333] text-white flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="flex-shrink-0 px-4 py-5 flex items-center justify-center cursor-pointer" onClick={() => window.location.href = '/'}>
          <img
            src="/aon-logo.png"
            alt="Aon"
            className="h-36 w-auto object-contain"
          />
        </div>

        {/* New Chat Button */}
        <div className="flex-shrink-0 px-6 py-4">
          <button
            onClick={createNewConversation}
            className="w-full h-12 flex items-center justify-center gap-2 bg-[#EB102F] hover:bg-[#D00E29] text-white font-bold rounded-md transition-colors"
          >
            <Plus size={20} strokeWidth={2.5} />
            <span className="text-base">New Chat</span>
          </button>
        </div>

        {/* Recent Conversations */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-6 min-h-0">
          <h3 className="text-xs uppercase text-gray-400 mb-2 font-semibold">
            Recent Conversations
          </h3>
          <div className="space-y-1">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center gap-1 rounded-md text-sm transition-colors ${
                  conv.id === currentConversationId
                    ? "bg-[#EB102F] text-white"
                    : "hover:bg-gray-700 text-gray-300"
                }`}
              >
                <button
                  onClick={() => selectConversation(conv.id)}
                  className="flex-1 text-left p-2 truncate flex items-center gap-2"
                >
                  <MessageSquare size={14} />
                  <span className="truncate">{conv.title}</span>
                </button>
                <button
                  onClick={(e) => deleteConversation(e, conv.id)}
                  className={`p-2 opacity-0 group-hover:opacity-100 transition-opacity ${
                    conv.id === currentConversationId
                      ? "text-white hover:text-gray-200"
                      : "text-gray-400 hover:text-[#EB102F]"
                  }`}
                  title="Delete conversation"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {conversations.length === 0 && (
              <p className="text-gray-500 text-sm italic">No conversations yet</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 px-6 py-4 text-xs text-gray-400">
          <div className="flex items-center gap-2 mb-2">
            <Shield size={14} />
            <span>PII Protection Active</span>
          </div>
          <p>© 2026 Aon Health Solutions</p>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 h-full flex flex-col bg-[#F4F4F4] overflow-hidden">
        {/* Header */}
        <header className="flex-shrink-0 px-6 py-5 bg-white border-b border-gray-200 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#333333]">
              Aon Health Solutions
            </h1>
            <p className="text-sm text-gray-500">AI Consulting Assistant</p>
          </div>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
          {!currentConversation || currentConversation.messages.length === 0 ? (
            // Welcome State with Shortcuts
            <div className="max-w-3xl mx-auto mt-12">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-[#333333] mb-2">
                  Welcome to Aon GPT
                </h2>
                <p className="text-gray-600">
                  Your intelligent assistant for group insurance consulting
                </p>
              </div>

              {/* Shortcut Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                {shortcutPrompts.map((prompt) => (
                  <button
                    key={prompt.id}
                    onClick={() => handleShortcutClick(prompt)}
                    className="bg-white border border-gray-200 hover:border-[#EB102F] rounded-lg p-4 text-left transition-all hover:shadow-lg hover:-translate-y-0.5 group"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gray-100 group-hover:bg-[#EB102F] rounded-md flex items-center justify-center transition-colors">
                        {prompt.icon === "file-text" && (
                          <FileText
                            size={20}
                            className="text-gray-600 group-hover:text-white"
                          />
                        )}
                        {prompt.icon === "bar-chart" && (
                          <BarChart3
                            size={20}
                            className="text-gray-600 group-hover:text-white"
                          />
                        )}
                        {prompt.icon === "refresh" && (
                          <RefreshCw
                            size={20}
                            className="text-gray-600 group-hover:text-white"
                          />
                        )}
                      </div>
                      <h3 className="font-semibold text-[#333333] text-sm">
                        {prompt.title}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500">{prompt.description}</p>
                  </button>
                ))}
              </div>

              {/* Sample Questions */}
              <div className="bg-white rounded-lg p-6 border border-gray-200">
                <h3 className="font-semibold text-[#333333] mb-4">
                  Sample Questions
                </h3>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-[#EB102F]">•</span>
                    What are the key differences between inpatient and outpatient
                    coverage in group medical plans?
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#EB102F]">•</span>
                    How should I structure a renewal proposal for a client with
                    increasing claim trends?
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#EB102F]">•</span>
                    What factors should I consider when comparing life insurance
                    benefits across carriers?
                  </li>
                </ul>
              </div>
            </div>
          ) : (
            // Chat Messages
            <div className="max-w-3xl mx-auto space-y-4">
              {currentConversation.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-4 ${
                      message.role === "user"
                        ? "bg-[#EB102F] text-white"
                        : message.content.startsWith("**Error:**")
                        ? "bg-red-50 border border-red-200 text-red-800"
                        : "bg-white border border-gray-200 text-[#333333]"
                    }`}
                  >
                    <div className="text-sm whitespace-pre-wrap">
                      {message.content}
                    </div>
                    <div
                      className={`text-xs mt-2 ${
                        message.role === "user"
                          ? "text-red-200"
                          : "text-gray-400"
                      }`}
                    >
                      {formatDate(message.timestamp)}
                    </div>

                    {/* Message Actions for Assistant */}
                    {message.role === "assistant" && (
                      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-100">
                        <button
                          className="text-gray-400 hover:text-[#EB102F] transition-colors"
                          title="Helpful"
                        >
                          <ThumbsUp size={14} />
                        </button>
                        <button
                          className="text-gray-400 hover:text-[#EB102F] transition-colors"
                          title="Not helpful"
                        >
                          <ThumbsDown size={14} />
                        </button>
                        <button
                          className="text-gray-400 hover:text-[#EB102F] transition-colors"
                          title="Copy"
                          onClick={() =>
                            navigator.clipboard.writeText(message.content)
                          }
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Streaming Message */}
              {streamingContent && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] bg-white border border-gray-200 rounded-lg p-4">
                    <div className="text-sm text-[#333333] whitespace-pre-wrap stream-text">
                      {streamingContent}
                    </div>
                    <div className="flex items-center gap-1 mt-2">
                      <span className="w-1.5 h-1.5 bg-[#EB102F] rounded-full loading-dot"></span>
                      <span className="w-1.5 h-1.5 bg-[#EB102F] rounded-full loading-dot"></span>
                      <span className="w-1.5 h-1.5 bg-[#EB102F] rounded-full loading-dot"></span>
                    </div>
                  </div>
                </div>
              )}

              {/* Loading State */}
              {isLoading && !streamingContent && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 rounded-lg p-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#EB102F] rounded-full loading-dot"></span>
                    <span className="w-2 h-2 bg-[#EB102F] rounded-full loading-dot"></span>
                    <span className="w-2 h-2 bg-[#EB102F] rounded-full loading-dot"></span>
                    <span className="text-sm text-gray-500 ml-2">Thinking...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* PII Warning Modal */}
        {showPiiWarning && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                  <AlertCircle className="text-yellow-600" size={24} />
                </div>
                <h3 className="text-lg font-bold text-[#333333]">
                  PII Detected
                </h3>
              </div>
              <p className="text-gray-600 mb-4">
                We detected potential personal identifiable information in your
                message:
              </p>
              <ul className="text-sm text-gray-700 mb-4 bg-gray-50 p-3 rounded">
                {piiDetectedTypes.map((type) => (
                  <li key={type}>• {type.replace(/_/g, " ")}</li>
                ))}
              </ul>
              <p className="text-gray-600 mb-6">
                Would you like to automatically scrub this information before
                sending to maintain compliance?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => handlePiiConfirm(true)}
                  className="flex-1 bg-[#EB102F] hover:bg-[#D00E29] text-white font-semibold py-2 px-4 rounded transition-colors"
                >
                  Scrub & Send
                </button>
                <button
                  onClick={() => handlePiiConfirm(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-[#333333] font-semibold py-2 px-4 rounded transition-colors"
                >
                  Send Anyway
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="flex-shrink-0 bg-white border-t border-gray-200 px-6 py-4">
          <div className="max-w-3xl mx-auto">
            {/* Uploaded Files */}
            {uploadedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {uploadedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 bg-gray-100 rounded-md px-3 py-1 text-sm"
                  >
                    <Paperclip size={14} className="text-gray-500" />
                    <span className="text-gray-700">{file.name}</span>
                    <button
                      onClick={() => removeFile(index)}
                      className="text-gray-400 hover:text-[#EB102F]"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input Container */}
            <div className="relative flex items-end gap-2 bg-white border border-gray-300 rounded-lg p-2 focus-within:border-[#EB102F] focus-within:ring-1 focus-within:ring-[#EB102F]">
              {/* File Upload Button */}
              <label className="flex-shrink-0 p-2 text-gray-400 hover:text-[#EB102F] cursor-pointer transition-colors">
                <Paperclip size={20} />
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileUpload}
                  accept=".pdf,.xlsx,.docx,.txt"
                />
              </label>

              {/* Text Input */}
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your insurance or consulting query here..."
                className="flex-1 resize-none outline-none text-[#333333] placeholder-gray-400 min-h-[24px] max-h-[120px] py-2"
                rows={1}
                disabled={isLoading}
              />

              {/* Send Button */}
              <button
                onClick={() => handleSendMessage()}
                disabled={
                  isLoading ||
                  (!inputMessage.trim() && uploadedFiles.length === 0)
                }
                className="flex-shrink-0 p-2 bg-[#EB102F] hover:bg-[#D00E29] disabled:bg-gray-300 text-white rounded-md transition-colors"
              >
                <Send size={20} />
              </button>
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-gray-500 mt-2 text-center">
              Aon GPT may produce inaccurate information. Please verify all
              recommendations before making business decisions.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

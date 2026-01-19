"use client";

import { useState, useRef, useEffect } from "react";
import { ChatMessage, ExtractedPlanData } from "@/types";
import { REALISTIC_PLAN_TEXT } from "@/data/realisticPlanText";

interface ChatIngestionProps {
  onPlanIngested?: (data: ExtractedPlanData) => void;
}

/**
 * Chat Ingestion Component
 *
 * Provides a chat interface for advisors to paste financial plan notes
 * and extract structured data. Enhanced to:
 * - Extract comprehensive plan data (profile, accounts, recommendations)
 * - Notify parent component when data is extracted
 * - Provide realistic demo plan text
 *
 * CRITICAL: This component does NOT generate recommendations.
 * It only extracts structured data from unstructured input.
 */
export default function ChatIngestion({ onPlanIngested }: ChatIngestionProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "system-welcome",
      role: "system",
      content:
        "Welcome to Plan Ingestion. Paste your advisor's financial plan notes below to extract structured data. Important: This tool parses existing recommendations from the plan text — it does not generate new advice.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsProcessing(true);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planText: userMessage.content }),
      });

      if (!response.ok) {
        throw new Error("Extraction failed");
      }

      const data = await response.json();

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: formatExtractionResponse(data.extractedData, data.warnings, data.confidence),
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Notify parent if callback provided
      if (onPlanIngested && data.extractedData) {
        // Add a slight delay to let user see the response
        setTimeout(() => {
          onPlanIngested(data.extractedData);
        }, 500);
      }
    } catch (err) {
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content:
          "I was unable to extract data from the provided text. Please try again with clearer financial plan notes.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      console.error("Extraction error:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const formatExtractionResponse = (
    data: ExtractedPlanData,
    warnings: string[],
    confidence: number
  ): string => {
    // Welcome message for Friedmann
    const clientName = data.clientProfile?.name || "";
    const isWelcomeFriedmann = clientName.toLowerCase().includes("friedmann");

    let response = isWelcomeFriedmann
      ? `**Welcome Friedmann!** 🎉\n\nI've extracted the following structured data (${confidence}% confidence):\n\n`
      : `I've extracted the following structured data (${confidence}% confidence):\n\n`;

    if (data.clientProfile) {
      response += "**Client Profile:**\n";
      if (data.clientProfile.name) response += `• Name: ${data.clientProfile.name}\n`;
      if (data.clientProfile.age) response += `• Age: ${data.clientProfile.age}\n`;
      if (data.clientProfile.province) response += `• Province: ${data.clientProfile.province}\n`;
      if (data.clientProfile.income) response += `• Income: $${data.clientProfile.income?.toLocaleString()}\n`;
      if (data.clientProfile.retirementAge) response += `• Target Retirement: Age ${data.clientProfile.retirementAge}\n`;
      response += "\n";
    }

    if (data.accounts) {
      response += "**Accounts:**\n";
      if (data.accounts.rrspBalance) response += `• RRSP Balance: $${data.accounts.rrspBalance?.toLocaleString()}\n`;
      if (data.accounts.rrspRoom) response += `• RRSP Room: $${data.accounts.rrspRoom?.toLocaleString()}\n`;
      if (data.accounts.tfsaBalance) response += `• TFSA Balance: $${data.accounts.tfsaBalance?.toLocaleString()}\n`;
      if (data.accounts.tfsaRoom) response += `• TFSA Room: $${data.accounts.tfsaRoom?.toLocaleString()}\n`;
      if (data.accounts.nonRegisteredBalance) response += `• Non-Registered: $${data.accounts.nonRegisteredBalance?.toLocaleString()}\n`;
      response += "\n";
    }

    if (data.meetingDate || data.meetingType) {
      response += "**Meeting Info:**\n";
      if (data.meetingDate) response += `• Date: ${data.meetingDate}\n`;
      if (data.meetingType) response += `• Type: ${data.meetingType.replace(/_/g, " ")}\n`;
      response += "\n";
    }

    if (data.goals && data.goals.length > 0) {
      response += "**Goals:**\n";
      data.goals.forEach((goal) => {
        response += `• ${goal}\n`;
      });
      response += "\n";
    }

    if (data.extractedRecommendations && data.extractedRecommendations.length > 0) {
      response += "**Advisor Recommendations Extracted:**\n";
      data.extractedRecommendations.forEach((rec) => {
        response += `• ${rec.title}\n`;
      });
      response += "\n";
    }

    if (data.taxConsiderations && data.taxConsiderations.length > 0) {
      response += "**Tax Considerations:**\n";
      data.taxConsiderations.forEach((tax) => {
        response += `• ${tax}\n`;
      });
      response += "\n";
    }

    if (warnings && warnings.length > 0) {
      response += "**Warnings:**\n";
      warnings.forEach((warning) => {
        response += `⚠️ ${warning}\n`;
      });
      response += "\n";
    }

    response +=
      "_Your advisor's plan data has been extracted. The Overview and Meeting History views will now display this information._";

    return response;
  };

  const handleRealisticPaste = () => {
    setInput(REALISTIC_PLAN_TEXT);
  };

  const handleQuickPaste = () => {
    const quickExample = `CLIENT MEETING NOTES - Annual Review
Date: January 15, 2026

CLIENT PROFILE
Name: Friedmann
Age: 52 years old
Province: Ontario
Annual salary $165,000

ACCOUNTS
- RRSP: $287,000 (contribution room available: $42,000)
- TFSA: $68,000 (contribution room available: $12,000)

GOALS
1. Retire at 60
2. Minimize tax burden

MARGINAL TAX RATE: 46.41%

RECOMMENDATIONS DISCUSSED
1. Maximize RRSP contributions - immediate tax savings ~$19,500
2. TFSA optimization - reallocate from GICs to growth investments`;
    setInput(quickExample);
  };

  return (
    <div className="card flex flex-col h-[700px]">
      {/* Chat Header */}
      <div className="p-4 border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-neutral-900">Plan Data Extraction</h3>
            <p className="text-sm text-neutral-500">
              Paste advisor plan notes to extract structured data
            </p>
          </div>
          <span className="source-ai">AI Parsing</span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-4 ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : message.role === "system"
                  ? "bg-yellow-50 border border-yellow-200 text-yellow-800"
                  : "bg-neutral-100 text-neutral-800"
              }`}
            >
              <div className="text-sm whitespace-pre-wrap">
                {message.content.split("\n").map((line, i) => {
                  if (line.startsWith("**") && line.endsWith("**")) {
                    return (
                      <p key={i} className="font-semibold mt-2 first:mt-0">
                        {line.replace(/\*\*/g, "")}
                      </p>
                    );
                  }
                  if (line.startsWith("**")) {
                    return (
                      <p key={i} className="font-semibold mt-2 first:mt-0">
                        {line.replace(/\*\*/g, "")}
                      </p>
                    );
                  }
                  if (line.startsWith("_") && line.endsWith("_")) {
                    return (
                      <p key={i} className="italic text-xs mt-2 opacity-75">
                        {line.replace(/_/g, "")}
                      </p>
                    );
                  }
                  return <p key={i}>{line}</p>;
                })}
              </div>
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-neutral-100 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-neutral-400 border-t-transparent rounded-full" />
                <span className="text-sm text-neutral-600">
                  Parsing plan notes and extracting advisor recommendations...
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-neutral-200">
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste your advisor's financial plan notes here..."
            className="input w-full min-h-[120px] resize-none"
            disabled={isProcessing}
          />
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleQuickPaste}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Quick demo
              </button>
              <button
                type="button"
                onClick={handleRealisticPaste}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Full realistic plan
              </button>
            </div>
            <button
              type="submit"
              disabled={!input.trim() || isProcessing}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Extract Plan Data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

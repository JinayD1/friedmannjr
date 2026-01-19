"use client";

import { useState, useCallback } from "react";
import {
  Meeting,
  Plan,
  Recommendation,
  ClientProfile,
  GraphData,
  ExtractedPlanData,
} from "@/types";
import { buildGraphData } from "@/lib/graphBuilder";
import { createPlanFromExtraction } from "@/lib/planConverter";
import ChatIngestion from "@/components/ChatIngestion";
import MeetingGraph from "@/components/MeetingGraph";
import PlanOverview from "@/components/PlanOverview";
import RecommendationPanel from "@/components/RecommendationPanel";

/**
 * Client Portal Dashboard
 *
 * A client-facing portal for viewing advisor-approved financial recommendations.
 * All data originates from plan ingestion - there is no mock or seed data.
 *
 * Three-tab layout:
 * 1. Overview - Plan summary and recommendations
 * 2. Meeting History - Graph visualization of meetings and recommendations
 * 3. Plan Ingestion - Advisor tool for adding new plans
 *
 * Plus: "Why This Recommendation?" panel for detailed explainability
 *
 * AI BOUNDARY:
 * - AI is used for parsing plan text (extraction)
 * - AI is used for explaining recommendations (explanation)
 * - AI NEVER generates or modifies recommendations
 */

type TabType = "overview" | "graph" | "ingest";

export default function Dashboard() {
  // Active tab state - start on ingestion since there's no data
  const [activeTab, setActiveTab] = useState<TabType>("ingest");

  // Client and plan data - starts EMPTY, populated via ingestion
  const [client, setClient] = useState<ClientProfile | null>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [activePlanId, setActivePlanId] = useState<string | null>(null);

  // Graph data (computed from client/meetings/plans)
  const [graphData, setGraphData] = useState<GraphData | null>(null);

  // Explainability panel state
  const [selectedRecommendation, setSelectedRecommendation] = useState<Recommendation | null>(null);
  const [selectedPlanForPanel, setSelectedPlanForPanel] = useState<Plan | null>(null);

  // Get active plan
  const activePlan = activePlanId ? plans[activePlanId] : null;

  /**
   * Handle plan data extracted from chat ingestion
   * This creates a new meeting and plan, updating all views
   */
  const handlePlanIngested = useCallback((extractedData: ExtractedPlanData) => {
    const meetingId = `meeting-ingested-${Date.now()}`;
    const { plan, client: newClient, meeting } = createPlanFromExtraction(
      extractedData,
      meetingId
    );

    // Update client
    setClient(newClient);

    // Add new meeting and plan
    setMeetings((prev) => [meeting, ...prev]);
    setPlans((prev) => ({ ...prev, [plan.id]: plan }));
    setActivePlanId(plan.id);

    // Rebuild graph with new data
    setGraphData(() => {
      const updatedMeetings = [meeting, ...meetings];
      const updatedPlans = { ...plans, [plan.id]: plan };
      return buildGraphData(newClient, updatedMeetings, updatedPlans);
    });

    // Switch to overview tab to show the new plan
    setActiveTab("overview");
  }, [meetings, plans]);

  /**
   * Handle clicking a recommendation to show explainability panel
   */
  const handleRecommendationSelect = useCallback((rec: Recommendation, plan: Plan) => {
    setSelectedRecommendation(rec);
    setSelectedPlanForPanel(plan);
  }, []);

  /**
   * Handle clicking a meeting in the graph
   */
  const handleMeetingClick = useCallback((planId: string) => {
    setActivePlanId(planId);
    setActiveTab("overview");
  }, []);

  /**
   * Close the explainability panel
   */
  const handleClosePanel = useCallback(() => {
    setSelectedRecommendation(null);
    setSelectedPlanForPanel(null);
  }, []);

  // Check if we have any data
  const hasData = meetings.length > 0;

  return (
    <div className="relative">
      {/* Page Header */}
      <div className="border-b border-neutral-200 pb-6 mb-6">
        <h1 className="text-2xl font-semibold text-neutral-900">
          {client ? `Welcome, ${client.name.split(" ")[0]}` : "Financial Planning Portal"}
        </h1>
        <p className="mt-1 text-neutral-600">
          {hasData
            ? "Review your advisor-approved financial recommendations and meeting history."
            : "Get started by adding a financial plan in the Plan Ingestion tab."}
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-neutral-200 mb-6">
        <nav className="flex gap-8" aria-label="Tabs">
          <button
            onClick={() => setActiveTab("overview")}
            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "overview"
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300"
            }`}
          >
            Overview
            {!hasData && (
              <span className="ml-2 text-xs text-neutral-400">(No data)</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("graph")}
            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "graph"
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300"
            }`}
          >
            Meeting History
            {!hasData && (
              <span className="ml-2 text-xs text-neutral-400">(No data)</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("ingest")}
            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "ingest"
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300"
            }`}
          >
            Plan Ingestion
            <span className="ml-2 text-xs bg-neutral-100 px-2 py-0.5 rounded text-neutral-600">
              Advisor
            </span>
          </button>
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="flex gap-6">
        {/* Primary Content */}
        <div className={`flex-1 transition-all ${selectedRecommendation ? "lg:max-w-[60%]" : ""}`}>
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div>
              {activePlan ? (
                <>
                  {/* Meeting selector if multiple meetings */}
                  {meetings.length > 1 && (
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Select Meeting
                      </label>
                      <select
                        value={activePlanId || ""}
                        onChange={(e) => setActivePlanId(e.target.value)}
                        className="input max-w-md"
                      >
                        {meetings.map((m) => (
                          <option key={m.id} value={m.planId}>
                            {m.title} ({new Date(m.date).toLocaleDateString()})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <PlanOverview
                    plan={activePlan}
                    onRecommendationClick={(rec: Recommendation) => handleRecommendationSelect(rec, activePlan)}
                    selectedRecommendationId={selectedRecommendation?.id}
                  />
                </>
              ) : (
                <EmptyState
                  title="No Plan Data"
                  description="Use the Plan Ingestion tab to add a financial plan. Once added, you'll see your advisor-approved recommendations here."
                  action={() => setActiveTab("ingest")}
                  actionLabel="Go to Plan Ingestion"
                />
              )}
            </div>
          )}

          {/* Meeting History Graph Tab */}
          {activeTab === "graph" && (
            <div>
              <div className="mb-6">
                <h2 className="section-header">Meeting History</h2>
                <p className="text-sm text-neutral-600 -mt-2">
                  Explore your advisor meetings and recommendations visually. Click on any node to view details.
                </p>
              </div>
              {graphData && hasData ? (
                <MeetingGraph
                  graphData={graphData}
                  plans={plans}
                  onRecommendationClick={handleRecommendationSelect}
                  onMeetingClick={handleMeetingClick}
                />
              ) : (
                <EmptyState
                  title="No Meeting History"
                  description="Your meeting history will appear here once you've added a financial plan. Each meeting and its recommendations will be displayed as an interactive graph."
                  action={() => setActiveTab("ingest")}
                  actionLabel="Add Your First Plan"
                />
              )}
            </div>
          )}

          {/* Plan Ingestion Tab */}
          {activeTab === "ingest" && (
            <div>
              <div className="mb-6">
                <h2 className="section-header">Plan Ingestion</h2>
                <p className="text-sm text-neutral-600 -mt-2">
                  Paste advisor plan notes to extract structured data for display.
                </p>
                <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-800">
                    <strong>AI Usage Notice:</strong> AI is used to parse and extract data from plan text.
                    AI does not generate recommendations — all recommendations must be explicitly stated
                    in your advisor&apos;s notes.
                  </p>
                </div>
              </div>
              <ChatIngestion onPlanIngested={handlePlanIngested} />
            </div>
          )}
        </div>

        {/* Explainability Panel (Side Panel) */}
        {selectedRecommendation && selectedPlanForPanel && (
          <div className="hidden lg:block lg:w-[40%] lg:min-w-[380px]">
            <div className="sticky top-24">
              <RecommendationPanel
                recommendation={selectedRecommendation}
                plan={selectedPlanForPanel}
                onClose={handleClosePanel}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile: Full-screen panel overlay */}
      {selectedRecommendation && selectedPlanForPanel && (
        <div className="lg:hidden fixed inset-0 z-50 bg-neutral-900/50">
          <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white overflow-y-auto">
            <RecommendationPanel
              recommendation={selectedRecommendation}
              plan={selectedPlanForPanel}
              onClose={handleClosePanel}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Empty state component for tabs without data
 */
function EmptyState({
  title,
  description,
  action,
  actionLabel,
}: {
  title: string;
  description: string;
  action: () => void;
  actionLabel: string;
}) {
  return (
    <div className="card p-12 text-center">
      <div className="mx-auto w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mb-4">
        <svg
          className="w-8 h-8 text-neutral-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      </div>
      <h3 className="font-medium text-neutral-700 mb-2">{title}</h3>
      <p className="text-sm text-neutral-500 mb-6 max-w-md mx-auto">
        {description}
      </p>
      <button onClick={action} className="btn-primary">
        {actionLabel}
      </button>
    </div>
  );
}

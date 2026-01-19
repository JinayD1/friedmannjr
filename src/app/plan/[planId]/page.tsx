"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { getPlanById, getMeetingById } from "@/data/mockData";
import { Recommendation } from "@/types";
import ClientSnapshot from "@/components/ClientSnapshot";
import GoalsList from "@/components/GoalsList";
import RecommendationsList from "@/components/RecommendationsList";
import RecommendationPanel from "@/components/RecommendationPanel";

/**
 * Plan Overview Page
 *
 * Displays the complete overview of a financial plan for a specific meeting:
 * - Client snapshot (demographics and financial summary)
 * - Financial goals discussed
 * - List of recommendations with "Why?" drill-down capability
 *
 * Architecture Decision: The page uses a split layout where the main content
 * is on the left and the recommendation detail panel slides in from the right.
 * This keeps context visible while exploring details.
 */
export default function PlanOverviewPage() {
  const params = useParams();
  const planId = params.planId as string;

  const [selectedRecommendation, setSelectedRecommendation] =
    useState<Recommendation | null>(null);

  const plan = getPlanById(planId);
  const meeting = plan ? getMeetingById(plan.meetingId) : null;

  if (!plan || !meeting) {
    return (
      <div className="card p-8 text-center">
        <h2 className="text-lg font-medium text-neutral-900 mb-2">
          Plan Not Found
        </h2>
        <p className="text-neutral-500 mb-4">
          The requested plan could not be found.
        </p>
        <Link href="/" className="btn-primary">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="relative">
      {/* Breadcrumb navigation */}
      <nav className="mb-6">
        <ol className="flex items-center gap-2 text-sm">
          <li>
            <Link
              href="/"
              className="text-primary-600 hover:text-primary-800 transition-colors"
            >
              Dashboard
            </Link>
          </li>
          <li className="text-neutral-400">/</li>
          <li className="text-neutral-600">{meeting.title}</li>
        </ol>
      </nav>

      {/* Page Header */}
      <div className="border-b border-neutral-200 pb-6 mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="badge-blue">{formatDate(meeting.date)}</span>
          <span className="badge-gray">Read-Only</span>
        </div>
        <h1 className="text-2xl font-semibold text-neutral-900">
          {meeting.title}
        </h1>
        <p className="mt-1 text-neutral-600">
          Review the financial plan and recommendations discussed during this meeting.
        </p>
      </div>

      {/* Main content with optional side panel */}
      <div className="flex gap-8">
        {/* Left column - Main content */}
        <div
          className={`flex-1 space-y-8 transition-all ${
            selectedRecommendation ? "lg:max-w-[55%]" : ""
          }`}
        >
          {/* Client Snapshot Section */}
          <section>
            <h2 className="section-header">Client Snapshot</h2>
            <ClientSnapshot
              profile={plan.clientProfile}
              accounts={plan.accounts}
              thresholds={plan.thresholds}
            />
          </section>

          {/* Financial Goals Section */}
          <section>
            <h2 className="section-header">Financial Goals</h2>
            <GoalsList goals={plan.goals} />
          </section>

          {/* Recommendations Section */}
          <section>
            <h2 className="section-header">Recommendations</h2>
            <p className="text-sm text-neutral-600 -mt-2 mb-4">
              Click "Why?" to understand the reasoning behind each recommendation.
            </p>
            <RecommendationsList
              recommendations={plan.recommendations}
              selectedId={selectedRecommendation?.id}
              onSelect={setSelectedRecommendation}
            />
          </section>
        </div>

        {/* Right column - Recommendation Panel (slides in when selected) */}
        {selectedRecommendation && (
          <div className="hidden lg:block lg:w-[45%] lg:min-w-[400px]">
            <div className="sticky top-24">
              <RecommendationPanel
                recommendation={selectedRecommendation}
                plan={plan}
                onClose={() => setSelectedRecommendation(null)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Mobile: Full-screen panel overlay */}
      {selectedRecommendation && (
        <div className="lg:hidden fixed inset-0 z-50 bg-neutral-900/50">
          <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white overflow-y-auto">
            <RecommendationPanel
              recommendation={selectedRecommendation}
              plan={plan}
              onClose={() => setSelectedRecommendation(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

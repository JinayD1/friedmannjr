"use client";

import { Plan, Recommendation } from "@/types";
import ClientSnapshot from "./ClientSnapshot";
import GoalsList from "./GoalsList";
import RecommendationsList from "./RecommendationsList";

interface PlanOverviewProps {
  plan: Plan;
  onRecommendationClick: (recommendation: Recommendation) => void;
  selectedRecommendationId?: string;
}

/**
 * Plan Overview Component
 *
 * Displays a complete summary of a financial plan:
 * - Client snapshot (demographics and accounts)
 * - Financial goals
 * - Recommendations with "Why?" buttons
 *
 * Architecture Decision: This component consolidates the plan view
 * that was previously spread across the plan/[planId] page. It can
 * now be used inline on the dashboard.
 */
export default function PlanOverview({
  plan,
  onRecommendationClick,
  selectedRecommendationId,
}: PlanOverviewProps) {
  return (
    <div className="space-y-8">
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
        <div className="flex items-center gap-2 mb-1">
          <h2 className="section-header mb-0">Advisor Recommendations</h2>
          <span className="source-deterministic text-xs">From Plan</span>
        </div>
        <p className="text-sm text-neutral-600 mb-4">
          Click "Why?" to understand the reasoning behind each recommendation.
        </p>
        <RecommendationsList
          recommendations={plan.recommendations}
          selectedId={selectedRecommendationId}
          onSelect={onRecommendationClick}
        />
      </section>

      {/* Assumptions Summary - Only show explicitly stated assumptions */}
      {plan.assumptions.filter(a => a.explicit).length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="section-header mb-0">Stated Assumptions</h2>
            <span className="source-deterministic text-xs">From Plan</span>
          </div>
          <div className="card p-4">
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {plan.assumptions.filter(a => a.explicit).slice(0, 6).map((assumption) => (
                <li
                  key={assumption.id}
                  className="flex items-start gap-2 text-sm text-neutral-600"
                >
                  <svg
                    className="w-4 h-4 text-neutral-400 mt-0.5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  {assumption.description}
                </li>
              ))}
            </ul>
            <p className="text-xs text-neutral-500 mt-3">
              These assumptions were explicitly stated in your advisor&apos;s plan notes.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

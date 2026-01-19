"use client";

import { Recommendation } from "@/types";

interface RecommendationsListProps {
  recommendations: Recommendation[];
  selectedId?: string;
  onSelect: (recommendation: Recommendation) => void;
}

/**
 * Recommendations List Component
 *
 * Displays advisor-approved recommendations with a "Why?" button
 * for each item. Clicking opens the detailed explanation panel.
 *
 * Architecture Decision: Each recommendation card shows a brief summary.
 * The full explanation (including AI-generated content) is shown in the
 * side panel to maintain separation between deterministic and AI content.
 */
export default function RecommendationsList({
  recommendations,
  selectedId,
  onSelect,
}: RecommendationsListProps) {
  const categoryLabels: Record<Recommendation["category"], string> = {
    rrsp: "RRSP",
    tfsa: "TFSA",
    tax_optimization: "Tax Optimization",
    income_splitting: "Income Splitting",
    estate_planning: "Estate Planning",
    retirement: "Retirement",
  };

  const categoryStyles: Record<Recommendation["category"], string> = {
    rrsp: "badge-blue",
    tfsa: "badge-green",
    tax_optimization: "badge-yellow",
    income_splitting: "badge-gray",
    estate_planning: "badge-gray",
    retirement: "badge-blue",
  };

  if (recommendations.length === 0) {
    return (
      <div className="card p-6 text-center text-neutral-500">
        No advisor recommendations were found in the plan notes.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {recommendations.map((rec) => (
        <div
          key={rec.id}
          className={`card p-5 transition-all ${
            selectedId === rec.id
              ? "ring-2 ring-primary-500 bg-primary-50"
              : "hover:bg-neutral-50"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className={categoryStyles[rec.category]}>
                  {categoryLabels[rec.category]}
                </span>
              </div>
              <h3 className="font-medium text-neutral-900 mb-1">{rec.title}</h3>
              <p className="text-sm text-neutral-600">{rec.summary}</p>
            </div>

            <button
              onClick={() => onSelect(rec)}
              className="btn-secondary whitespace-nowrap flex items-center gap-2"
              aria-label={`Explain why: ${rec.title}`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Why?
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { Recommendation, Plan } from "@/types";
import { getTaxRulesByIds } from "@/data/taxRules";

interface RecommendationPanelProps {
  recommendation: Recommendation;
  plan: Plan;
  onClose: () => void;
}

/**
 * Recommendation Panel Component - Core Explainability Feature
 *
 * This is the main "Why This Recommendation?" panel that displays:
 * A. Plain-English Explanation (AI-Generated - explains only, never advises)
 * B. Tax Rules Referenced (Deterministic - from static config)
 * C. Thresholds & Triggers (Deterministic - only if explicitly in plan)
 * D. Assumptions Made (Deterministic - only if explicitly stated in plan)
 * E. Logic Breakdown (Visual separation of deterministic vs AI)
 *
 * Architecture Decision: The panel clearly separates AI-generated content
 * from deterministic content using visual labels and distinct styling.
 * This maintains transparency about what is computed vs. explained.
 *
 * AI BOUNDARY: AI content is clearly labeled and only explains existing
 * recommendations. It does not generate new advice. All recommendations
 * originate from advisor-provided plan text.
 */
export default function RecommendationPanel({
  recommendation,
  plan,
  onClose,
}: RecommendationPanelProps) {
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Get referenced tax rules from static configuration
  const taxRules = getTaxRulesByIds(recommendation.taxRuleIds);

  // Get relevant assumptions from the plan - only explicitly stated ones
  const assumptions = plan.assumptions.filter(
    (a) => recommendation.assumptionIds.includes(a.id) && a.explicit
  );

  // Format currency values
  const formatCurrency = (amount: number | undefined): string => {
    if (amount === undefined || amount === null) return "—";
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Get threshold values for display - only if values exist
  const getThresholdDisplay = () => {
    const thresholds: { label: string; value: string; flagged?: boolean }[] = [];

    if (recommendation.thresholdIds.includes("rrspRoom") && plan.thresholds.rrspRoom !== undefined) {
      thresholds.push({
        label: "RRSP Contribution Room",
        value: formatCurrency(plan.thresholds.rrspRoom),
      });
    }
    if (recommendation.thresholdIds.includes("tfsaRoom") && plan.thresholds.tfsaRoom !== undefined) {
      thresholds.push({
        label: "TFSA Contribution Room",
        value: formatCurrency(plan.thresholds.tfsaRoom),
      });
    }
    if (recommendation.thresholdIds.includes("oasClawbackThreshold") && plan.thresholds.oasClawbackThreshold !== undefined) {
      thresholds.push({
        label: "OAS Clawback Threshold",
        value: formatCurrency(plan.thresholds.oasClawbackThreshold),
        flagged: plan.thresholds.isOasClawbackApplicable,
      });
    }
    if (recommendation.thresholdIds.includes("marginalTaxRate") && plan.thresholds.marginalTaxRate !== undefined) {
      thresholds.push({
        label: "Current Marginal Tax Rate",
        value: `${plan.thresholds.marginalTaxRate}%`,
      });
    }

    return thresholds;
  };

  // Fetch AI explanation on mount
  useEffect(() => {
    const fetchExplanation = async () => {
      setIsLoadingAi(true);
      setAiError(null);

      try {
        const response = await fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recommendation,
            clientProfile: plan.clientProfile,
            thresholds: plan.thresholds,
            assumptions,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate explanation");
        }

        const data = await response.json();
        setAiExplanation(data.explanation);
      } catch (err) {
        setAiError("Unable to generate explanation. Showing deterministic reasoning only.");
        console.error("AI explanation error:", err);
      } finally {
        setIsLoadingAi(false);
      }
    };

    fetchExplanation();
  }, [recommendation.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const thresholds = getThresholdDisplay();

  return (
    <div className="bg-white border-l border-neutral-200 h-full flex flex-col">
      {/* Panel Header */}
      <div className="p-6 border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-neutral-500 uppercase tracking-wide mb-1">
              Why This Recommendation?
            </p>
            <h2 className="text-lg font-semibold text-neutral-900">
              {recommendation.title}
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              {recommendation.summary}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-200 rounded-md transition-colors"
            aria-label="Close panel"
          >
            <svg
              className="w-5 h-5 text-neutral-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Panel Content - Scrollable */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* ============================================================
            SECTION A: Plain-English Explanation (AI-Generated)
            ============================================================ */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <h3 className="font-medium text-neutral-800">Plain-English Explanation</h3>
            <span className="source-ai">AI Explanation</span>
          </div>

          {isLoadingAi ? (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="animate-spin w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full" />
                <span className="text-purple-700 text-sm">
                  Generating explanation...
                </span>
              </div>
            </div>
          ) : aiError ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-yellow-800 text-sm">{aiError}</p>
            </div>
          ) : (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <p className="text-neutral-700 text-sm leading-relaxed">
                {aiExplanation}
              </p>
              <p className="text-xs text-purple-600 mt-3 italic">
                AI explains this advisor-approved recommendation. No new advice is generated.
              </p>
            </div>
          )}
        </section>

        {/* ============================================================
            SECTION B: Deterministic Reasoning (from plan text)
            ============================================================ */}
        {recommendation.deterministicReasoning.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h3 className="font-medium text-neutral-800">Advisor Reasoning</h3>
              <span className="source-deterministic">From Plan</span>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <ul className="space-y-2">
                {recommendation.deterministicReasoning.map((reason, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm text-neutral-700"
                  >
                    <span className="text-green-600 font-mono text-xs mt-0.5">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ============================================================
            SECTION C: Tax Rules Referenced (Deterministic)
            ============================================================ */}
        {taxRules.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h3 className="font-medium text-neutral-800">Relevant Tax Rules</h3>
              <span className="source-deterministic">CRA Guidelines</span>
            </div>

            <div className="space-y-3">
              {taxRules.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-green-50 border border-green-200 rounded-lg p-4"
                >
                  <h4 className="font-medium text-neutral-900 text-sm mb-1">
                    {rule.title}
                  </h4>
                  <p className="text-neutral-600 text-sm">{rule.description}</p>
                  <p className="text-xs text-neutral-500 mt-2">
                    Source: {rule.source}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ============================================================
            SECTION D: Thresholds & Triggers (Only if explicitly provided)
            ============================================================ */}
        {thresholds.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h3 className="font-medium text-neutral-800">Thresholds & Triggers</h3>
              <span className="source-deterministic">From Plan</span>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 rounded-lg divide-y divide-neutral-200">
              {thresholds.map((threshold, index) => (
                <div
                  key={index}
                  className="p-4 flex items-center justify-between"
                >
                  <span className="text-neutral-600 text-sm">
                    {threshold.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-neutral-900">
                      {threshold.value}
                    </span>
                    {threshold.flagged && (
                      <span className="badge-yellow text-xs">Flagged</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-neutral-500 mt-2">
              These values were explicitly stated in your advisor&apos;s plan notes.
            </p>
          </section>
        )}

        {/* ============================================================
            SECTION E: Assumptions Made (Only if explicitly stated)
            ============================================================ */}
        {assumptions.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h3 className="font-medium text-neutral-800">Stated Assumptions</h3>
              <span className="source-deterministic">From Plan</span>
            </div>

            <ul className="bg-neutral-50 border border-neutral-200 rounded-lg p-4 space-y-2">
              {assumptions.map((assumption) => (
                <li
                  key={assumption.id}
                  className="flex items-start gap-2 text-sm text-neutral-700"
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
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  {assumption.description}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ============================================================
            SECTION F: Logic Breakdown (Visual Separation)
            ============================================================ */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <h3 className="font-medium text-neutral-800">How This Works</h3>
          </div>

          <div className="space-y-3">
            {/* Deterministic Logic Explanation */}
            <div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-green-800">Deterministic Logic</p>
                <p className="text-xs text-green-700 mt-1">
                  Tax rules, thresholds, and reasoning extracted directly from your advisor&apos;s plan notes.
                </p>
              </div>
            </div>

            {/* AI Explanation Summary */}
            <div className="flex items-start gap-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-purple-800">AI Explanation</p>
                <p className="text-xs text-purple-700 mt-1">
                  Translates the deterministic logic into plain English. Does not generate new advice.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Compliance Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="font-medium text-yellow-800 text-sm mb-1">
            Important Notice
          </h4>
          <p className="text-xs text-yellow-700">
            This recommendation was made by your advisor and extracted from their notes.
            The explanation above helps you understand the reasoning. AI is used only to
            explain, not to generate advice. Contact your advisor with any questions.
          </p>
        </div>
      </div>
    </div>
  );
}

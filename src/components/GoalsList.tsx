"use client";

import { FinancialGoal } from "@/types";

interface GoalsListProps {
  goals: FinancialGoal[];
}

/**
 * Goals List Component
 *
 * Displays the client's financial goals with priority indicators.
 * Goals are read-only and come from advisor input.
 */
export default function GoalsList({ goals }: GoalsListProps) {
  const priorityStyles: Record<FinancialGoal["priority"], string> = {
    high: "border-l-red-500 bg-red-50",
    medium: "border-l-yellow-500 bg-yellow-50",
    low: "border-l-blue-500 bg-blue-50",
  };

  const priorityLabels: Record<FinancialGoal["priority"], string> = {
    high: "High Priority",
    medium: "Medium Priority",
    low: "Low Priority",
  };

  if (goals.length === 0) {
    return (
      <div className="card p-6 text-center text-neutral-500">
        No financial goals were found in the plan notes.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {goals.map((goal) => (
        <div
          key={goal.id}
          className={`card border-l-4 p-4 ${priorityStyles[goal.priority]}`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-neutral-900">{goal.description}</p>
              {goal.targetDate && (
                <p className="text-sm text-neutral-500 mt-1">
                  Target: {new Date(goal.targetDate).getFullYear()}
                </p>
              )}
            </div>
            <span className="text-xs text-neutral-500 whitespace-nowrap">
              {priorityLabels[goal.priority]}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

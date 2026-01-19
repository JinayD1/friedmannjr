"use client";

import Link from "next/link";
import { Meeting } from "@/types";

interface MeetingTimelineProps {
  meetings: Meeting[];
}

/**
 * Meeting Timeline Component
 *
 * Displays a chronological list of advisor-client meetings.
 * Each meeting is clickable and links to the Plan Overview page.
 *
 * Architecture Decision: Uses a simple list layout rather than a
 * complex visual timeline to maintain enterprise clarity and accessibility.
 */
export default function MeetingTimeline({ meetings }: MeetingTimelineProps) {
  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getMeetingTypeLabel = (type: Meeting["type"]): string => {
    const labels: Record<Meeting["type"], string> = {
      annual_review: "Annual Review",
      mid_year_checkin: "Mid-Year Check-In",
      initial_consultation: "Initial Consultation",
      special_review: "Special Review",
    };
    return labels[type];
  };

  const getMeetingTypeBadgeClass = (type: Meeting["type"]): string => {
    const classes: Record<Meeting["type"], string> = {
      annual_review: "badge-blue",
      mid_year_checkin: "badge-green",
      initial_consultation: "badge-yellow",
      special_review: "badge-gray",
    };
    return classes[type];
  };

  if (meetings.length === 0) {
    return (
      <div className="card p-8 text-center">
        <p className="text-neutral-500">No meetings found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {meetings.map((meeting, index) => (
        <Link
          key={meeting.id}
          href={`/plan/${meeting.planId}`}
          className="card-hover block p-5"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                {/* Timeline indicator */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      index === 0 ? "bg-primary-600" : "bg-neutral-300"
                    }`}
                  />
                  {index < meetings.length - 1 && (
                    <div className="w-0.5 h-8 bg-neutral-200 mt-1" />
                  )}
                </div>

                <div>
                  <h3 className="font-medium text-neutral-900">
                    {meeting.title}
                  </h3>
                  <p className="text-sm text-neutral-500">
                    {formatDate(meeting.date)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={getMeetingTypeBadgeClass(meeting.type)}>
                {getMeetingTypeLabel(meeting.type)}
              </span>
              <span className="text-neutral-400">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

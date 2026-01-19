/**
 * Plan Converter Utility
 *
 * Converts extracted plan data into the full data structures needed
 * by the application (Plan, Meeting, ClientProfile, etc.)
 *
 * Architecture Decision: This bridges the gap between unstructured
 * extraction and the structured data model. It applies sensible
 * defaults where data is missing, BUT does not infer or generate
 * recommendations, assumptions, or thresholds that weren't explicitly
 * present in the source text.
 *
 * AI BOUNDARY: This module does NOT use AI. It is purely deterministic
 * transformation of extracted data.
 */

import {
  ExtractedPlanData,
  ExtractedRecommendation,
  ClientProfile,
  Meeting,
  Plan,
  Recommendation,
  Assumption,
  FinancialGoal,
  AccountData,
  Thresholds,
  CanadianProvince,
} from "@/types";

/**
 * Generate a unique ID
 */
function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Convert extracted data into a full ClientProfile
 * Uses extracted values; applies minimal defaults only for required fields
 */
export function createClientProfile(extracted: ExtractedPlanData): ClientProfile {
  return {
    id: generateId("client"),
    name: extracted.clientProfile?.name || "Client",
    age: extracted.clientProfile?.age || 0,
    province: (extracted.clientProfile?.province as CanadianProvince) || "ON",
    income: extracted.clientProfile?.income || 0,
    retirementAge: extracted.clientProfile?.retirementAge || 65,
  };
}

/**
 * Convert extracted data into AccountData
 * Only includes values that were explicitly extracted
 */
export function createAccountData(extracted: ExtractedPlanData): AccountData {
  return {
    rrspRoom: extracted.accounts?.rrspRoom,
    rrspBalance: extracted.accounts?.rrspBalance,
    tfsaRoom: extracted.accounts?.tfsaRoom,
    tfsaBalance: extracted.accounts?.tfsaBalance,
    nonRegisteredBalance: extracted.accounts?.nonRegisteredBalance,
  };
}

/**
 * Create thresholds from EXPLICITLY extracted values only
 * Does NOT compute or infer values that weren't in the source text
 */
export function createThresholds(
  extracted: ExtractedPlanData,
  accounts: AccountData
): Thresholds {
  // Only include thresholds that were explicitly mentioned in the plan text
  const thresholds: Thresholds = {};

  // Use explicit thresholds from extraction if available
  if (extracted.explicitThresholds?.marginalTaxRate !== undefined) {
    thresholds.marginalTaxRate = extracted.explicitThresholds.marginalTaxRate;
  }

  if (extracted.explicitThresholds?.oasClawbackThreshold !== undefined) {
    thresholds.oasClawbackThreshold = extracted.explicitThresholds.oasClawbackThreshold;
  }

  if (extracted.explicitThresholds?.oasClawbackApplicable !== undefined) {
    thresholds.isOasClawbackApplicable = extracted.explicitThresholds.oasClawbackApplicable;
  }

  // Copy account room values only if they were extracted
  if (accounts.rrspRoom !== undefined) {
    thresholds.rrspRoom = accounts.rrspRoom;
  }

  if (accounts.tfsaRoom !== undefined) {
    thresholds.tfsaRoom = accounts.tfsaRoom;
  }

  return thresholds;
}

/**
 * Get relevant tax rule IDs for a category
 * This is deterministic mapping - not AI-generated
 */
function getTaxRulesForCategory(category: string): string[] {
  const categoryRules: Record<string, string[]> = {
    rrsp: ["rrsp-deduction", "rrsp-room-limit", "rrsp-marginal-benefit"],
    tfsa: ["tfsa-tax-free-growth", "tfsa-contribution-room", "tfsa-no-income-effect"],
    retirement: ["oas-clawback", "cpp-deferral-increase"],
    income_splitting: ["rrsp-deduction", "marginal-tax-brackets"],
    estate_planning: ["marginal-tax-brackets"],
    tax_optimization: ["marginal-tax-brackets", "rrsp-deduction"],
  };
  return categoryRules[category] || [];
}

/**
 * Get relevant threshold IDs for a category
 * Only returns IDs - actual values must come from extracted data
 */
function getThresholdIdsForCategory(category: string): string[] {
  const categoryThresholds: Record<string, string[]> = {
    rrsp: ["rrspRoom", "marginalTaxRate"],
    tfsa: ["tfsaRoom"],
    retirement: ["oasClawbackThreshold"],
    income_splitting: ["marginalTaxRate"],
    estate_planning: [],
    tax_optimization: ["marginalTaxRate"],
  };
  return categoryThresholds[category] || [];
}

/**
 * Convert extracted recommendations to full Recommendation objects
 * IMPORTANT: This does NOT generate new recommendations - only transforms
 * what was already extracted from the plan text
 */
export function createRecommendations(
  extracted: ExtractedRecommendation[],
  thresholds: Thresholds,
  explicitAssumptionIds: string[]
): Recommendation[] {
  return extracted.map((rec) => {
    const taxRuleIds = getTaxRulesForCategory(rec.category);
    const thresholdIds = getThresholdIdsForCategory(rec.category);

    // Only include assumption IDs that were explicitly stated
    const assumptionIds = explicitAssumptionIds.filter((id) => {
      // Map assumption IDs to categories
      const assumptionCategories: Record<string, string[]> = {
        rrsp: ["assume-stable-income", "assume-lower-retirement-income"],
        tfsa: ["assume-moderate-growth"],
        retirement: ["assume-health-stable", "assume-tax-rates-stable"],
        income_splitting: ["assume-spouse-income", "assume-stable-income"],
        estate_planning: ["assume-health-stable"],
        tax_optimization: ["assume-stable-income"],
      };
      return assumptionCategories[rec.category]?.includes(id) || false;
    });

    // Build deterministic reasoning from extracted data
    const deterministicReasoning = buildReasoningFromExtraction(rec, thresholds);

    return {
      id: rec.id,
      title: rec.title,
      summary: rec.summary,
      category: rec.category,
      taxRuleIds,
      thresholdIds,
      assumptionIds,
      deterministicReasoning,
      sourceExcerpts: rec.sourceText ? [rec.sourceText] : undefined,
    };
  });
}

/**
 * Build reasoning points from extracted data and thresholds
 * Only includes reasoning based on values that were explicitly extracted
 */
function buildReasoningFromExtraction(
  rec: ExtractedRecommendation,
  thresholds: Thresholds
): string[] {
  const reasoning: string[] = [];

  // Add extracted reasoning first (from the plan text)
  rec.reasoning.forEach((r) => {
    if (r.length > 10 && r.length < 300) {
      reasoning.push(r.trim());
    }
  });

  // Add threshold-based reasoning only if thresholds were explicitly provided
  switch (rec.category) {
    case "rrsp":
      if (thresholds.rrspRoom !== undefined && thresholds.rrspRoom > 0) {
        reasoning.push(`RRSP contribution room available: $${thresholds.rrspRoom.toLocaleString()}`);
      }
      if (thresholds.marginalTaxRate !== undefined) {
        reasoning.push(`Current marginal tax rate: ${thresholds.marginalTaxRate}%`);
      }
      break;

    case "tfsa":
      if (thresholds.tfsaRoom !== undefined && thresholds.tfsaRoom > 0) {
        reasoning.push(`TFSA contribution room available: $${thresholds.tfsaRoom.toLocaleString()}`);
      }
      break;

    case "retirement":
      if (thresholds.oasClawbackThreshold !== undefined) {
        reasoning.push(`OAS clawback threshold: $${thresholds.oasClawbackThreshold.toLocaleString()}`);
      }
      if (thresholds.isOasClawbackApplicable !== undefined) {
        reasoning.push(
          thresholds.isOasClawbackApplicable
            ? "OAS clawback may apply based on projected retirement income"
            : "OAS clawback not currently applicable"
        );
      }
      break;

    case "income_splitting":
      if (thresholds.marginalTaxRate !== undefined) {
        reasoning.push(`Current marginal rate: ${thresholds.marginalTaxRate}%`);
      }
      break;
  }

  // Deduplicate and limit
  const uniqueReasoning = [...new Set(reasoning)];
  return uniqueReasoning.slice(0, 6);
}

/**
 * Create assumptions ONLY from explicitly stated text
 * Does NOT infer or add default assumptions
 */
export function createAssumptions(extracted: ExtractedPlanData): Assumption[] {
  const assumptions: Assumption[] = [];

  // Only add assumptions that were explicitly stated in the plan text
  if (extracted.explicitAssumptions && extracted.explicitAssumptions.length > 0) {
    extracted.explicitAssumptions.forEach((assumptionText, index) => {
      assumptions.push({
        id: `assume-explicit-${index}`,
        description: assumptionText,
        category: categorizeAssumption(assumptionText),
        explicit: true,
      });
    });
  }

  return assumptions;
}

/**
 * Categorize an assumption based on its text content
 */
function categorizeAssumption(text: string): Assumption["category"] {
  const lower = text.toLowerCase();
  if (lower.includes("income") || lower.includes("salary") || lower.includes("earning")) {
    return "income";
  }
  if (lower.includes("employ") || lower.includes("job") || lower.includes("career")) {
    return "employment";
  }
  if (lower.includes("market") || lower.includes("growth") || lower.includes("return") || lower.includes("inflation")) {
    return "market";
  }
  if (lower.includes("tax") || lower.includes("regulatory") || lower.includes("government")) {
    return "regulatory";
  }
  return "personal";
}

/**
 * Create financial goals from extracted data
 */
export function createGoals(extracted: ExtractedPlanData): FinancialGoal[] {
  return extracted.goals.map((goalText, index) => ({
    id: `goal-${index + 1}`,
    description: goalText,
    priority: index === 0 ? "high" : index < 3 ? "medium" : "low",
  }));
}

/**
 * Create a Meeting object from extracted data
 */
export function createMeeting(
  extracted: ExtractedPlanData,
  clientId: string,
  planId: string
): Meeting {
  // Parse the meeting date or use today
  let date = new Date().toISOString().split("T")[0];
  if (extracted.meetingDate) {
    try {
      const parsed = new Date(extracted.meetingDate);
      if (!isNaN(parsed.getTime())) {
        date = parsed.toISOString().split("T")[0];
      }
    } catch {
      // Use default date
    }
  }

  // Determine meeting title
  const typeLabels = {
    annual_review: "Annual Review",
    mid_year_checkin: "Mid-Year Check-In",
    initial_consultation: "Initial Consultation",
    special_review: "Special Review",
  };
  const type = extracted.meetingType || "annual_review";
  const dateObj = new Date(date);
  const monthYear = dateObj.toLocaleDateString("en-CA", {
    month: "short",
    year: "numeric",
  });

  return {
    id: generateId("meeting"),
    title: `${typeLabels[type]} – ${monthYear}`,
    date,
    type,
    clientId,
    planId,
    status: "completed",
  };
}

/**
 * Create a complete Plan from extracted data
 *
 * IMPORTANT: This function does NOT generate any data.
 * It only transforms and structures data that was extracted from the plan text.
 */
export function createPlanFromExtraction(
  extracted: ExtractedPlanData,
  meetingId: string
): { plan: Plan; client: ClientProfile; meeting: Meeting } {
  const client = createClientProfile(extracted);
  const accounts = createAccountData(extracted);
  const thresholds = createThresholds(extracted, accounts);
  const assumptions = createAssumptions(extracted);
  const goals = createGoals(extracted);

  // Get explicit assumption IDs for recommendation linking
  const explicitAssumptionIds = assumptions.map((a) => a.id);

  const recommendations = extracted.extractedRecommendations
    ? createRecommendations(extracted.extractedRecommendations, thresholds, explicitAssumptionIds)
    : [];

  const planId = generateId("plan");

  const plan: Plan = {
    id: planId,
    meetingId,
    clientProfile: client,
    accounts,
    thresholds,
    goals,
    recommendations,
    assumptions,
    sourceText: extracted.rawNotes,
    ingestedAt: new Date().toISOString(),
  };

  const meeting = createMeeting(extracted, client.id, planId);

  return { plan, client, meeting: { ...meeting, id: meetingId } };
}

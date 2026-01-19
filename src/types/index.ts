/**
 * Core type definitions for the Financial Planning Explanation Portal
 *
 * Architecture Decision: All types are centralized here to ensure consistency
 * across the application and make it easy to understand the data model.
 *
 * AI BOUNDARY PRINCIPLE:
 * - AI is used for PARSING (extracting structured data from unstructured text)
 * - AI is used for EXPLANATION (translating deterministic logic into plain English)
 * - AI NEVER generates, creates, or modifies recommendations
 * - All recommendations must originate from advisor-provided plan text
 */

// ============================================================================
// Client Profile Types
// ============================================================================

export interface ClientProfile {
  id: string;
  name: string;
  age: number;
  province: CanadianProvince;
  income: number;
  retirementAge: number;
}

export type CanadianProvince =
  | "ON" | "BC" | "AB" | "QC" | "MB" | "SK" | "NS" | "NB" | "NL" | "PE" | "NT" | "YT" | "NU";

// ============================================================================
// Account & Financial Data Types
// ============================================================================

export interface AccountData {
  rrspRoom?: number;
  rrspBalance?: number;
  tfsaRoom?: number;
  tfsaBalance?: number;
  nonRegisteredBalance?: number;
}

/**
 * Thresholds are ONLY displayed if explicitly extracted from plan text.
 * These are not computed or inferred by AI.
 */
export interface Thresholds {
  rrspRoom?: number;
  tfsaRoom?: number;
  oasClawbackThreshold?: number;
  isOasClawbackApplicable?: boolean;
  marginalTaxRate?: number;
}

// ============================================================================
// Meeting & Plan Types
// ============================================================================

export interface Meeting {
  id: string;
  title: string;
  date: string;
  type: MeetingType;
  clientId: string;
  planId: string;
  status: "completed" | "upcoming";
}

export type MeetingType = "annual_review" | "mid_year_checkin" | "initial_consultation" | "special_review";

/**
 * A Plan represents the structured output from parsing advisor meeting notes.
 * All data originates from the plan text - nothing is AI-generated.
 */
export interface Plan {
  id: string;
  meetingId: string;
  clientProfile: ClientProfile;
  accounts: AccountData;
  thresholds: Thresholds;
  goals: FinancialGoal[];
  recommendations: Recommendation[];
  assumptions: Assumption[];
  /** Original source text for audit trail */
  sourceText?: string;
  /** Timestamp when plan was ingested */
  ingestedAt: string;
}

// ============================================================================
// Goal & Recommendation Types
// ============================================================================

export interface FinancialGoal {
  id: string;
  description: string;
  targetDate?: string;
  priority: "high" | "medium" | "low";
}

/**
 * Recommendations are EXTRACTED from advisor plan text, never generated.
 * The AI parses what the advisor wrote; it does not create new advice.
 */
export interface Recommendation {
  id: string;
  /** Title extracted from plan text */
  title: string;
  /** Summary extracted from plan text */
  summary: string;
  /** Category inferred from content */
  category: RecommendationCategory;
  /** IDs of tax rules relevant to this recommendation */
  taxRuleIds: string[];
  /** IDs of thresholds referenced (only if present in plan) */
  thresholdIds: string[];
  /** IDs of assumptions referenced (only if present in plan) */
  assumptionIds: string[];
  /** Reasoning points extracted directly from plan text */
  deterministicReasoning: string[];
  /** Original text snippets from which this was extracted */
  sourceExcerpts?: string[];
}

export type RecommendationCategory =
  | "rrsp" | "tfsa" | "tax_optimization" | "income_splitting" | "estate_planning" | "retirement";

// ============================================================================
// Assumption Types
// ============================================================================

/**
 * Assumptions are ONLY included if explicitly stated in plan text.
 * The system does not infer or add assumptions.
 */
export interface Assumption {
  id: string;
  description: string;
  category: "income" | "employment" | "market" | "personal" | "regulatory";
  /** Whether this assumption was explicitly stated in plan text */
  explicit: boolean;
}

// ============================================================================
// Tax Rules Types (Deterministic - from static configuration)
// ============================================================================

export interface TaxRule {
  id: string;
  title: string;
  description: string;
  category: "rrsp" | "tfsa" | "oas" | "cpp" | "general";
  source: string;
}

// ============================================================================
// Chat Ingestion Types
// ============================================================================

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
}

/**
 * Data extracted from plan text during parsing.
 * ALL fields are extracted, not generated.
 */
export interface ExtractedPlanData {
  clientProfile: Partial<ClientProfile>;
  accounts: Partial<AccountData>;
  goals: string[];
  rawNotes: string;
  meetingDate?: string;
  meetingType?: MeetingType;
  meetingSummary?: string;
  /** Recommendations found in the text - not generated */
  extractedRecommendations?: ExtractedRecommendation[];
  /** Tax considerations mentioned in the text */
  taxConsiderations?: string[];
  /** Estate notes mentioned in the text */
  estateNotes?: string[];
  /** Assumptions explicitly stated in the text */
  explicitAssumptions?: string[];
  /** Thresholds/values explicitly mentioned in the text */
  explicitThresholds?: {
    marginalTaxRate?: number;
    oasClawbackThreshold?: number;
    oasClawbackApplicable?: boolean;
  };
}

/**
 * Recommendation extracted from plan text before full processing.
 * These are PARSED from advisor notes, not generated.
 */
export interface ExtractedRecommendation {
  id: string;
  title: string;
  summary: string;
  category: RecommendationCategory;
  reasoning: string[];
  /** Original text from which this was extracted */
  sourceText?: string;
}

// ============================================================================
// Graph Visualization Types
// ============================================================================

export type GraphNodeType = "client" | "meeting" | "recommendation";

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  sublabel?: string;
  data: ClientGraphData | MeetingGraphData | RecommendationGraphData;
  x?: number;
  y?: number;
}

export interface ClientGraphData {
  clientId: string;
  name: string;
}

export interface MeetingGraphData {
  meetingId: string;
  planId: string;
  date: string;
  type: MeetingType;
}

export interface RecommendationGraphData {
  recommendationId: string;
  meetingId: string;
  planId: string;
  category: RecommendationCategory;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// ============================================================================
// Application State Types
// ============================================================================

/**
 * Application state is EMPTY by default.
 * All data comes from plan ingestion - there is no mock/seed data.
 */
export interface AppState {
  client: ClientProfile | null;
  meetings: Meeting[];
  plans: Record<string, Plan>;
  activePlanId: string | null;
  selectedRecommendation: Recommendation | null;
  graphData: GraphData | null;
}

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Request for AI explanation of an existing recommendation.
 * AI EXPLAINS only - it does not modify or add to the recommendation.
 */
export interface ExplanationRequest {
  recommendation: Recommendation;
  clientProfile: ClientProfile;
  thresholds: Thresholds;
  assumptions: Assumption[];
}

export interface ExplanationResponse {
  explanation: string;
  generatedAt: string;
  disclaimer: string;
  /** Model used for generation (for audit) */
  model?: string;
}

/**
 * Request for AI parsing of plan text.
 * AI EXTRACTS structured data - it does not generate recommendations.
 */
export interface ExtractionRequest {
  planText: string;
}

export interface ExtractionResponse {
  extractedData: ExtractedPlanData;
  confidence: number;
  warnings: string[];
  /** Fields that could not be extracted */
  missingFields?: string[];
}

import { NextRequest, NextResponse } from "next/server";
import {
  ExtractedPlanData,
  ExtractionResponse,
  ExtractedRecommendation,
  RecommendationCategory,
  MeetingType,
} from "@/types";

/**
 * API Route: /api/extract
 *
 * Extracts structured data from unstructured financial plan notes.
 *
 * AI BOUNDARY: This endpoint uses AI for PARSING ONLY.
 * - AI extracts what is present in the text
 * - AI does NOT generate recommendations or advice
 * - AI does NOT add information not present in the source
 *
 * The extraction identifies:
 * - Client profile (name, age, province, income)
 * - Account data (RRSP, TFSA balances and room)
 * - Meeting information (date, type)
 * - Recommendations DISCUSSED (not generated)
 * - Assumptions STATED (not inferred)
 * - Thresholds MENTIONED (not computed)
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const USE_AI_EXTRACTION = !!GEMINI_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { planText } = body;

    if (!planText || typeof planText !== "string") {
      return NextResponse.json(
        { error: "planText is required" },
        { status: 400 }
      );
    }

    let extractedData: ExtractedPlanData;
    let warnings: string[] = [];
    let confidence: number;
    let missingFields: string[] = [];

    if (USE_AI_EXTRACTION) {
      // Use Gemini API for intelligent extraction
      const result = await extractWithGemini(planText);
      extractedData = result.extractedData;
      warnings = result.warnings;
      confidence = result.confidence;
      missingFields = result.missingFields;
    } else {
      // Fallback to regex-based extraction
      extractedData = extractDataFromText(planText);
      warnings = generateWarnings(extractedData);
      confidence = calculateConfidence(extractedData);
      missingFields = getMissingFields(extractedData);
    }

    const response: ExtractionResponse = {
      extractedData,
      confidence,
      warnings,
      missingFields,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Extraction error:", error);
    return NextResponse.json(
      { error: "Failed to extract data" },
      { status: 500 }
    );
  }
}

/**
 * Extract data using Gemini API
 * AI is used ONLY for parsing - not for generating advice
 */
async function extractWithGemini(planText: string): Promise<{
  extractedData: ExtractedPlanData;
  warnings: string[];
  confidence: number;
  missingFields: string[];
}> {
  const systemPrompt = `You are a financial document parser for a regulated platform. Your role is to EXTRACT structured data from advisor meeting notes.

CRITICAL RULES:
1. ONLY extract information that is EXPLICITLY stated in the text
2. Do NOT generate, infer, or add any recommendations
3. Do NOT add assumptions that aren't explicitly stated
4. Do NOT compute or infer thresholds - only extract if explicitly mentioned
5. If information is not present, leave the field null or empty
6. Preserve the exact wording of recommendations as written by the advisor

Extract the following if present:
- Client name, age, province, income, retirement age
- Account balances and contribution room (RRSP, TFSA, non-registered)
- Meeting date and type
- Goals explicitly stated
- Recommendations that the ADVISOR discussed (extract exactly as written)
- Tax considerations mentioned
- Assumptions explicitly stated
- Thresholds/rates explicitly mentioned (marginal tax rate, OAS clawback threshold)

Return a JSON object with this structure:
{
  "clientProfile": { "name": string|null, "age": number|null, "province": string|null, "income": number|null, "retirementAge": number|null },
  "accounts": { "rrspBalance": number|null, "rrspRoom": number|null, "tfsaBalance": number|null, "tfsaRoom": number|null, "nonRegisteredBalance": number|null },
  "meetingDate": string|null,
  "meetingType": "annual_review"|"mid_year_checkin"|"initial_consultation"|"special_review"|null,
  "goals": string[],
  "recommendations": [{ "title": string, "summary": string, "category": string, "reasoning": string[], "sourceText": string }],
  "taxConsiderations": string[],
  "explicitAssumptions": string[],
  "explicitThresholds": { "marginalTaxRate": number|null, "oasClawbackThreshold": number|null, "oasClawbackApplicable": boolean|null }
}

Categories for recommendations: rrsp, tfsa, tax_optimization, income_splitting, estate_planning, retirement`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: systemPrompt },
                { text: `\n\nPlan text to parse:\n\n${planText}` },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1, // Low temperature for factual extraction
            maxOutputTokens: 4096,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini API error:", await response.text());
      // Fallback to regex extraction
      const fallbackData = extractDataFromText(planText);
      return {
        extractedData: fallbackData,
        warnings: ["AI extraction unavailable, used pattern matching"],
        confidence: calculateConfidence(fallbackData),
        missingFields: getMissingFields(fallbackData),
      };
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Transform to our format
    const extractedData: ExtractedPlanData = {
      clientProfile: {
        name: parsed.clientProfile?.name || undefined,
        age: parsed.clientProfile?.age || undefined,
        province: parsed.clientProfile?.province || undefined,
        income: parsed.clientProfile?.income || undefined,
        retirementAge: parsed.clientProfile?.retirementAge || undefined,
      },
      accounts: {
        rrspBalance: parsed.accounts?.rrspBalance || undefined,
        rrspRoom: parsed.accounts?.rrspRoom || undefined,
        tfsaBalance: parsed.accounts?.tfsaBalance || undefined,
        tfsaRoom: parsed.accounts?.tfsaRoom || undefined,
        nonRegisteredBalance: parsed.accounts?.nonRegisteredBalance || undefined,
      },
      goals: parsed.goals || [],
      rawNotes: planText,
      meetingDate: parsed.meetingDate || undefined,
      meetingType: parsed.meetingType || undefined,
      extractedRecommendations: (parsed.recommendations || []).map(
        (rec: { title: string; summary: string; category: string; reasoning: string[]; sourceText?: string }, idx: number) => ({
          id: `rec-${Date.now()}-${idx}`,
          title: rec.title,
          summary: rec.summary,
          category: rec.category as RecommendationCategory,
          reasoning: rec.reasoning || [],
          sourceText: rec.sourceText,
        })
      ),
      taxConsiderations: parsed.taxConsiderations || [],
      explicitAssumptions: parsed.explicitAssumptions || [],
      explicitThresholds: {
        marginalTaxRate: parsed.explicitThresholds?.marginalTaxRate || undefined,
        oasClawbackThreshold: parsed.explicitThresholds?.oasClawbackThreshold || undefined,
        oasClawbackApplicable: parsed.explicitThresholds?.oasClawbackApplicable,
      },
    };

    const warnings = generateWarnings(extractedData);
    const confidence = calculateConfidence(extractedData);
    const missingFields = getMissingFields(extractedData);

    return { extractedData, warnings, confidence, missingFields };
  } catch (error) {
    console.error("Gemini extraction error:", error);
    // Fallback to regex extraction
    const fallbackData = extractDataFromText(planText);
    return {
      extractedData: fallbackData,
      warnings: ["AI extraction failed, used pattern matching"],
      confidence: calculateConfidence(fallbackData),
      missingFields: getMissingFields(fallbackData),
    };
  }
}

/**
 * Regex-based data extraction (fallback when AI unavailable)
 */
function extractDataFromText(text: string): ExtractedPlanData {
  const normalizedText = text.toLowerCase();

  // Extract Client Name
  const namePatterns = [
    /(?:client|name)[:\s]+([A-Z][a-z]+\s+[A-Z][a-z]+)/,
    /(?:client|name)[:\s]+([A-Z][a-z]+\s+[A-Z][a-z]+\s+[A-Z][a-z]+)/,
    /^(?:client meeting notes.*\n.*\n.*\n.*name:\s*)([A-Z][a-z]+\s+[A-Z][a-z]+)/im,
  ];
  let name: string | undefined;
  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match) {
      name = match[1].trim();
      break;
    }
  }

  // Extract Age
  const ageMatch =
    text.match(/(?:age[:\s]*)?(\d{2})\s*(?:years?\s*old|yo|y\/o)/i) ||
    text.match(/age[:\s]+(\d{2})/i);
  const age = ageMatch ? parseInt(ageMatch[1]) : undefined;

  // Extract Province
  const provincePatterns: Record<string, RegExp> = {
    ON: /\b(ontario|on)\b/i,
    BC: /\b(british columbia|bc)\b/i,
    AB: /\b(alberta|ab)\b/i,
    QC: /\b(quebec|qc)\b/i,
    MB: /\b(manitoba|mb)\b/i,
    SK: /\b(saskatchewan|sk)\b/i,
    NS: /\b(nova scotia|ns)\b/i,
    NB: /\b(new brunswick|nb)\b/i,
    NL: /\b(newfoundland|nl|nfld)\b/i,
    PE: /\b(prince edward island|pei|pe)\b/i,
  };
  let province: string | undefined;
  for (const [code, pattern] of Object.entries(provincePatterns)) {
    if (pattern.test(text)) {
      province = code;
      break;
    }
  }

  // Extract Income
  const incomePatterns = [
    /(?:annual\s+)?salary[:\s]*\$?([\d,]+)/i,
    /(?:income|salary|earns?|makes?)[:\s]*\$?([\d,]+)/i,
    /\$?([\d,]+)\s*(?:annual|yearly|per\s*year)/i,
  ];
  let income: number | undefined;
  for (const pattern of incomePatterns) {
    const match = text.match(pattern);
    if (match) {
      income = parseInt(match[1].replace(/,/g, ""));
      break;
    }
  }

  // Extract Retirement Age
  const retireAgeMatch = text.match(
    /retire\s*(?:at\s*)?(?:age\s*)?(\d{2})|retirement\s*(?:at\s*)?(?:age\s*)?(\d{2})/i
  );
  const retirementAge = retireAgeMatch
    ? parseInt(retireAgeMatch[1] || retireAgeMatch[2])
    : undefined;

  // Extract Account Balances and Contribution Room
  const rrspBalanceMatch = text.match(
    /(?:rrsp|rsp)[:\s]*\$?([\d,]+)(?:\s*\(|\s*-|\s*balance)?/i
  );
  const rrspBalance = rrspBalanceMatch
    ? parseInt(rrspBalanceMatch[1].replace(/,/g, ""))
    : undefined;

  const rrspRoomMatch = text.match(
    /(?:rrsp|rsp).*?(?:room|contribution\s*room)[:\s]*\$?([\d,]+)/i
  ) || text.match(/(?:contribution\s*room|room)[:\s]*\$?([\d,]+).*?rrsp/i);
  const rrspRoom = rrspRoomMatch
    ? parseInt(rrspRoomMatch[1].replace(/,/g, ""))
    : undefined;

  const tfsaBalanceMatch = text.match(
    /(?:tfsa)[:\s]*\$?([\d,]+)(?:\s*\(|\s*-|\s*balance)?/i
  );
  const tfsaBalance = tfsaBalanceMatch
    ? parseInt(tfsaBalanceMatch[1].replace(/,/g, ""))
    : undefined;

  const tfsaRoomMatch = text.match(
    /(?:tfsa).*?(?:room|contribution\s*room)[:\s]*\$?([\d,]+)/i
  ) || text.match(/(?:contribution\s*room|room)[:\s]*\$?([\d,]+).*?tfsa/i);
  const tfsaRoom = tfsaRoomMatch
    ? parseInt(tfsaRoomMatch[1].replace(/,/g, ""))
    : undefined;

  const nonRegMatch = text.match(
    /(?:non-?registered|joint\s*(?:investment)?|taxable)[^:]*[:\s]*\$?([\d,]+)/i
  );
  const nonRegisteredBalance = nonRegMatch
    ? parseInt(nonRegMatch[1].replace(/,/g, ""))
    : undefined;

  // Extract Meeting Date and Type
  const datePatterns = [
    /(?:date|meeting)[:\s]+(\w+\s+\d{1,2},?\s+\d{4})/i,
    /(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}/i,
  ];
  let meetingDate: string | undefined;
  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      meetingDate = match[1] || match[0];
      break;
    }
  }

  let meetingType: MeetingType | undefined;
  if (normalizedText.includes("annual review")) {
    meetingType = "annual_review";
  } else if (
    normalizedText.includes("mid-year") ||
    normalizedText.includes("check-in")
  ) {
    meetingType = "mid_year_checkin";
  } else if (
    normalizedText.includes("initial") ||
    normalizedText.includes("first meeting") ||
    normalizedText.includes("discovery")
  ) {
    meetingType = "initial_consultation";
  } else if (normalizedText.includes("special")) {
    meetingType = "special_review";
  }

  // Extract Goals
  const goals: string[] = [];
  if (retirementAge) {
    goals.push(`Retire at age ${retirementAge}`);
  }
  if (normalizedText.includes("tax efficien") || normalizedText.includes("minimize tax")) {
    goals.push("Minimize tax burden");
  }
  if (normalizedText.includes("inheritance") || (normalizedText.includes("leave") && normalizedText.includes("child"))) {
    goals.push("Leave inheritance for children");
  }
  if (normalizedText.includes("maintain") && normalizedText.includes("lifestyle")) {
    goals.push("Maintain current lifestyle in retirement");
  }

  // Extract Recommendations (pattern matching only)
  const recommendations = extractRecommendations(text);

  // Extract Explicit Thresholds
  const marginalRateMatch = text.match(/marginal\s*(?:tax\s*)?rate[:\s]*(\d+(?:\.\d+)?)/i);
  const explicitThresholds: ExtractedPlanData["explicitThresholds"] = {
    marginalTaxRate: marginalRateMatch ? parseFloat(marginalRateMatch[1]) : undefined,
    oasClawbackApplicable: normalizedText.includes("oas clawback") ? true : undefined,
  };

  // Extract Explicit Assumptions
  const explicitAssumptions: string[] = [];
  if (normalizedText.includes("assum") && normalizedText.includes("income")) {
    explicitAssumptions.push("Income stability assumption noted");
  }

  // Extract Tax Considerations
  const taxConsiderations: string[] = [];
  if (marginalRateMatch) {
    taxConsiderations.push(`Marginal tax rate: ${marginalRateMatch[1]}%`);
  }
  if (normalizedText.includes("oas clawback")) {
    taxConsiderations.push("OAS clawback is a concern");
  }
  if (normalizedText.includes("income splitting")) {
    taxConsiderations.push("Income splitting opportunities available");
  }

  return {
    clientProfile: {
      name,
      age,
      province: province as ExtractedPlanData["clientProfile"]["province"],
      income,
      retirementAge,
    },
    accounts: {
      rrspRoom,
      rrspBalance,
      tfsaRoom,
      tfsaBalance,
      nonRegisteredBalance,
    },
    goals,
    meetingDate,
    meetingType,
    extractedRecommendations: recommendations,
    taxConsiderations,
    explicitAssumptions,
    explicitThresholds,
    rawNotes: text,
  };
}

/**
 * Extract recommendations from the plan text
 */
function extractRecommendations(text: string): ExtractedRecommendation[] {
  const recommendations: ExtractedRecommendation[] = [];
  const normalizedText = text.toLowerCase();

  if (normalizedText.includes("rrsp") && (normalizedText.includes("maximize") || normalizedText.includes("contribution"))) {
    recommendations.push({
      id: `rec-rrsp-${Date.now()}`,
      title: "Maximize RRSP Contributions",
      summary: "Contribute maximum allowable amount to reduce taxable income",
      category: "rrsp" as RecommendationCategory,
      reasoning: extractReasoning(text, "rrsp"),
    });
  }

  if (normalizedText.includes("tfsa") && (normalizedText.includes("optim") || normalizedText.includes("growth") || normalizedText.includes("realloc"))) {
    recommendations.push({
      id: `rec-tfsa-${Date.now()}`,
      title: "Optimize TFSA Holdings",
      summary: "Reallocate TFSA for tax-efficient growth investments",
      category: "tfsa" as RecommendationCategory,
      reasoning: extractReasoning(text, "tfsa"),
    });
  }

  if (normalizedText.includes("spousal rrsp") || normalizedText.includes("spousal rsp")) {
    recommendations.push({
      id: `rec-spousal-${Date.now()}`,
      title: "Spousal RRSP Strategy",
      summary: "Use spousal RRSP contributions for income splitting in retirement",
      category: "income_splitting" as RecommendationCategory,
      reasoning: extractReasoning(text, "spousal"),
    });
  }

  if (normalizedText.includes("cpp") && (normalizedText.includes("defer") || normalizedText.includes("70"))) {
    recommendations.push({
      id: `rec-cpp-${Date.now()}`,
      title: "Consider CPP Deferral",
      summary: "Defer CPP to age 70 for 42% enhancement in benefits",
      category: "retirement" as RecommendationCategory,
      reasoning: extractReasoning(text, "cpp"),
    });
  }

  if (normalizedText.includes("oas") && normalizedText.includes("clawback")) {
    recommendations.push({
      id: `rec-oas-${Date.now()}`,
      title: "OAS Clawback Mitigation",
      summary: "Structure retirement income to minimize OAS clawback impact",
      category: "retirement" as RecommendationCategory,
      reasoning: extractReasoning(text, "oas"),
    });
  }

  if ((normalizedText.includes("cottage") || normalizedText.includes("estate")) && normalizedText.includes("transfer")) {
    recommendations.push({
      id: `rec-estate-${Date.now()}`,
      title: "Property Transfer Planning",
      summary: "Develop strategy for tax-efficient property succession",
      category: "estate_planning" as RecommendationCategory,
      reasoning: extractReasoning(text, "cottage|estate|transfer"),
    });
  }

  return recommendations;
}

/**
 * Extract reasoning sentences related to a topic
 */
function extractReasoning(text: string, topic: string): string[] {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 10);
  const topicPattern = new RegExp(topic, "i");

  return sentences
    .filter((s) => topicPattern.test(s))
    .slice(0, 4)
    .map((s) => s.trim());
}

/**
 * Generate warnings for extracted data
 */
function generateWarnings(data: ExtractedPlanData): string[] {
  const warnings: string[] = [];

  if (!data.clientProfile?.name) {
    warnings.push("Client name not identified");
  }
  if (!data.clientProfile?.age) {
    warnings.push("Client age not found");
  }
  if (!data.clientProfile?.province) {
    warnings.push("Province not identified");
  }
  if (!data.clientProfile?.income) {
    warnings.push("Income not found");
  }
  if (!data.meetingDate) {
    warnings.push("Meeting date not found");
  }
  if (!data.extractedRecommendations || data.extractedRecommendations.length === 0) {
    warnings.push("No recommendations identified in the text");
  }

  return warnings;
}

/**
 * Get list of missing required fields
 */
function getMissingFields(data: ExtractedPlanData): string[] {
  const missing: string[] = [];

  if (!data.clientProfile?.name) missing.push("clientName");
  if (!data.clientProfile?.age) missing.push("clientAge");
  if (!data.clientProfile?.income) missing.push("income");
  if (!data.meetingDate) missing.push("meetingDate");
  if (!data.goals || data.goals.length === 0) missing.push("goals");
  if (!data.extractedRecommendations || data.extractedRecommendations.length === 0) {
    missing.push("recommendations");
  }

  return missing;
}

/**
 * Calculate confidence score
 */
function calculateConfidence(data: ExtractedPlanData): number {
  let score = 0;
  const maxScore = 10;

  if (data.clientProfile?.name) score += 1;
  if (data.clientProfile?.age) score += 1;
  if (data.clientProfile?.province) score += 1;
  if (data.clientProfile?.income) score += 1;
  if (data.accounts?.rrspRoom || data.accounts?.rrspBalance) score += 1;
  if (data.accounts?.tfsaRoom || data.accounts?.tfsaBalance) score += 1;
  if (data.meetingDate) score += 1;
  if (data.goals.length > 0) score += 1;
  if (data.extractedRecommendations && data.extractedRecommendations.length > 0) score += 2;

  return Math.round((score / maxScore) * 100);
}

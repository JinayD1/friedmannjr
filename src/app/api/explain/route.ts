import { NextRequest, NextResponse } from "next/server";
import { ExplanationRequest, ExplanationResponse } from "@/types";

/**
 * API Route: /api/explain
 *
 * Generates a plain-English explanation for a recommendation.
 *
 * AI BOUNDARY: This endpoint uses AI for EXPLANATION ONLY.
 * - AI explains existing, advisor-approved recommendations
 * - AI NEVER introduces new advice or assumptions
 * - AI NEVER modifies the recommendation
 * - AI uses professional, compliant, client-friendly language
 *
 * The system prompt strictly constrains the LLM to:
 * 1. Only explain what was already decided by the advisor
 * 2. Use accessible language without jargon
 * 3. Include appropriate disclaimers
 * 4. Avoid providing additional advice
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const USE_AI_EXPLANATION = !!GEMINI_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const body: ExplanationRequest = await request.json();
    const { recommendation, clientProfile, thresholds, assumptions } = body;

    let explanation: string;
    let model: string | undefined;

    if (USE_AI_EXPLANATION) {
      const result = await generateExplanationWithGemini(
        recommendation,
        clientProfile,
        thresholds,
        assumptions
      );
      explanation = result.explanation;
      model = result.model;
    } else {
      // Fallback to template-based explanation
      explanation = generateTemplateExplanation(recommendation, clientProfile, thresholds);
      model = "template-fallback";
    }

    const response: ExplanationResponse = {
      explanation,
      generatedAt: new Date().toISOString(),
      disclaimer:
        "This explanation is AI-generated for informational purposes only. It does not constitute financial advice and is based solely on the advisor-approved recommendation shown.",
      model,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Explanation generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate explanation" },
      { status: 500 }
    );
  }
}

/**
 * Generate explanation using Gemini API
 * AI EXPLAINS only - it does not generate advice
 */
async function generateExplanationWithGemini(
  recommendation: ExplanationRequest["recommendation"],
  clientProfile: ExplanationRequest["clientProfile"],
  thresholds: ExplanationRequest["thresholds"],
  assumptions: ExplanationRequest["assumptions"]
): Promise<{ explanation: string; model: string }> {
  const systemPrompt = `You are a financial explanation assistant for a regulated client portal.
Your role is STRICTLY to explain existing, advisor-approved recommendations in plain English.

CRITICAL CONSTRAINTS:
1. You are EXPLAINING a recommendation that was ALREADY MADE by a human advisor
2. You must NOT provide new advice, suggest alternatives, or add recommendations
3. You must NOT introduce assumptions not provided in the context
4. You must NOT speculate about what the client should do beyond what was recommended
5. Use accessible, jargon-free language suitable for clients
6. Be professional and reassuring, but factual
7. Keep explanations concise (2-4 sentences)
8. Do NOT use phrases like "I recommend", "You should consider", or "It might be worth"

Your output should:
- Explain WHY this specific recommendation makes sense for this client's situation
- Reference the deterministic reasoning provided
- Use second person ("you", "your") to address the client directly
- Acknowledge this is explaining an existing advisor decision`;

  const userPrompt = `Explain this advisor-approved recommendation to the client:

RECOMMENDATION:
Title: ${recommendation.title}
Summary: ${recommendation.summary}
Category: ${recommendation.category}

CLIENT CONTEXT:
- Age: ${clientProfile.age}
- Province: ${clientProfile.province}
- Income: $${clientProfile.income?.toLocaleString() || "Not specified"}
- Target Retirement: Age ${clientProfile.retirementAge || "Not specified"}

THRESHOLDS (if applicable):
${thresholds.marginalTaxRate ? `- Marginal Tax Rate: ${thresholds.marginalTaxRate}%` : ""}
${thresholds.rrspRoom ? `- RRSP Room: $${thresholds.rrspRoom.toLocaleString()}` : ""}
${thresholds.tfsaRoom ? `- TFSA Room: $${thresholds.tfsaRoom.toLocaleString()}` : ""}
${thresholds.oasClawbackThreshold ? `- OAS Clawback Threshold: $${thresholds.oasClawbackThreshold.toLocaleString()}` : ""}

DETERMINISTIC REASONING PROVIDED:
${recommendation.deterministicReasoning.map((r, i) => `${i + 1}. ${r}`).join("\n")}

${assumptions.length > 0 ? `STATED ASSUMPTIONS:\n${assumptions.map((a) => `- ${a.description}`).join("\n")}` : ""}

Generate a 2-4 sentence plain-English explanation of why this recommendation was made for this client.`;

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
                { text: userPrompt },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.3, // Slightly creative but mostly factual
            maxOutputTokens: 500,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error("Gemini API error:", await response.text());
      return {
        explanation: generateTemplateExplanation(recommendation, clientProfile, thresholds),
        model: "template-fallback",
      };
    }

    const result = await response.json();
    const explanation = result.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    if (!explanation) {
      return {
        explanation: generateTemplateExplanation(recommendation, clientProfile, thresholds),
        model: "template-fallback",
      };
    }

    return {
      explanation,
      model: "gemini-2.0-flash",
    };
  } catch (error) {
    console.error("Gemini explanation error:", error);
    return {
      explanation: generateTemplateExplanation(recommendation, clientProfile, thresholds),
      model: "template-fallback",
    };
  }
}

/**
 * Template-based explanation generator (fallback)
 * Used when AI is unavailable
 */
function generateTemplateExplanation(
  recommendation: ExplanationRequest["recommendation"],
  _clientProfile: ExplanationRequest["clientProfile"],
  thresholds: ExplanationRequest["thresholds"]
): string {
  const templates: Record<string, string> = {
    rrsp: `Your advisor has recommended maximizing RRSP contributions based on your current financial situation. ${
      thresholds.rrspRoom
        ? `With $${thresholds.rrspRoom.toLocaleString()} in available contribution room`
        : "With available contribution room"
    }${
      thresholds.marginalTaxRate
        ? ` and a marginal tax rate of ${thresholds.marginalTaxRate}%`
        : ""
    }, this strategy can provide immediate tax savings while building retirement savings. Since retirement income is typically lower than working income, withdrawing these funds later may result in a lower overall tax burden.`,

    tfsa: `Your TFSA offers unique tax advantages that your advisor has identified as beneficial for your situation. ${
      thresholds.tfsaRoom
        ? `With $${thresholds.tfsaRoom.toLocaleString()} in contribution room available`
        : "With contribution room available"
    }, investments in your TFSA grow completely tax-free, and withdrawals won't affect your future government benefits like OAS. This makes it a flexible tool for building savings that can be accessed without tax consequences.`,

    retirement: `Your advisor has included this recommendation as part of your retirement income strategy. ${
      thresholds.oasClawbackThreshold
        ? `The OAS clawback threshold of $${thresholds.oasClawbackThreshold.toLocaleString()} is an important consideration for structuring your retirement income.`
        : "Structuring retirement income sources thoughtfully can help preserve government benefits."
    } By planning now, you can potentially optimize your income sources to reduce taxes in retirement.`,

    income_splitting: `Your advisor has identified income splitting as a strategy that may benefit your household. ${
      thresholds.marginalTaxRate
        ? `At your current marginal rate of ${thresholds.marginalTaxRate}%`
        : "Based on your tax situation"
    }, shifting income to a lower-taxed spouse can reduce your overall household tax burden. Tools like spousal RRSPs and pension income splitting can help achieve this over time.`,

    estate_planning: `This recommendation addresses the transfer of assets and estate considerations that your advisor has identified. Proper planning can help minimize taxes on asset transfers and ensure your wishes are carried out efficiently. The specific approach depends on your family situation and goals.`,

    tax_optimization: `Your advisor has recommended this tax optimization strategy based on your specific circumstances. ${
      thresholds.marginalTaxRate
        ? `At your current marginal rate of ${thresholds.marginalTaxRate}%`
        : "Based on your tax profile"
    }, there are opportunities to reduce your tax burden through strategic planning of income, deductions, and timing.`,
  };

  return (
    templates[recommendation.category] ||
    `This recommendation has been made by your advisor based on your specific financial situation. The reasoning provided above outlines the key factors supporting this approach. Your advisor has considered your current circumstances and long-term goals in making this recommendation.`
  );
}

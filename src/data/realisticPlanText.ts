/**
 * Realistic Mock Financial Plan Text
 *
 * This represents what an advisor would actually paste into the chat during a demo.
 * It contains natural-language notes from a client meeting, written in the style
 * a Canadian financial planner would use.
 *
 * Architecture Decision: This text is intentionally unstructured to demonstrate
 * the extraction capabilities. In a real scenario, advisors paste notes from
 * their CRM, meeting summaries, or client intake forms.
 */

export const REALISTIC_PLAN_TEXT = `CLIENT MEETING NOTES - Annual Review
Date: January 15, 2026
Advisor: Jennifer Morrison, CFP, FP Canada

CLIENT PROFILE
Name: Margaret Chen
Age: 52 years old
Province: Ontario
Marital Status: Married to David Chen (age 54, self-employed consultant)
Dependents: Two adult children (ages 24 and 21), youngest still in university

EMPLOYMENT & INCOME
Margaret: Senior Manager at a tech company, annual salary $165,000
David: Self-employed IT consultant, variable income averaging $95,000/year
Combined household income: approximately $260,000

CURRENT FINANCIAL POSITION

Registered Accounts:
- Margaret's RRSP: $287,000 (contribution room available: $42,000)
- David's RRSP: $156,000 (contribution room available: $28,000)
- Margaret's TFSA: $68,000 (contribution room available: $12,000)
- David's TFSA: $45,000 (contribution room available: $18,000)
- Margaret's employer pension: Defined contribution, current value ~$185,000

Non-Registered:
- Joint investment account: $125,000
- Emergency fund (HISA): $35,000

Real Estate:
- Primary residence in Oakville: estimated value $1.4M, mortgage balance $380,000
- Cottage in Muskoka (inherited from Margaret's parents): estimated $650,000, no mortgage

RETIREMENT GOALS
Margaret wants to retire at 60 (in 8 years), David is flexible but would like to wind down consulting by 62. They want to maintain their current lifestyle in retirement, which we estimate at ~$120,000/year after-tax spending.

Key goals discussed:
1. Retire comfortably at 60/62 with $120K annual spending
2. Minimize tax burden in retirement years
3. Help youngest child finish university (2 more years)
4. Eventually downsize primary residence and keep cottage
5. Leave meaningful inheritance to children

TAX CONSIDERATIONS
Current marginal rate: 46.41% (combined federal + Ontario for income over $150K)
We discussed that retirement income will likely be lower, targeting 30-33% marginal rate.
OAS clawback is a concern - with pension, RRIF, and CPP, they may exceed the $86,912 threshold.
David's self-employment income creates opportunity for income splitting via spousal RRSP.

RETIREMENT INCOME SOURCES (projected at age 65)
- CPP (both): ~$32,000 combined if taken at 65
- OAS (both): ~$16,000 combined (assuming no clawback)
- Margaret's DC pension: ~$15,000/year
- RRIF withdrawals: TBD based on planning

ESTATE PLANNING NOTES
Both have updated wills (done 2023). POA documents in place.
Cottage succession plan: Margaret wants to transfer to children eventually, discussed joint tenancy vs. trust options.
No life insurance currently - dropped term policies when mortgage paid down.

MEETING SUMMARY & RECOMMENDATIONS DISCUSSED

1. RRSP STRATEGY
Given Margaret's high marginal rate (46.41%), maximizing RRSP contributions provides significant immediate tax savings. With $42,000 of room available, she could save approximately $19,500 in taxes this year. We discussed front-loading contributions before her income potentially decreases in retirement.

2. TFSA OPTIMIZATION
TFSAs should hold growth-oriented investments since gains are tax-free. Currently, Margaret's TFSA holds GICs which is inefficient. Recommended reallocating to equity ETFs and moving fixed income to non-registered where interest can be offset.

3. SPOUSAL RRSP CONTRIBUTIONS
David should contribute to a spousal RRSP in Margaret's name. This will:
- Give David the tax deduction at his marginal rate
- Allow Margaret to withdraw at her lower retirement rate
- Balance their retirement income sources for pension splitting

4. CPP DEFERRAL CONSIDERATION
Discussed deferring CPP to age 70 for the 42% enhancement. With their other income sources, they can bridge the gap. Break-even around age 82-83, and family longevity suggests this is reasonable.

5. OAS CLAWBACK PLANNING
With combined income from pension, RRIF minimums, and CPP, they may face OAS clawback. Strategies discussed:
- Maximize TFSA to create tax-free retirement income
- Consider timing of RRIF withdrawals
- TFSA withdrawals don't count toward clawback threshold

6. COTTAGE TRANSFER PLANNING
Discussed the capital gains implications of cottage transfer. Options include:
- Principal residence election on cottage for some years
- Gradual gifting of ownership to children
- Setting up a family trust

ACTION ITEMS FOR NEXT MEETING
- Margaret to confirm pension commuted value option
- Both to provide updated CRA Notice of Assessment
- David to review incorporation benefits with accountant
- Schedule follow-up in 6 months to review implementation

Next meeting scheduled: July 2026

---
Notes prepared by: Jennifer Morrison, CFP
This summary is for planning purposes and does not constitute legal or tax advice.
`;

/**
 * Alternative shorter example for quick demos
 */
export const SHORT_PLAN_TEXT = `Quick Meeting Notes - Margaret Chen, Age 52, Ontario

Income: $165,000 (tech manager) + spouse David $95,000 (consultant)
Combined: $260,000/year

Accounts:
- RRSP: $287,000 (room: $42,000)
- TFSA: $68,000 (room: $12,000)
- Pension: $185,000 DC plan
- Non-reg: $125,000 joint

Goals: Retire at 60, maintain $120K/year lifestyle, help kid finish university, keep cottage

Tax rate: 46.41% combined marginal
OAS clawback concern in retirement

Recommendations:
1. Max out RRSP - $19K tax savings at current rate
2. Move TFSA from GICs to growth investments
3. David contribute to spousal RRSP for income splitting
4. Consider CPP deferral to 70 for 42% boost
5. Plan TFSA withdrawals to avoid OAS clawback
6. Review cottage transfer options for estate`;

/**
 * Example of meeting summary from a previous meeting (for meeting history demo)
 */
export const PREVIOUS_MEETING_JULY_2025 = `MID-YEAR CHECK-IN NOTES
Date: July 10, 2025
Client: Margaret Chen

REVIEW OF PROGRESS
- Margaret contributed $25,000 to RRSP (of $42K available)
- TFSA reallocation to equity ETFs completed
- David met with accountant re: incorporation - decided against for now

MARKET UPDATE
Portfolio down 8% YTD due to market volatility. Discussed staying the course with long-term allocation.

UPDATED SITUATION
- Youngest child confirmed one more year of university support needed
- No changes to retirement timeline
- Cottage property taxes increased significantly

RECOMMENDATIONS THIS MEETING
1. Continue RRSP contributions through year-end
2. Review emergency fund - consider topping up given market volatility
3. Hold off on major cottage renovations until property tax situation clarified`;

export const INITIAL_CONSULTATION_MARCH_2025 = `INITIAL CONSULTATION
Date: March 5, 2025
Client: Margaret Chen (new client)

DISCOVERY MEETING NOTES
First meeting with Margaret and David. Referred by colleague at David's former employer.

CURRENT SITUATION
- Ages 51/53 at time of meeting
- Combined income ~$250K
- Haven't done comprehensive financial planning before
- Basic RRSPs and TFSAs in place but not optimized
- Concerned about "doing the right things" for retirement

INITIAL GOALS IDENTIFIED
- Understand if retirement at 60 is realistic
- Get organized with financial picture
- Ensure cottage can stay in family

INITIAL RECOMMENDATION
Develop comprehensive financial plan with focus on:
1. Retirement income projection
2. Tax optimization strategy
3. Estate planning basics`;

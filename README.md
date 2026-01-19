# Financial Planning Explanation Portal

A client-facing portal for understanding advisor-approved financial recommendations. Built as a demonstration of responsible AI integration in regulated financial services.

---

**DISCLAIMER**: This is a demonstration prototype only. It does not provide actual financial, tax, or legal advice. All values are mocked for illustration purposes. Consult qualified professionals for real financial decisions.

---

## Problem

Financial planning clients often receive recommendations from advisors but struggle to understand the underlying reasoning. Traditional financial documents are dense with jargon and technical details. Clients need:

1. Clear, plain-English explanations of recommendations
2. Transparency about the rules and thresholds that inform decisions
3. Understanding of what assumptions underpin their plan
4. Trust that AI assistance is properly constrained

## Approach

This portal solves these problems through a carefully architected separation of concerns:

### 1. Deterministic Logic (Rules Engine)
All financial rules, tax thresholds, and eligibility logic are stored in static configuration files. This includes:
- CRA tax rules (RRSP, TFSA, OAS, CPP)
- Income thresholds and marginal rates
- Contribution room calculations

**Key file**: `src/data/taxRules.ts`

### 2. AI-Generated Explanations (Constrained LLM)
AI is used ONLY to explain existing, advisor-approved recommendations in accessible language. The AI:
- Never generates new recommendations
- Never introduces new assumptions
- Only explains based on provided reasoning
- Always includes clear disclaimers

**Key file**: `src/app/api/explain/route.ts`

### 3. Structured Data Extraction
A chat interface allows advisors to paste unstructured plan notes and extract structured data. The AI extracts but does not advise.

**Key file**: `src/app/api/extract/route.ts`

### 4. Visual Separation
The UI clearly distinguishes:
- **Green labels**: Deterministic content (rules, thresholds, computed values)
- **Purple labels**: AI-generated content (explanations only)

This separation is critical for compliance and client trust.

## Architecture

```
src/
├── app/
│   ├── page.tsx                 # Client dashboard
│   ├── plan/[planId]/page.tsx   # Plan overview
│   ├── api/
│   │   ├── explain/route.ts     # AI explanation endpoint
│   │   └── extract/route.ts     # Data extraction endpoint
│   ├── globals.css              # Enterprise styling
│   └── layout.tsx               # App shell with disclaimers
├── components/
│   ├── MeetingTimeline.tsx      # Meeting history list
│   ├── ClientSnapshot.tsx       # Client demographics display
│   ├── GoalsList.tsx            # Financial goals display
│   ├── RecommendationsList.tsx  # Recommendations with "Why?" buttons
│   ├── RecommendationPanel.tsx  # Full explanation panel (core feature)
│   └── ChatIngestion.tsx        # Plan ingestion chat interface
├── data/
│   ├── taxRules.ts              # Static CRA rules configuration
│   └── mockData.ts              # Mock clients, plans, meetings
├── types/
│   └── index.ts                 # TypeScript type definitions
└── lib/                         # Utility functions (future)
```

## Key Components

### RecommendationPanel (Core Feature)
The "Why This Recommendation?" panel contains five clearly labeled sections:

| Section | Source | Purpose |
|---------|--------|---------|
| A. Plain-English Explanation | AI Generated | Accessible explanation |
| B. Tax Rules Referenced | Static Rules | CRA guidelines cited |
| C. Thresholds & Triggers | Computed Values | Numeric inputs used |
| D. Assumptions Made | Stated Assumptions | What was assumed |
| E. Logic Breakdown | Visual Separation | Clear source attribution |

### Chat Ingestion
Allows pasting unstructured notes like:
```
Client: John Smith, 52 years old, lives in Ontario
Annual income approximately $145,000
Has about $28,000 in RRSP contribution room
Goals: Retire at 60, maximize tax efficiency
```

And extracting structured JSON:
```json
{
  "clientProfile": { "age": 52, "province": "ON", "income": 145000 },
  "accounts": { "rrspRoom": 28000 },
  "goals": ["Retire at age 60", "Maximize tax efficiency"]
}
```

## Tradeoffs

### Made These Choices

1. **Mock AI responses instead of real LLM calls**
   - Why: No API keys needed for demo; predictable behavior
   - Tradeoff: Can't demonstrate real natural language variation
   - Mitigation: Mock responses follow exact patterns a real LLM would use

2. **In-memory state instead of database**
   - Why: Simpler setup; focus on UX over infrastructure
   - Tradeoff: Data doesn't persist; no real multi-tenancy
   - Mitigation: Clear data models ready for database integration

3. **Client-side rendering for panels**
   - Why: Responsive UX; immediate feedback
   - Tradeoff: SEO less relevant; slight hydration overhead
   - Mitigation: App shell is SSR; dynamic content is interactive

4. **Tailwind CSS v4 for styling**
   - Why: Modern, maintainable; enterprise-appropriate
   - Tradeoff: Newer version, less community examples
   - Mitigation: Simple utility usage; no complex plugins

### Compliance Decisions

1. **AI content always labeled** - Purple badges distinguish AI from rules
2. **Disclaimers everywhere** - Header, footer, and within panels
3. **Read-only for clients** - No ability to modify recommendations
4. **No advice generation** - AI explains, never recommends

## Running Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Visit `http://localhost:3000` to see the portal.

## Next Steps for Production Integration

### 1. Real LLM Integration
Replace mock responses in `src/app/api/explain/route.ts` with:
```typescript
const response = await anthropic.messages.create({
  model: "claude-3-sonnet-20240229",
  system: "You are a financial explanation assistant...",
  messages: [{ role: "user", content: prompt }]
});
```

### 2. Database Integration
Replace `mockData.ts` with:
- PostgreSQL/MongoDB for client and plan storage
- Prisma or similar ORM for type-safe queries
- Row-level security for multi-tenancy

### 3. Authentication
Add NextAuth.js or similar:
- SSO integration for advisor firms
- Read-only tokens for client sharing
- Audit logging for compliance

### 4. Caching & Performance
- Redis for LLM response caching
- Edge functions for global latency
- Response streaming for large explanations

### 5. Compliance Enhancements
- Complete audit trail of all AI generations
- Version control for rules engine changes
- A/B testing framework for explanation quality
- Regulatory review workflow before publishing

### 6. Monitoring
- LLM output monitoring for drift detection
- Client feedback collection
- Explanation quality metrics

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **State**: React hooks (in-memory)
- **API**: Next.js Route Handlers

## License

This is a demonstration project. Not for production use without significant modification and compliance review.

---

Built with care for transparency, trust, and regulatory compliance.

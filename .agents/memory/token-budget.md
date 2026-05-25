---
name: Groq token budget limits and fixes
description: Free-tier Groq caps ~12000 tokens per request total (input+output). Fixes applied to synthesize and integrate routes.
---

## The rule
Groq free tier: ~12,000 tokens per request (input + output combined). Exceeding this returns a 413 error. `max_completion_tokens` counts against the budget even if the model generates fewer tokens.

**Why:** 5 integration cards were firing simultaneously, each requesting 1500 output tokens + ~600 input = 2100 tokens × 5 = 10,500 tokens simultaneously. Synthesize was requesting 8192 output tokens alone.

**How to apply — current limits:**
- `synthesize.ts`: `max_completion_tokens: 1500`, content truncated to 3,500 chars server-side, context truncated to 500 chars
- `intelligence.ts` (integrate): `max_completion_tokens: 800`, content already truncated to 6,000 chars server-side
- `IntegrationsPanel.tsx`: cards staggered by index (card 0 fires at 1800ms, card 1 at 3800ms, etc. with 2000ms gap), content sent truncated to 2,000 chars client-side

## Future consideration
If moving to a paid Groq tier or a different model, these limits can be relaxed. The stagger in IntegrationsPanel is the most impactful UX tradeoff — it makes the last card take ~10s to populate. Consider a queue-based approach for better UX at higher token budgets.

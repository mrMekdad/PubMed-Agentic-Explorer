# PubMed-Agentic-Explorer

Autonomous literature discovery and analysis: search PubMed, have an LLM rank results by how pertinent they are to a research question, and gate premium use behind Firebase accounts and Stripe subscriptions.

![Architecture](architecture.svg)

## Stack

| Layer | Tech |
|---|---|
| Client | React 19, Vite, Tailwind |
| Server | Express (`server.ts`), run with `tsx` |
| Data source | PubMed responses (XML) parsed with `fast-xml-parser` |
| AI | Gemini via `@google/genai` |
| Auth + data | Firebase Auth, Firestore |
| Payments | Stripe Checkout |

## Run locally

```bash
bun install            # or npm install
cp .env.example .env   # fill in GEMINI_API_KEY and STRIPE_SECRET_KEY
npm run dev
```

Use Stripe **test** keys while developing. Never commit real secret keys. `.env` is git-ignored.

## Security model

Access rules live in `firestore.rules` and are documented, with a test matrix, in [`security_spec.md`](security_spec.md). The spec lists 12 hostile payloads that must be rejected, including role self-escalation, identity spoofing, shadow fields, oversized strings and forged timestamps.

## AI-assisted development

This project was generated from the `google-gemini/aistudio-repository-template` and built with AI assistance. Security rules and the test matrix in `security_spec.md` document the access decisions.

## Project history

Commit history is real and unedited. See [`JOURNEY.md`](JOURNEY.md) for how the project progressed.

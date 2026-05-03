# Hagglr — local car selling agent

A web app that helps a private individual (not a dealer) sell their car. It triages inbound buyer messages, flags scams, drafts replies, and suggests prices — but the human approves every outbound action. No platform integrations, no auto-posting. Paste a message in, copy the approved reply out.

**All inference is local via [Ollama](https://ollama.com).** No data leaves your machine.

## Setup

### 1. Install Ollama

Download and install Ollama from https://ollama.com/download. The installer will set up the local server automatically; on macOS it lives in your menu bar.

### 2. Pull the default model

```sh
ollama pull qwen2.5:7b-instruct
```

This is the recommended default — strong instruction following at ~8GB of memory. Other reasonable choices:

- **16GB+ free RAM**: `qwen2.5:14b-instruct` or `llama3.1:8b-instruct`
- **<8GB free RAM**: `llama3.2:3b-instruct` (lower quality on draft replies)

To switch models, edit `OLLAMA_MODEL` in `.env` and restart the dev server.

### 3. Verify Ollama is responding

```sh
ollama run qwen2.5:7b-instruct "say hi"
```

### 4. Project setup

```sh
npm install
cp .env.example .env
npm run db:setup    # runs migrations + creates one demo car with sample messages
npm run dev
```

Open http://localhost:3000.

The header shows a green dot when Ollama is reachable and the configured model is pulled, red otherwise. `/api/health` returns the same status as JSON.

## What the demo looks like

`npm run db:setup` seeds:

- A 2003 Honda Accord with realistic condition notes and pricing.
- Three sample inbound buyer messages: one serious buyer, one lowballer, one classic overpayment scam.

Open the car's inbox and triage each message — the analysis runs on demand so you can see the LLM in action.

## Workflow

1. **Add a car** at `/cars/new`. Enter the VIN — year, make, model, and trim auto-fill from the free [NHTSA vPIC API](https://vpic.nhtsa.dot.gov/api/).
2. **Get a price suggestion** by pasting 3–5 listings of similar cars. The model uses only what you paste — it refuses to invent prices from training data.
3. **Triage messages** in the car's inbox. Paste in an inbound message; the agent returns a classification (serious buyer / lowballer / dealer / tire kicker / scam / unclear), scam-pattern flags, a draft reply in casual seller voice, and notes.
4. **Approve, edit, regenerate, or reject** each draft. Approve copies the final reply to your clipboard so you can paste it back into Marketplace, Craigslist, email, or wherever the message came from.

## Architecture

- **Next.js 16** App Router + TypeScript + Tailwind CSS 4
- **SQLite + Prisma** (file at `prisma/dev.db`)
- **`ollama` npm client** to a local Ollama server at `http://localhost:11434`
- **Zod 4** for boundary validation; structured outputs use Ollama's `format` parameter with the JSON schema generated from the same Zod schema (defense in depth: parse, then re-validate).

Prompts live in `src/prompts/*` as exported template strings. Every LLM call is logged to the `LlmCall` table during development for debugging — open Prisma Studio with `npm run db:studio` to inspect.

## Configuration

`.env`:

```
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=qwen2.5:7b-instruct
DATABASE_URL=file:./dev.db
```

`OLLAMA_MODEL` is read at request time, so you can swap it with a single `.env` edit + dev-server restart.

## What's not in scope

By design this MVP does **not** include:

- Authentication or multi-user
- Posting to Marketplace / Craigslist / AutoTrader (violates their ToS — paste both directions)
- Email / SMS sending
- Photo upload + vision analysis
- Negotiation counter-offer engine
- Title transfer or DMV paperwork

## Scripts

| script              | what it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `npm run dev`       | Start the dev server                                               |
| `npm run build`     | Production build                                                   |
| `npm run db:setup`  | Apply migrations, generate client, seed a demo car + 3 messages    |
| `npm run db:reset`  | Wipe the DB and re-seed                                            |
| `npm run db:studio` | Open Prisma Studio at http://localhost:5555                        |
| `npm run lint`      | ESLint                                                             |

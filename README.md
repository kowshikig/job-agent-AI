# Job application agent
Paste a job description. The agent picks the key skills, checks them against `resume.txt` with a tool, and saves to a tracker only after you approve.

React, TypeScript, Vite, Node, tool calling on Groq (no agent framework).

## Run (Node 20.6+)
1. `npm install`
2. Copy `.env.example` to `.env` and add a free key from console.groq.com
3. `npm run server` in one terminal, `npm run dev` in another
4. `npm run eval` runs three test cases

## Design
- Human approval before anything is written
- Tool errors go back to the model; the loop is capped at 6 model turns
- Every tool call is shown in the UI

## Limits
Keyword matching misses synonyms. Runs are held in memory. Local use only.

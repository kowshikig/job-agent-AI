# Job application agent

Paste a job link or description to see how a resume matches it. The agent picks key skills, checks them with a tool, and asks for approval before saving.
<img width="1264" height="940" alt="Screenshot 2026-12-23 at 2 13 03 PM" src="https://github.com/user-attachments/assets/bac30f4a-e083-4192-9bc5-65d59f28394c" />
<img width="1240" height="855" alt="Screenshot 2026-12-23 at 2 10 06 PM" src="https://github.com/user-attachments/assets/bed381ac-dd1d-4b39-9e80-ae2a7611fec8" />
<img width="1251" height="934" alt="Screenshot 2026-12-23 at 2 15 44 PM" src="https://github.com/user-attachments/assets/37251f38-e851-4860-990d-b77cfcacd1eb" />



## Features
- Reads job pages from a link, with pasting as a fallback
- Match percentage with matched and missing skills
- Job dashboard: experience, location, work mode, posted date, expiry and salary
- Application tracker with add and delete
- Every tool call is visible in the UI

## Tech
React, TypeScript, Vite, Node, and tool calling with gpt-oss-120b on Groq (no agent framework).

## Run locally (Node 20.6+)
1. `npm install`
2. Copy `.env.example` to `.env` and add a free key from console.groq.com
3. Edit `resume.txt` with your own experience
4. Run `npm run server` and `npm run dev` in separate terminals
5. Run `npm run eval` to test the agent

## Design decisions
- The agent can't save a match without user approval
- Tool errors go back to the model, and the loop is capped at 6 turns
- The link reader blocks private network addresses

## Limitations
- Skill matching relies mostly on exact words
- Some job sites block link reading
- Dashboard details come from text patterns and can be wrong
- Built for local use

Built with AI assistance.

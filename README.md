# NEXUS AGI 0.1

An experimental AI assistant with text and voice chat. It is a first foundation, not an AGI.

## Works in 0.1
Streaming chat, voice input and speech (where the browser supports them), animated orb, session history.

## Not implemented yet
Persistent memory, vision, web research, agents, learning.

## Setup
1. Get a key at https://aistudio.google.com/apikey
2. In Vercel: Project > Settings > Environment Variables, add `GEMINI_API_KEY`.
3. Optional: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`).
4. Redeploy.

Local use: `npm install`, copy `.env.example` to `.env.local`, then `npm run dev`.

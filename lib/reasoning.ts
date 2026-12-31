import type { Msg } from './security';

export const model = () => process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export function askModel(messages: Msg[], key: string, signal: AbortSignal) {
  const first = messages.findIndex((m) => m.role === 'user');
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model())}:streamGenerateContent?alt=sse`,
    {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'You are NEXUS, a helpful research assistant. Be clear, honest and concise. Reply in the language the user writes in. Say when you are unsure. You cannot browse the web or remember past sessions.' }] },
        contents: messages.slice(Math.max(first, 0)).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })),
      }),
    }
  );
}

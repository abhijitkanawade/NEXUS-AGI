import { askModel, model } from '@/lib/reasoning';
import { rateLimited, validMessages } from '@/lib/security';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const fail = (error: string, status: number) => Response.json({ error }, { status });

export function GET() {
  return Response.json({ configured: Boolean(process.env.GEMINI_API_KEY), model: model() });
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return fail('Request blocked.', 403);
  if (rateLimited(req.headers.get('x-forwarded-for') ?? 'local')) return fail('Too many messages. Wait one minute.', 429);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail('GEMINI_API_KEY is missing. Add it in Vercel settings, then redeploy.', 503);
  const body = await req.json().catch(() => null);
  if (!validMessages(body?.messages)) return fail('That message is empty or too long.', 400);

  let res: Response;
  try {
    res = await askModel(body.messages, key, req.signal);
  } catch {
    return fail('Could not reach the AI service. Try again.', 502);
  }
  if (!res.ok || !res.body) {
    console.error('Gemini error', res.status);
    if (res.status === 429) return fail('Free limit reached. Try again later.', 429);
    if (res.status === 404) return fail('Model not found. Change GEMINI_MODEL in Vercel.', 502);
    return fail(`AI service error ${res.status}. Check your API key.`, 502);
  }

  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';
  const text = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, out) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        try {
          const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content?.parts ?? [];
          for (const p of parts) if (p.text && !p.thought) out.enqueue(encoder.encode(p.text));
        } catch {}
      }
    },
  });
  return new Response(res.body.pipeThrough(text), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

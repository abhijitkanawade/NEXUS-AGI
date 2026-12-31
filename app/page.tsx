'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';
import type { Msg } from '@/lib/security';
import { createRecognition, speak } from '@/lib/voice';
import { modules } from '@/lib/modules';

type State = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

export default function Home() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [state, setState] = useState<State>('idle');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('Checking connection');
  const [muted, setMuted] = useState(false);
  const [lang, setLang] = useState('en-IN');
  const [settings, setSettings] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const rec = useRef<any>(null);
  const loaded = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  useEffect(() => {
    try { setMessages(JSON.parse(sessionStorage.getItem('nexus') || '[]')); } catch {}
    fetch('/api/chat').then((r) => r.json())
      .then((d) => setStatus(d.configured ? `Key set, model ${d.model}` : 'API key missing'))
      .catch(() => setStatus('Offline'));
  }, []);

  useEffect(() => {
    if (!loaded.current) { loaded.current = true; return; }
    try { sessionStorage.setItem('nexus', JSON.stringify(messages)); } catch {}
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  function stop() {
    abort.current?.abort();
    rec.current?.abort();
    window.speechSynthesis?.cancel();
    setState('idle');
  }

  async function send(text: string) {
    const content = text.trim().slice(0, 4000);
    if (!content || state === 'thinking') return;
    window.speechSynthesis?.cancel();
    const history: Msg[] = [...messages, { role: 'user', content }];
    setMessages(history);
    setInput('');
    setNote('');
    setState('thinking');
    const controller = new AbortController();
    abort.current = controller;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-19).map((m) => ({ ...m, content: m.content.slice(0, 4000) })) }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server error ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        if (reply) setMessages([...history, { role: 'assistant', content: reply }]);
      }
      if (!reply) throw new Error('The model returned no text. Try rephrasing.');
      setState('idle');
      if (!mutedRef.current) speak(reply, lang, () => setState('speaking'), () => setState('idle'));
    } catch (e) {
      if (controller.signal.aborted) return;
      setState('error');
      setNote((e as Error).message);
    }
  }

  function listen() {
    if (state === 'listening') return stop();
    const r = createRecognition(lang);
    if (!r) return setNote('Voice input is not supported in this browser. Try Chrome, or type.');
    stop();
    rec.current = r;
    r.onstart = () => { setNote(''); setState('listening'); };
    r.onresult = (e: any) => send(e.results[0][0].transcript);
    r.onerror = (e: any) => {
      if (e.error === 'aborted') return;
      setState('error');
      setNote(e.error === 'not-allowed' ? 'Microphone permission is blocked. Allow it in site settings.' : `Voice error: ${e.error}`);
    };
    r.onend = () => setState((s) => (s === 'listening' ? 'idle' : s));
    r.start();
  }

  return (
    <main>
      <header>
        <div><h1>NEXUS</h1><small>{status}</small></div>
        <button onClick={() => { stop(); setMessages([]); setNote(''); }}>New chat</button>
        <button onClick={() => setSettings(!settings)} aria-expanded={settings}>Settings</button>
      </header>

      {settings && (
        <section className="panel">
          <label>Voice language{' '}
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="en-IN">English (India)</option>
              <option value="mr-IN">मराठी</option>
              <option value="hi-IN">हिन्दी</option>
            </select>
          </label>
          <label><input type="checkbox" checked={muted} onChange={(e) => { setMuted(e.target.checked); if (e.target.checked) { window.speechSynthesis?.cancel(); setState((s) => (s === 'speaking' ? 'idle' : s)); } }} /> Mute replies</label>
          <ul>{modules.map(([n, s]) => <li key={n}><b>{n}</b>: {s}</li>)}</ul>
        </section>
      )}

      <div className={`orb ${state}`} role="status" aria-label={state}><i /><i /></div>
      <p className="state">{note || state}</p>

      <section className="chat" aria-live="polite">
        {messages.length === 0 && <p className="empty">Ask a question by typing or tapping Speak.</p>}
        {messages.map((m, i) => <div key={i} className={m.role}>{m.content}</div>)}
        <div ref={end} />
      </section>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <button type="button" onClick={listen} disabled={state === 'thinking'}>{state === 'listening' ? 'Cancel' : 'Speak'}</button>
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={4000} placeholder="Message NEXUS" aria-label="Message" />
        {state === 'thinking' || state === 'speaking'
          ? <button type="button" onClick={stop}>Stop</button>
          : <button type="submit" disabled={!input.trim()}>Send</button>}
      </form>
    </main>
  );
}

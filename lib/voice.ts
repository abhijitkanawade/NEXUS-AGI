/* eslint-disable @typescript-eslint/no-explicit-any */
export function createRecognition(lang: string): any {
  const w = window as any;
  const R = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!R) return null;
  const r = new R();
  r.lang = lang;
  r.interimResults = false;
  return r;
}

export function speak(text: string, lang: string, onStart: () => void, onEnd: () => void) {
  if (!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[*#`_]/g, ''));
  u.lang = lang;
  u.onstart = onStart;
  u.onend = onEnd;
  u.onerror = onEnd;
  speechSynthesis.speak(u);
  return true;
}

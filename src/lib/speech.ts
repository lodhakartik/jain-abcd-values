let armed = false;

export function armSpeech(): void {
  armed = true;
}

export function speak(text: string, opts: { rate?: number; pitch?: number; force?: boolean } = {}): void {
  if (typeof window === "undefined") return;
  if (!opts.force && !armed) return;
  const synth = window.speechSynthesis;
  if (!synth) return;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = opts.rate ?? 0.88;
    u.pitch = opts.pitch ?? 1.05;
    u.lang = "en-US";
    synth.speak(u);
  } catch {
    // speech unavailable on some browsers — silently ignore
  }
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // not supported (iOS Safari) — ignore
  }
}

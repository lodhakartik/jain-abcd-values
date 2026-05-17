import { useEffect, useMemo, useState } from "react";
import { useGame } from "../store/gameStore";
import { speak } from "../lib/speech";
import type { Mode } from "../types/game";

const CONFETTI_COLORS = ["#C8A14B", "#7A1D1D", "#D97706", "#65A30D"];
const CONFETTI_COUNT = 36;

interface ConfettiPiece {
  id: number;
  x: number;
  delay: number;
  duration: number;
  color: string;
  rotate: number;
}

const MODE_TITLE: Record<Mode, string> = {
  learn: "Learn Cards",
  quiz: "Quiz",
  memory: "Memory Match",
  drag: "Drag Match",
};

const MODE_EMOJI: Record<Mode, string> = {
  learn: "📖",
  quiz: "❓",
  memory: "🃏",
  drag: "🎯",
};

const MODE_MESSAGE: Record<Mode, (stars: number) => string> = {
  learn: () => "Beautiful! You learned every Jain value from A to Z.",
  quiz: (s) => (s >= 3 ? "Wonderful — you know your values!" : s === 2 ? "Lovely work — keep going!" : s === 1 ? "Nice try — try once more!" : "That is okay — let us try together!"),
  memory: (s) => (s >= 3 ? "What a memory!" : s === 2 ? "Great match-up!" : "Try again, you will be faster!"),
  drag: (s) => (s >= 3 ? "Perfect — no slips!" : s === 2 ? "Almost flawless!" : "Good effort — try again!"),
};

export default function Result() {
  const result = useGame((s) => s.lastResult);
  const goTo = useGame((s) => s.goTo);
  const startQuiz = useGame((s) => s.startQuiz);
  const startMemory = useGame((s) => s.startMemory);
  const startDrag = useGame((s) => s.startDrag);

  // Confetti pieces are deterministic per mount (re-built when result changes).
  const pieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.6,
      duration: 2.2 + Math.random() * 1.2,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rotate: Math.floor(Math.random() * 360),
    }));
  }, [result?.mode, result?.score]);

  const [burstReady, setBurstReady] = useState(false);
  useEffect(() => {
    setBurstReady(true);
  }, []);

  useEffect(() => {
    if (!result) return;
    const msg =
      result.mode === "learn"
        ? `Wonderful! You mastered all twenty-six letters!`
        : `You got ${result.score} out of ${result.total}. ${MODE_MESSAGE[result.mode](result.stars)}`;
    speak(msg, { force: true });
  }, [result?.mode, result?.score]);

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="card p-8 text-center max-w-md">
          <p className="text-ink/70">No result to show.</p>
          <button className="btn-primary mt-4" onClick={() => goTo("welcome")}>
            Main menu
          </button>
        </div>
      </div>
    );
  }

  const earnedStars = result.stars;
  const confettiOn = earnedStars >= 1;

  const playAgain = () => {
    if (result.mode === "quiz") startQuiz();
    else if (result.mode === "memory") startMemory();
    else if (result.mode === "drag") startDrag();
    else goTo("learn");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12 relative">
      {burstReady && confettiOn && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-40">
          {pieces.map((p) => (
            <span
              key={p.id}
              className="confetti-piece"
              style={
                {
                  left: `${p.x}%`,
                  "--x": `${p.x}%`,
                  "--delay": `${p.delay}s`,
                  "--duration": `${p.duration}s`,
                  background: p.color,
                  transform: `rotate(${p.rotate}deg)`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="card max-w-lg w-full p-8 text-center relative z-50">
        <div
          className="text-saffron text-sm tracking-[0.3em] mb-3 reveal-fade-up"
          style={{ animationDuration: "600ms" } as React.CSSProperties}
        >
          {MODE_TITLE[result.mode].toUpperCase()}
        </div>

        <div
          className="reveal-pop mx-auto mb-4 w-24 h-24 rounded-full border-4 border-saffron bg-parchment flex items-center justify-center text-5xl shadow-[0_6px_0_rgba(58,31,14,0.18),0_12px_24px_rgba(58,31,14,0.25)]"
          style={
            {
              animationDuration: "900ms",
              animationDelay: "200ms",
            } as React.CSSProperties
          }
          aria-hidden
        >
          <span>{MODE_EMOJI[result.mode]}</span>
        </div>

        <h2
          className="font-display text-3xl text-crimson font-bold reveal-fade-up"
          style={
            {
              animationDuration: "800ms",
              animationDelay: "300ms",
            } as React.CSSProperties
          }
        >
          {result.mode === "learn" ? "All 26 mastered!" : `${result.score} of ${result.total}`}
        </h2>

        <p
          className="mt-2 text-ink/70 reveal-fade-up"
          style={
            {
              animationDuration: "600ms",
              animationDelay: "500ms",
            } as React.CSSProperties
          }
        >
          {result.detail ?? MODE_MESSAGE[result.mode](result.stars)}
        </p>

        {/* Star row */}
        <div
          className="mt-6 flex justify-center gap-4 reveal-fade-up"
          style={
            {
              animationDuration: "600ms",
              animationDelay: "700ms",
            } as React.CSSProperties
          }
          aria-label={`${earnedStars} of 3 stars`}
        >
          {[0, 1, 2].map((i) => {
            const lit = i < earnedStars;
            return (
              <span
                key={i}
                className={`reveal-pop text-5xl ${lit ? "text-saffron star-glow" : "text-ink/20"}`}
                style={
                  {
                    animationDuration: "700ms",
                    animationDelay: `${800 + i * 200}ms`,
                  } as React.CSSProperties
                }
                aria-hidden="true"
              >
                {lit ? "★" : "☆"}
              </span>
            );
          })}
        </div>

        <div
          className="mt-8 flex flex-col sm:flex-row gap-3 justify-center reveal-fade-up"
          style={
            {
              animationDuration: "600ms",
              animationDelay: "1300ms",
            } as React.CSSProperties
          }
        >
          <button className="btn-primary min-h-[44px]" onClick={playAgain}>
            Play again
          </button>
          <button className="btn-ghost min-h-[44px]" onClick={() => goTo("welcome")}>
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}

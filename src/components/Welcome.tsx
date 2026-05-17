import { useState } from "react";
import { MAX_STARS, totalStars, useGame } from "../store/gameStore";
import { armSpeech, speak } from "../lib/speech";
import { bumpPlayCount } from "../lib/playCount";
import RulesModal from "./RulesModal";

interface ModeButtonProps {
  icon: string;
  label: string;
  description: string;
  onClick: () => void;
  variant: "primary" | "secondary" | "ghost";
  stars: number;
}

function ModeButton({ icon, label, description, onClick, variant, stars }: ModeButtonProps) {
  const cls =
    variant === "primary"
      ? "btn-primary"
      : variant === "secondary"
      ? "btn-secondary"
      : "btn-ghost";
  return (
    <button
      onClick={onClick}
      className={`${cls} min-h-[72px] w-full flex-col gap-0.5 text-left items-start px-4 py-3`}
      aria-label={`${label} — ${description}`}
    >
      <span className="flex items-center gap-2 w-full">
        <span className="text-2xl leading-none" aria-hidden="true">
          {icon}
        </span>
        <span className="font-display text-xl">{label}</span>
        <span className="ml-auto text-sm font-bold tracking-wider">
          {Array.from({ length: 3 }).map((_, i) => (
            <span key={i} aria-hidden="true">
              {i < stars ? "★" : "☆"}
            </span>
          ))}
        </span>
      </span>
      <span
        className={`text-xs leading-5 ${
          variant === "primary" ? "text-parchment/85" : "text-ink/70"
        }`}
      >
        {description}
      </span>
    </button>
  );
}

export default function Welcome() {
  const goTo = useGame((s) => s.goTo);
  const startQuiz = useGame((s) => s.startQuiz);
  const startMemory = useGame((s) => s.startMemory);
  const startDrag = useGame((s) => s.startDrag);
  const stars = useGame((s) => s.stars);
  const mastered = useGame((s) => s.mastered);

  const [rulesOpen, setRulesOpen] = useState(false);

  const totals = totalStars(stars);

  const handleStart = (action: () => void, name: string) => {
    armSpeech();
    bumpPlayCount();
    speak(name, { force: true });
    action();
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="card max-w-2xl w-full p-8 sm:p-10">
        <div className="text-center">
          <div className="text-saffron text-sm tracking-[0.3em] mb-3">
            JAIN ABCD VALUES
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-crimson font-bold leading-tight">
            A to Z of Jainism
          </h1>
          <p className="mt-4 text-ink/70 max-w-md mx-auto">
            A playful alphabet for little hearts — meet a Jain value behind every
            letter, hear it spoken, and try a tiny act of{" "}
            <span className="text-moss font-semibold">kindness</span>,{" "}
            <span className="text-crimson font-semibold">truth</span>, and{" "}
            <span className="font-semibold">peace</span>.
          </p>

          <div className="grid grid-cols-3 gap-3 my-7 text-sm">
            <Stat n={`${mastered.length}/26`} label="Letters" />
            <Stat n="4" label="Mini-games" />
            <Stat n={`${totals}/${MAX_STARS}`} label="Stars" />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <ModeButton
            icon="📖"
            label="Learn Cards"
            description="Tap each letter, hear it spoken"
            onClick={() => handleStart(() => goTo("learn"), "Learn Cards")}
            variant="primary"
            stars={stars.learn}
          />
          <ModeButton
            icon="❓"
            label="Quiz"
            description="Ten questions, three stars"
            onClick={() => handleStart(startQuiz, "Quiz")}
            variant="secondary"
            stars={stars.quiz}
          />
          <ModeButton
            icon="🃏"
            label="Memory Match"
            description="Flip and match letter pairs"
            onClick={() => handleStart(startMemory, "Memory Match")}
            variant="ghost"
            stars={stars.memory}
          />
          <ModeButton
            icon="🎯"
            label="Drag Match"
            description="Drag letters onto words"
            onClick={() => handleStart(startDrag, "Drag Match")}
            variant="ghost"
            stars={stars.drag}
          />
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center items-center">
          <button
            className="btn-ghost min-h-[44px]"
            onClick={() => setRulesOpen(true)}
            aria-label="Open rules"
          >
            How to Play
          </button>
          <p className="text-xs text-ink/50 sm:ml-3">
            Sound on for the best experience • Save progress across visits
          </p>
        </div>
      </div>
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <div className="rounded-xl bg-ink/5 py-3">
      <div className="font-display text-2xl text-crimson">{n}</div>
      <div className="text-ink/70 text-xs uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

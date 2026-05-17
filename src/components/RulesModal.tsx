import { useEffect } from "react";

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const rules: { icon: string; text: React.ReactNode }[] = [
  {
    icon: "📖",
    text: (
      <>
        <strong>Learn Cards</strong> — Tap any letter A–Z to see a Jain value, hear it read aloud, and try a tiny activity.
      </>
    ),
  },
  {
    icon: "❓",
    text: (
      <>
        <strong>Quiz</strong> — A letter appears. Pick the matching Jain word from four choices. Ten questions, three stars.
      </>
    ),
  },
  {
    icon: "🃏",
    text: (
      <>
        <strong>Memory Match</strong> — Flip cards two at a time to match each letter with its symbol. Fewer moves = more stars.
      </>
    ),
  },
  {
    icon: "🎯",
    text: (
      <>
        <strong>Drag Match</strong> — Drag the letter tile onto the matching word. Five short rounds, gentle hints when you slip.
      </>
    ),
  },
  {
    icon: "🔊",
    text: "Every card and answer speaks aloud. Make sure your sound is on for the best experience.",
  },
  {
    icon: "⭐",
    text: "Earn up to 12 stars across the four games. Your stars and mastered letters are saved between visits.",
  },
];

export default function RulesModal({ open, onClose }: RulesModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="How to Play"
        className="card max-w-lg w-[92vw] max-h-[85vh] overflow-y-auto p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-3xl text-crimson">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex items-center justify-center w-11 h-11 -mr-2 -mt-2 rounded-full text-ink/70 hover:bg-ink/10 active:scale-95 transition text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <p className="mt-2 text-ink/70">
          Four playful games teach the A to Z of Jain values to young children.
        </p>

        <ul className="mt-5 space-y-3">
          {rules.map((rule, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="text-xl leading-7 shrink-0" aria-hidden="true">
                {rule.icon}
              </span>
              <span className="text-ink/85">{rule.text}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end">
          <button className="btn-primary min-h-[44px]" onClick={onClose}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

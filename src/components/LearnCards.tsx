import { useEffect, useRef } from "react";
import { ALPHABET } from "../data/alphabet";
import { useGame } from "../store/gameStore";
import { armSpeech, speak } from "../lib/speech";

export default function LearnCards() {
  const learnIndex = useGame((s) => s.learnIndex);
  const setLearnIndex = useGame((s) => s.setLearnIndex);
  const nextLearn = useGame((s) => s.nextLearn);
  const prevLearn = useGame((s) => s.prevLearn);
  const mastered = useGame((s) => s.mastered);
  const toggleMastered = useGame((s) => s.toggleMastered);
  const goTo = useGame((s) => s.goTo);

  const entry = ALPHABET[learnIndex];
  const isMastered = mastered.includes(entry.letter);

  // Skip the auto-speak on the very first paint to avoid an
  // un-gestured speech attempt; speak on every change after that.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    speak(`${entry.letter} for ${entry.word}.`);
  }, [entry.letter, entry.word]);

  const speakAll = () => {
    armSpeech();
    speak(
      `${entry.letter} for ${entry.word}. ${entry.meaning} Activity: ${entry.activity}`,
      { force: true }
    );
  };

  const handleMastered = () => {
    armSpeech();
    speak(isMastered ? "Unmarked." : "Marked as learned!", { force: true });
    toggleMastered(entry.letter);
  };

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <button
            className="btn-ghost min-h-[44px]"
            onClick={() => goTo("welcome")}
            aria-label="Back to main menu"
          >
            ← Menu
          </button>
          <div className="text-saffron text-xs sm:text-sm tracking-[0.3em]">
            LEARN CARDS
          </div>
          <div className="text-ink/60 text-xs sm:text-sm font-semibold">
            {mastered.length}/26 ⭐
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-[180px_1fr] lg:grid-cols-[220px_1fr]">
          {/* Letter picker */}
          <div className="card p-3 sm:p-4 h-fit">
            <div className="grid grid-cols-6 sm:grid-cols-4 lg:grid-cols-5 gap-1.5">
              {ALPHABET.map((e, i) => {
                const isActive = i === learnIndex;
                const wasMastered = mastered.includes(e.letter);
                return (
                  <button
                    key={e.letter}
                    onClick={() => setLearnIndex(i)}
                    aria-label={`Letter ${e.letter} — ${e.word}`}
                    className={`aspect-square rounded-xl text-base sm:text-lg font-display font-bold transition active:scale-95 ${
                      isActive
                        ? "bg-crimson text-parchment shadow"
                        : wasMastered
                        ? "bg-moss/15 text-moss ring-2 ring-moss/60"
                        : "bg-ink/5 text-ink hover:bg-ink/10"
                    }`}
                  >
                    {e.letter}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active card */}
          <div
            key={entry.letter}
            className={`card relative overflow-hidden p-5 sm:p-8 bg-gradient-to-br ${entry.color} reveal-pop`}
            style={{ animationDuration: "450ms" } as React.CSSProperties}
          >
            <div className="flex items-start gap-4 sm:gap-6">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-parchment/80 border-2 border-ink/15 flex items-center justify-center shrink-0 shadow-md">
                <span className="font-display text-6xl sm:text-7xl font-bold text-crimson">
                  {entry.letter}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-3xl sm:text-4xl text-ink font-bold leading-tight">
                  {entry.word}
                </h2>
                <p className="italic text-ink/70 mt-1">{entry.pronunciation}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="chip bg-moss text-parchment">
                    {entry.value}
                  </span>
                  <span className="text-3xl" aria-hidden="true">
                    {entry.icon}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-parchment/80 p-4 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-saffron">
                  Meaning
                </div>
                <p className="mt-1 text-ink text-base sm:text-lg leading-7">
                  {entry.meaning}
                </p>
              </div>
              <div className="rounded-xl bg-parchment/80 p-4 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-saffron">
                  Tiny activity
                </div>
                <p className="mt-1 text-ink text-base sm:text-lg leading-7">
                  {entry.activity}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                onClick={speakAll}
                className="btn-secondary min-h-[44px]"
                aria-label="Read this letter aloud"
              >
                🔊 Read aloud
              </button>
              <button
                onClick={handleMastered}
                className={`min-h-[44px] btn ${
                  isMastered
                    ? "bg-moss text-parchment shadow-md hover:bg-moss/90"
                    : "btn-ghost"
                }`}
                aria-pressed={isMastered}
              >
                {isMastered ? "★ Learned" : "☆ Mark as learned"}
              </button>
              <div className="ml-auto flex gap-2">
                <button
                  onClick={prevLearn}
                  className="btn-ghost min-h-[44px]"
                  aria-label="Previous letter"
                >
                  ←
                </button>
                <button
                  onClick={nextLearn}
                  className="btn-primary min-h-[44px]"
                  aria-label="Next letter"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

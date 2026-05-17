import { useEffect } from "react";
import { useGame } from "../store/gameStore";
import { armSpeech, speak } from "../lib/speech";

export default function MemoryMatch() {
  const goTo = useGame((s) => s.goTo);
  const cards = useGame((s) => s.memoryCards);
  const moves = useGame((s) => s.memoryMoves);
  const matches = useGame((s) => s.memoryMatches);
  const flipMemory = useGame((s) => s.flipMemory);
  const startMemory = useGame((s) => s.startMemory);

  // Defensive: if the user lands here without a deck, build one.
  useEffect(() => {
    if (cards.length === 0) startMemory();
  }, [cards.length, startMemory]);

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <button
            className="btn-ghost min-h-[44px]"
            onClick={() => {
              armSpeech();
              goTo("welcome");
            }}
            aria-label="Back to main menu"
          >
            ← Menu
          </button>
          <div className="text-saffron text-xs sm:text-sm tracking-[0.3em]">
            MEMORY MATCH
          </div>
          <div className="text-ink/70 text-sm font-semibold">
            Moves {moves} · {matches}/8
          </div>
        </div>

        <div className="card p-3 sm:p-5">
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {cards.map((c) => {
              const showFront = c.flipped || c.matched;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    armSpeech();
                    flipMemory(c.id);
                  }}
                  disabled={c.matched}
                  aria-label={
                    c.matched
                      ? `Matched ${c.pairKey}`
                      : c.flipped
                      ? `Showing ${c.display}`
                      : "Hidden card"
                  }
                  className={`flip-card aspect-square ${showFront ? "is-flipped" : ""}`}
                >
                  <div className="flip-inner w-full h-full">
                    {/* BACK — saffron with Jain motif */}
                    <div className="flip-face back bg-gradient-to-br from-saffron to-crimson text-parchment shadow-md border-2 border-ink/15">
                      <span className="text-3xl sm:text-4xl" aria-hidden="true">
                        🕉️
                      </span>
                    </div>
                    {/* FRONT — letter or icon */}
                    <div
                      className={`flip-face front bg-gradient-to-br ${c.color} text-ink shadow-md border-2 ${
                        c.matched ? "border-moss ring-2 ring-moss/70" : "border-ink/15"
                      } ${c.matched ? "opacity-80" : ""}`}
                    >
                      {c.face === "letter" ? (
                        <span className="font-display font-bold text-4xl sm:text-5xl">
                          {c.display}
                        </span>
                      ) : (
                        <span className="text-4xl sm:text-5xl" aria-hidden="true">
                          {c.display}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-center text-ink/60 text-sm">
          Flip two cards at a time. Match each letter with its symbol. Fewer moves = more stars.
        </p>

        <div className="mt-4 flex justify-center">
          <button
            className="btn-ghost min-h-[44px]"
            onClick={() => {
              armSpeech();
              speak("Shuffling new cards.", { force: true });
              startMemory();
            }}
          >
            🔀 Shuffle new game
          </button>
        </div>
      </div>
    </div>
  );
}

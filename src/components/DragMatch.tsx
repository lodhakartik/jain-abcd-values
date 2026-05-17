import { useEffect, useRef, useState } from "react";
import { useGame } from "../store/gameStore";
import { armSpeech, speak } from "../lib/speech";
import LetterTile from "./LetterTile";
import type { AlphabetEntry } from "../types/game";

interface PointerDragState {
  letter: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
}

export default function DragMatch() {
  const goTo = useGame((s) => s.goTo);
  const challenge = useGame((s) => s.dragChallenge);
  const round = useGame((s) => s.dragRound);
  const dropDrag = useGame((s) => s.dropDrag);
  const startDrag = useGame((s) => s.startDrag);

  const [dragOverLetter, setDragOverLetter] = useState<string | null>(null);
  const [shakingSlot, setShakingSlot] = useState<string | null>(null);
  const [pointerDrag, setPointerDrag] = useState<PointerDragState | null>(null);
  const slotRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const tileRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Defensive: if the user navigates here without a fresh challenge, start one.
  useEffect(() => {
    if (!challenge) startDrag();
  }, [challenge, startDrag]);

  // Speak the round intro when a new challenge arrives.
  useEffect(() => {
    if (!challenge) return;
    speak(`Round ${round}. Drag each letter to its word.`);
  }, [round, challenge]);

  const handleHtmlDragStart = (e: React.DragEvent, letter: string) => {
    armSpeech();
    e.dataTransfer.setData("text/plain", letter);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleHtmlDrop = (e: React.DragEvent, slotLetter: string) => {
    e.preventDefault();
    setDragOverLetter(null);
    const letter = e.dataTransfer.getData("text/plain");
    if (!letter) return;
    const ok = dropDrag(slotLetter, letter);
    if (!ok) {
      setShakingSlot(slotLetter);
      setTimeout(() => setShakingSlot(null), 450);
    }
  };

  // ---- Touch / pointer fallback for iPad-style touch where HTML5 DnD is flaky.

  const onPointerDown = (e: React.PointerEvent, letter: string) => {
    if (e.pointerType === "mouse") return; // HTML5 DnD handles mouse
    armSpeech();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setPointerDrag({
      letter,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: true,
    });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointerDrag?.active) return;
    setPointerDrag({ ...pointerDrag, x: e.clientX, y: e.clientY });
    // Hover detection
    const hit = findSlotUnder(e.clientX, e.clientY, slotRefs.current);
    setDragOverLetter(hit);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointerDrag?.active) return;
    const hit = findSlotUnder(e.clientX, e.clientY, slotRefs.current);
    const letter = pointerDrag.letter;
    setPointerDrag(null);
    setDragOverLetter(null);
    if (hit) {
      const ok = dropDrag(hit, letter);
      if (!ok) {
        setShakingSlot(hit);
        setTimeout(() => setShakingSlot(null), 450);
      }
    }
  };

  if (!challenge) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="card p-8 text-center">
          <p className="text-ink/70">Loading round…</p>
        </div>
      </div>
    );
  }

  const placedLetters = new Set(
    Object.values(challenge.placed).filter(Boolean) as string[]
  );

  return (
    <div
      className="min-h-screen px-4 py-6 sm:px-6 sm:py-10"
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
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
            DRAG MATCH
          </div>
          <div className="text-ink/70 text-sm font-semibold">
            Round {round}/5
          </div>
        </div>

        {/* Word slots */}
        <div className="card p-4 sm:p-6">
          <div className="text-xs font-bold uppercase tracking-wider text-saffron mb-3 text-center">
            Drop letters here
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {challenge.slots.map((slot) => (
              <SlotCard
                key={slot.letter}
                slot={slot}
                placedLetter={challenge.placed[slot.letter]}
                isOver={dragOverLetter === slot.letter}
                isShaking={shakingSlot === slot.letter}
                onRegister={(el) => {
                  if (el) slotRefs.current.set(slot.letter, el);
                  else slotRefs.current.delete(slot.letter);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverLetter(slot.letter);
                }}
                onDragLeave={() => setDragOverLetter(null)}
                onDrop={(e) => handleHtmlDrop(e, slot.letter)}
              />
            ))}
          </div>
        </div>

        {/* Letter tiles */}
        <div className="card p-4 sm:p-6 mt-5">
          <div className="text-xs font-bold uppercase tracking-wider text-saffron mb-3 text-center">
            Drag these letters
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {challenge.tiles.map((tile) => {
              const placed = placedLetters.has(tile.letter);
              return (
                <div
                  key={tile.letter}
                  ref={(el) => {
                    if (el) tileRefs.current.set(tile.letter, el);
                    else tileRefs.current.delete(tile.letter);
                  }}
                  draggable={!placed}
                  onDragStart={(e) => handleHtmlDragStart(e, tile.letter)}
                  onPointerDown={(e) => !placed && onPointerDown(e, tile.letter)}
                  className={`select-none touch-none ${
                    placed ? "opacity-30 cursor-default" : "cursor-grab active:cursor-grabbing active:scale-95"
                  } transition`}
                  style={{ touchAction: "none" }}
                  aria-label={`Letter ${tile.letter}`}
                  role="button"
                >
                  <LetterTile entry={tile} size="md" />
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-center text-ink/60 text-sm">
          Tap and drag a letter onto its matching word.
        </p>
      </div>

      {/* Floating tile for pointer-drag preview */}
      {pointerDrag && (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: pointerDrag.x - 40,
            top: pointerDrag.y - 40,
          }}
        >
          {(() => {
            const entry = challenge.tiles.find(
              (t) => t.letter === pointerDrag.letter
            );
            return entry ? <LetterTile entry={entry} size="md" /> : null;
          })()}
        </div>
      )}
    </div>
  );
}

function SlotCard({
  slot,
  placedLetter,
  isOver,
  isShaking,
  onRegister,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  slot: AlphabetEntry;
  placedLetter: string | null;
  isOver: boolean;
  isShaking: boolean;
  onRegister: (el: HTMLDivElement | null) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
}) {
  const filled = placedLetter !== null;
  return (
    <div
      ref={onRegister}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative rounded-2xl border-2 ${
        filled
          ? "border-moss bg-moss/10"
          : isOver
          ? "border-saffron border-solid drag-glow"
          : "border-dashed border-ink/30 bg-parchment/40"
      } ${isShaking ? "wrong-shake" : ""} p-3 sm:p-4 min-h-[120px] flex flex-col items-center justify-center text-center transition`}
    >
      <span className="text-3xl mb-1" aria-hidden="true">
        {slot.icon}
      </span>
      <span className="font-display font-bold text-ink text-lg leading-tight">
        {slot.word}
      </span>
      {filled && (
        <span className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-moss text-parchment font-display font-bold text-xl flex items-center justify-center shadow-md border-2 border-parchment">
          {placedLetter}
        </span>
      )}
    </div>
  );
}

function findSlotUnder(
  x: number,
  y: number,
  slots: Map<string, HTMLDivElement>
): string | null {
  for (const [letter, el] of slots.entries()) {
    const r = el.getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return letter;
  }
  return null;
}

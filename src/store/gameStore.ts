import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  AlphabetEntry,
  DragChallenge,
  LastResult,
  MemoryCard,
  Mode,
  ProgressState,
  QuizQuestion,
  Screen,
} from "../types/game";
import { ALPHABET } from "../data/alphabet";
import { pickN, shuffle } from "../lib/shuffle";
import { speak, vibrate } from "../lib/speech";

const QUIZ_LENGTH = 10;
const MEMORY_PAIRS = 8;
const DRAG_ROUNDS = 5;
const DRAG_TILES_PER_ROUND = 4;

interface GameState extends ProgressState {
  screen: Screen;

  // Learn
  learnIndex: number;

  // Quiz
  quizQuestions: QuizQuestion[];
  quizIndex: number;
  quizScore: number;
  quizAnswered: number | null;
  quizLocked: boolean;

  // Memory
  memoryCards: MemoryCard[];
  memoryFirstId: string | null;
  memoryBusy: boolean;
  memoryMoves: number;
  memoryMatches: number;

  // Drag
  dragRound: number;
  dragChallenge: DragChallenge | null;
  dragWrongTotal: number;

  // Result
  lastResult: LastResult | null;

  // Actions
  goTo: (s: Screen) => void;
  setLearnIndex: (i: number) => void;
  nextLearn: () => void;
  prevLearn: () => void;
  toggleMastered: (letter: string) => void;

  startQuiz: () => void;
  answerQuiz: (index: number) => void;
  nextQuiz: () => void;

  startMemory: () => void;
  flipMemory: (id: string) => void;

  startDrag: () => void;
  dropDrag: (slotLetter: string, placedLetter: string) => boolean;
  nextDragRound: () => void;

  finishMode: (mode: Mode, score: number, total: number, detail?: string) => void;
  resetAll: () => void;
}

function buildQuiz(): QuizQuestion[] {
  return pickN(ALPHABET, QUIZ_LENGTH).map((entry) => {
    const distractors = pickN(
      ALPHABET.filter((e) => e.word !== entry.word),
      3
    ).map((e) => e.word);
    return {
      letter: entry.letter,
      correctWord: entry.word,
      options: shuffle([entry.word, ...distractors]),
    };
  });
}

function buildMemoryDeck(): MemoryCard[] {
  const picks = pickN(ALPHABET, MEMORY_PAIRS);
  const cards: MemoryCard[] = picks.flatMap((e) => [
    {
      id: `${e.letter}-L`,
      pairKey: e.letter,
      face: "letter",
      display: e.letter,
      color: e.color,
      flipped: false,
      matched: false,
    },
    {
      id: `${e.letter}-I`,
      pairKey: e.letter,
      face: "icon",
      display: e.icon,
      color: e.color,
      flipped: false,
      matched: false,
    },
  ]);
  return shuffle(cards);
}

function buildDragChallenge(used: Set<string>): DragChallenge {
  // Prefer letters not used yet this session for variety; fall back to any.
  const fresh = ALPHABET.filter((e) => !used.has(e.letter));
  const pool = fresh.length >= DRAG_TILES_PER_ROUND ? fresh : ALPHABET;
  const round = pickN(pool, DRAG_TILES_PER_ROUND);
  round.forEach((e) => used.add(e.letter));
  return {
    tiles: shuffle(round),
    slots: shuffle(round),
    placed: Object.fromEntries(round.map((e) => [e.letter, null])),
  };
}

function quizStars(score: number): number {
  if (score >= 9) return 3;
  if (score >= 6) return 2;
  if (score >= 3) return 1;
  return 0;
}

function memoryStars(moves: number): number {
  if (moves <= 14) return 3;
  if (moves <= 18) return 2;
  return 1;
}

function dragStars(wrong: number): number {
  if (wrong === 0) return 3;
  if (wrong <= 3) return 2;
  return 1;
}

// Track drag letters seen this session — lives outside the store so it
// doesn't trigger React subscribers when mutated.
const dragSessionUsed = new Set<string>();

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      // Persisted progress
      mastered: [],
      stars: { learn: 0, quiz: 0, memory: 0, drag: 0 },
      bestQuizScore: 0,
      bestMemoryMoves: null,
      bestDragStreak: 0,
      totalPlays: 0,

      // Screen
      screen: "welcome",

      // Learn
      learnIndex: 0,

      // Quiz
      quizQuestions: [],
      quizIndex: 0,
      quizScore: 0,
      quizAnswered: null,
      quizLocked: false,

      // Memory
      memoryCards: [],
      memoryFirstId: null,
      memoryBusy: false,
      memoryMoves: 0,
      memoryMatches: 0,

      // Drag
      dragRound: 0,
      dragChallenge: null,
      dragWrongTotal: 0,

      // Result
      lastResult: null,

      goTo: (screen) => set({ screen }),

      setLearnIndex: (i) => set({ learnIndex: Math.max(0, Math.min(ALPHABET.length - 1, i)) }),
      nextLearn: () => set({ learnIndex: (get().learnIndex + 1) % ALPHABET.length }),
      prevLearn: () =>
        set({ learnIndex: (get().learnIndex - 1 + ALPHABET.length) % ALPHABET.length }),

      toggleMastered: (letter) => {
        const set1 = new Set(get().mastered);
        if (set1.has(letter)) set1.delete(letter);
        else set1.add(letter);
        const mastered = Array.from(set1);
        set({ mastered });
        if (mastered.length === ALPHABET.length) {
          // All-26 celebration
          const stars = { ...get().stars, learn: 3 };
          set({
            stars,
            lastResult: {
              mode: "learn",
              score: 26,
              total: 26,
              stars: 3,
              detail: "All 26 Jain values mastered!",
            },
            screen: "result",
          });
        }
      },

      startQuiz: () =>
        set({
          quizQuestions: buildQuiz(),
          quizIndex: 0,
          quizScore: 0,
          quizAnswered: null,
          quizLocked: false,
          screen: "quiz",
          totalPlays: get().totalPlays + 1,
        }),

      answerQuiz: (index) => {
        const state = get();
        if (state.quizLocked || state.quizAnswered !== null) return;
        const q = state.quizQuestions[state.quizIndex];
        if (!q) return;
        const chosen = q.options[index];
        const correct = chosen === q.correctWord;
        set({
          quizAnswered: index,
          quizLocked: true,
          quizScore: state.quizScore + (correct ? 1 : 0),
        });
        const entry = ALPHABET.find((e) => e.word === q.correctWord);
        if (correct) {
          speak(`Yes! ${q.letter} for ${q.correctWord}.`);
          vibrate(30);
        } else {
          speak(`Try again. ${q.letter} is for ${q.correctWord}. ${entry?.meaning ?? ""}`);
          vibrate([10, 40, 10]);
        }
      },

      nextQuiz: () => {
        const state = get();
        const nextIndex = state.quizIndex + 1;
        if (nextIndex >= state.quizQuestions.length) {
          // Finish
          const stars = quizStars(state.quizScore);
          const newStars = {
            ...state.stars,
            quiz: Math.max(state.stars.quiz, stars),
          };
          set({
            stars: newStars,
            bestQuizScore: Math.max(state.bestQuizScore, state.quizScore),
            lastResult: {
              mode: "quiz",
              score: state.quizScore,
              total: state.quizQuestions.length,
              stars,
            },
            screen: "result",
            quizLocked: false,
            quizAnswered: null,
          });
          return;
        }
        set({ quizIndex: nextIndex, quizAnswered: null, quizLocked: false });
      },

      startMemory: () =>
        set({
          memoryCards: buildMemoryDeck(),
          memoryFirstId: null,
          memoryBusy: false,
          memoryMoves: 0,
          memoryMatches: 0,
          screen: "memory",
          totalPlays: get().totalPlays + 1,
        }),

      flipMemory: (id) => {
        const state = get();
        if (state.memoryBusy) return;
        const card = state.memoryCards.find((c) => c.id === id);
        if (!card || card.flipped || card.matched) return;

        const cards = state.memoryCards.map((c) =>
          c.id === id ? { ...c, flipped: true } : c
        );

        if (state.memoryFirstId === null) {
          // First flip of a pair
          set({ memoryCards: cards, memoryFirstId: id });
          return;
        }

        // Second flip — resolve
        const first = cards.find((c) => c.id === state.memoryFirstId);
        const second = cards.find((c) => c.id === id);
        if (!first || !second) return;
        const moves = state.memoryMoves + 1;
        const matched = first.pairKey === second.pairKey;
        set({ memoryCards: cards, memoryMoves: moves, memoryBusy: true });

        if (matched) {
          const entry = ALPHABET.find((e) => e.letter === first.pairKey);
          speak(`${first.pairKey} for ${entry?.word ?? ""}!`);
          vibrate(30);
          setTimeout(() => {
            const after = get().memoryCards.map((c) =>
              c.pairKey === first.pairKey ? { ...c, matched: true } : c
            );
            const matches = get().memoryMatches + 1;
            set({
              memoryCards: after,
              memoryFirstId: null,
              memoryBusy: false,
              memoryMatches: matches,
            });
            if (matches === MEMORY_PAIRS) {
              const finalMoves = get().memoryMoves;
              const stars = memoryStars(finalMoves);
              const prevBest = get().bestMemoryMoves;
              set({
                stars: {
                  ...get().stars,
                  memory: Math.max(get().stars.memory, stars),
                },
                bestMemoryMoves:
                  prevBest === null ? finalMoves : Math.min(prevBest, finalMoves),
                lastResult: {
                  mode: "memory",
                  score: MEMORY_PAIRS,
                  total: MEMORY_PAIRS,
                  stars,
                  detail: `Finished in ${finalMoves} moves`,
                },
                screen: "result",
              });
            }
          }, 600);
        } else {
          speak("Try again.");
          setTimeout(() => {
            const after = get().memoryCards.map((c) =>
              c.id === id || c.id === state.memoryFirstId
                ? { ...c, flipped: false }
                : c
            );
            set({
              memoryCards: after,
              memoryFirstId: null,
              memoryBusy: false,
            });
          }, 950);
        }
      },

      startDrag: () => {
        dragSessionUsed.clear();
        set({
          dragRound: 1,
          dragChallenge: buildDragChallenge(dragSessionUsed),
          dragWrongTotal: 0,
          screen: "drag",
          totalPlays: get().totalPlays + 1,
        });
      },

      dropDrag: (slotLetter, placedLetter) => {
        const state = get();
        if (!state.dragChallenge) return false;
        const isCorrect = slotLetter === placedLetter;
        if (!isCorrect) {
          set({ dragWrongTotal: state.dragWrongTotal + 1 });
          const entry = ALPHABET.find((e) => e.letter === slotLetter);
          speak(`Try again. ${slotLetter} is for ${entry?.word ?? ""}.`);
          vibrate([10, 40, 10]);
          return false;
        }
        const placed: Record<string, string | null> = {
          ...state.dragChallenge.placed,
          [slotLetter]: placedLetter,
        };
        const entry = ALPHABET.find((e) => e.letter === placedLetter);
        speak(`${placedLetter} for ${entry?.word ?? ""}!`);
        vibrate(30);
        set({ dragChallenge: { ...state.dragChallenge, placed } });

        // Check round completion
        const done = Object.values(placed).every((v) => v !== null);
        if (done) {
          setTimeout(() => get().nextDragRound(), 800);
        }
        return true;
      },

      nextDragRound: () => {
        const state = get();
        const nextRound = state.dragRound + 1;
        if (nextRound > DRAG_ROUNDS) {
          const stars = dragStars(state.dragWrongTotal);
          set({
            stars: {
              ...state.stars,
              drag: Math.max(state.stars.drag, stars),
            },
            bestDragStreak: Math.max(state.bestDragStreak, DRAG_ROUNDS),
            lastResult: {
              mode: "drag",
              score: DRAG_ROUNDS,
              total: DRAG_ROUNDS,
              stars,
              detail:
                state.dragWrongTotal === 0
                  ? "Perfect — no wrong drops!"
                  : `${state.dragWrongTotal} wrong drop${state.dragWrongTotal === 1 ? "" : "s"}`,
            },
            screen: "result",
            dragChallenge: null,
          });
          return;
        }
        set({
          dragRound: nextRound,
          dragChallenge: buildDragChallenge(dragSessionUsed),
        });
      },

      finishMode: (mode, score, total, detail) => {
        const stars = (() => {
          if (mode === "quiz") return quizStars(score);
          if (mode === "memory") return memoryStars(score);
          if (mode === "drag") return dragStars(score);
          return 3;
        })();
        set({
          stars: {
            ...get().stars,
            [mode]: Math.max(get().stars[mode], stars),
          },
          lastResult: { mode, score, total, stars, detail },
          screen: "result",
        });
      },

      resetAll: () => {
        dragSessionUsed.clear();
        set({
          mastered: [],
          stars: { learn: 0, quiz: 0, memory: 0, drag: 0 },
          bestQuizScore: 0,
          bestMemoryMoves: null,
          bestDragStreak: 0,
          totalPlays: 0,
          screen: "welcome",
          learnIndex: 0,
          quizQuestions: [],
          quizIndex: 0,
          quizScore: 0,
          quizAnswered: null,
          quizLocked: false,
          memoryCards: [],
          memoryFirstId: null,
          memoryBusy: false,
          memoryMoves: 0,
          memoryMatches: 0,
          dragRound: 0,
          dragChallenge: null,
          dragWrongTotal: 0,
          lastResult: null,
        });
      },
    }),
    {
      name: "jain-abcd/game-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        mastered: s.mastered,
        stars: s.stars,
        bestQuizScore: s.bestQuizScore,
        bestMemoryMoves: s.bestMemoryMoves,
        bestDragStreak: s.bestDragStreak,
        totalPlays: s.totalPlays,
        learnIndex: s.learnIndex,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Always land on Welcome after reload — transient session state
        // is reset so the user gets a clean slate.
        state.screen = "welcome";
        state.quizQuestions = [];
        state.quizIndex = 0;
        state.quizScore = 0;
        state.quizAnswered = null;
        state.quizLocked = false;
        state.memoryCards = [];
        state.memoryFirstId = null;
        state.memoryBusy = false;
        state.memoryMoves = 0;
        state.memoryMatches = 0;
        state.dragRound = 0;
        state.dragChallenge = null;
        state.dragWrongTotal = 0;
        state.lastResult = null;
      },
    }
  )
);

export function totalStars(stars: Record<Mode, number>): number {
  return stars.learn + stars.quiz + stars.memory + stars.drag;
}

export const MAX_STARS = 12;

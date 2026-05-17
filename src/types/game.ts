export interface AlphabetEntry {
  letter: string;
  word: string;
  pronunciation: string;
  meaning: string;
  value: string;
  activity: string;
  icon: string;
  color: string;
}

export type Screen = "welcome" | "learn" | "quiz" | "memory" | "drag" | "result";
export type Mode = Exclude<Screen, "welcome" | "result">;

export interface QuizQuestion {
  letter: string;
  correctWord: string;
  options: string[];
}

export interface MemoryCard {
  id: string;
  pairKey: string;
  face: "letter" | "icon";
  display: string;
  color: string;
  flipped: boolean;
  matched: boolean;
}

export interface DragChallenge {
  tiles: AlphabetEntry[];
  slots: AlphabetEntry[];
  placed: Record<string, string | null>;
}

export interface LastResult {
  mode: Mode;
  score: number;
  total: number;
  stars: number;
  detail?: string;
}

export interface ProgressState {
  mastered: string[];
  stars: Record<Mode, number>;
  bestQuizScore: number;
  bestMemoryMoves: number | null;
  bestDragStreak: number;
  totalPlays: number;
}

import type { AlphabetEntry } from "../types/game";

interface LetterTileProps {
  entry: AlphabetEntry;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  className?: string;
}

const SIZE_CLASS = {
  sm: "w-14 h-14 text-2xl",
  md: "w-20 h-20 text-4xl",
  lg: "w-24 h-24 text-5xl",
};

export default function LetterTile({
  entry,
  size = "md",
  showIcon = false,
  className = "",
}: LetterTileProps) {
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl bg-gradient-to-br ${entry.color} border-2 border-ink/15 shadow-md font-display font-bold text-ink ${SIZE_CLASS[size]} ${className}`}
      aria-hidden="true"
    >
      {entry.letter}
      {showIcon && (
        <span className="absolute -bottom-1 -right-1 text-lg bg-parchment rounded-full w-7 h-7 flex items-center justify-center border border-ink/20 shadow">
          {entry.icon}
        </span>
      )}
    </div>
  );
}

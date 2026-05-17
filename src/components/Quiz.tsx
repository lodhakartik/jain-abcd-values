import { useEffect } from "react";
import { useGame } from "../store/gameStore";
import { ALPHABET } from "../data/alphabet";
import { armSpeech, speak } from "../lib/speech";

export default function Quiz() {
  const goTo = useGame((s) => s.goTo);
  const quizQuestions = useGame((s) => s.quizQuestions);
  const quizIndex = useGame((s) => s.quizIndex);
  const quizScore = useGame((s) => s.quizScore);
  const quizAnswered = useGame((s) => s.quizAnswered);
  const answerQuiz = useGame((s) => s.answerQuiz);
  const nextQuiz = useGame((s) => s.nextQuiz);

  const q = quizQuestions[quizIndex];

  // Auto-advance after an answer is shown.
  useEffect(() => {
    if (quizAnswered === null) return;
    const t = setTimeout(() => nextQuiz(), 1500);
    return () => clearTimeout(t);
  }, [quizAnswered, quizIndex, nextQuiz]);

  // Speak the letter prompt on each new question.
  useEffect(() => {
    if (!q) return;
    speak(`Which word starts with ${q.letter}?`);
  }, [q?.letter]);

  if (!q) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="card p-8 text-center">
          <p className="text-ink/70">No quiz loaded.</p>
          <button className="btn-primary mt-4" onClick={() => goTo("welcome")}>
            Back to menu
          </button>
        </div>
      </div>
    );
  }

  const correctWord = q.correctWord;
  const entry = ALPHABET.find((e) => e.word === correctWord);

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
            QUIZ
          </div>
          <div className="text-ink/70 text-sm font-semibold">
            Q {quizIndex + 1}/{quizQuestions.length} · ⭐ {quizScore}
          </div>
        </div>

        <div
          key={quizIndex}
          className={`card p-6 sm:p-10 text-center bg-gradient-to-br ${entry?.color ?? "from-amber-50 to-orange-50"} reveal-pop`}
          style={{ animationDuration: "450ms" } as React.CSSProperties}
        >
          <div className="text-ink/60 text-sm uppercase tracking-wider">
            Which word starts with…
          </div>
          <div className="font-display font-bold text-crimson text-[7rem] sm:text-[10rem] leading-none mt-2">
            {q.letter}
          </div>
          <div className="mt-2 text-ink/70">Tap the right word below</div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {q.options.map((opt, i) => {
            const isPicked = quizAnswered === i;
            const isCorrect = opt === correctWord;
            let cls = "btn-ghost";
            let shake = "";
            if (quizAnswered !== null) {
              if (isCorrect) {
                cls = "btn bg-moss text-parchment shadow-md";
              } else if (isPicked) {
                cls = "btn bg-ink/10 text-ink";
                shake = "wrong-shake";
              } else {
                cls = "btn-ghost opacity-60";
              }
            }
            return (
              <button
                key={opt}
                disabled={quizAnswered !== null}
                onClick={() => {
                  armSpeech();
                  answerQuiz(i);
                }}
                className={`${cls} ${shake} min-h-[64px] text-lg font-display`}
                aria-label={`Answer: ${opt}`}
              >
                {opt}
                {quizAnswered !== null && isCorrect && (
                  <span className="ml-2" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {quizAnswered !== null && (
          <div
            className="mt-5 text-center text-ink/70 reveal-fade-up"
            style={{ animationDuration: "350ms" } as React.CSSProperties}
          >
            {q.options[quizAnswered] === correctWord ? (
              <p className="text-moss font-semibold">
                Yes! {q.letter} is for {correctWord}.
              </p>
            ) : (
              <p>
                Almost! <span className="font-semibold">{q.letter}</span> is for{" "}
                <span className="text-crimson font-semibold">{correctWord}</span>.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

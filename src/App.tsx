import { useGame } from "./store/gameStore";
import Welcome from "./components/Welcome";
import LearnCards from "./components/LearnCards";
import Quiz from "./components/Quiz";
import MemoryMatch from "./components/MemoryMatch";
import DragMatch from "./components/DragMatch";
import Result from "./components/Result";

export default function App() {
  const screen = useGame((s) => s.screen);
  return (
    <div className="min-h-screen w-full font-sans">
      {screen === "welcome" && <Welcome />}
      {screen === "learn" && <LearnCards />}
      {screen === "quiz" && <Quiz />}
      {screen === "memory" && <MemoryMatch />}
      {screen === "drag" && <DragMatch />}
      {screen === "result" && <Result />}
    </div>
  );
}

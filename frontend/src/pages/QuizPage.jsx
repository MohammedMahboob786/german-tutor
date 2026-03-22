import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { quizAPI } from "../api/endpoints";
import toast from "react-hot-toast";

// const TOPICS = [
//   { topic: "Greetings",     emoji: "���", level: "A1" },
//   { topic: "Numbers",       emoji: "���", level: "A1" },
//   { topic: "Colors",        emoji: "���", level: "A1" },
//   { topic: "Family",        emoji: "���‍���‍���", level: "A1" },
//   { topic: "Food & Drinks", emoji: "���", level: "A2" },
//   { topic: "Travel",        emoji: "✈️", level: "A2" },
//   { topic: "Work",          emoji: "���", level: "B1" },
//   { topic: "Shopping",      emoji: "���️", level: "A2" },
//   { topic: "Weather",       emoji: "☀️", level: "A1" },
//   { topic: "Hobbies",       emoji: "���", level: "A2" },
// ];
const TOPICS = [
  { topic: "Greetings",     icon: "👋", color: "bg-emerald-100 text-emerald-700", level: "A1" },
  { topic: "Numbers",       icon: "🔢", color: "bg-blue-100 text-blue-700",       level: "A1" },
  { topic: "Colors",        icon: "🎨", color: "bg-pink-100 text-pink-700",       level: "A1" },
  { topic: "Family",        icon: "👨‍👩‍👧‍👦", color: "bg-purple-100 text-purple-700",   level: "A1" },
  { topic: "Food & Drinks", icon: "🍽️", color: "bg-orange-100 text-orange-700",   level: "A2" },
  { topic: "Travel",        icon: "✈️", color: "bg-sky-100 text-sky-700",         level: "A2" },
  { topic: "Work",          icon: "💼", color: "bg-gray-100 text-gray-700",       level: "B1" },
  { topic: "Shopping",      icon: "🛒", color: "bg-rose-100 text-rose-700",       level: "A2" },
  { topic: "Weather",       icon: "⛅", color: "bg-yellow-100 text-yellow-700",   level: "A1" },
  { topic: "Hobbies",       icon: "⚽", color: "bg-teal-100 text-teal-700",       level: "A2" },
];

const TIME_LIMIT = 30;

function ResultsScreen({ answers, questions, onRetry, onNewTopic }) {
  const correct = answers.filter(a => a.is_correct).length;
  const total   = answers.length;
  const pct     = total > 0 ? Math.round((correct / total) * 100) : 0;
  const perfect = pct === 100;
  const great   = pct >= 80;
  const ok      = pct >= 50;

  return (
    <div className="space-y-6">
      {/* Score hero */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 text-center">
        <div className="text-6xl mb-3">
          {perfect ? "🏆" : great ? "🌟" : ok ? "👍" : "💪"}
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          {perfect ? "Perfect score!" : great ? "Excellent work!" : ok ? "Good effort!" : "Keep practicing!"}
        </h2>
        <p className="text-gray-400 text-sm mb-6">
          You got <span className="font-bold text-gray-700">{correct}</span> out of{" "}
          <span className="font-bold text-gray-700">{total}</span> correct
        </p>

        {/* Score ring */}
        <div className="relative w-28 h-28 mx-auto mb-6">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r="50" fill="none" stroke="#e5e7eb" strokeWidth="12"/>
            <circle cx="60" cy="60" r="50" fill="none"
              stroke={perfect ? "#f59e0b" : great ? "#10b981" : ok ? "#3b82f6" : "#ef4444"}
              strokeWidth="12"
              strokeDasharray={`${pct * 3.14} 314`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-gray-900">{pct}%</span>
          </div>
        </div>

        {/* XP earned */}
        <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-2xl px-5 py-2.5 mb-6">
          <span className="text-xl">⭐</span>
          <span className="text-sm font-semibold text-amber-700">{correct * 10} XP earned!</span>
        </div>

        <div className="flex gap-3 justify-center">
          <button onClick={onRetry}
            className="px-5 py-2.5 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium text-sm">
            Try Again
          </button>
          <button onClick={onNewTopic}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors font-medium text-sm">
            New Topic →
          </button>
        </div>
      </div>

      {/* Full answer review */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-50">
          <h3 className="font-bold text-gray-900">Full Review</h3>
          <p className="text-xs text-gray-400 mt-0.5">See exactly what you got right and wrong</p>
        </div>

        <div className="divide-y divide-gray-50">
          {answers.map((a, i) => (
            <div key={i} className="px-6 py-5">
              {/* Question header */}
              <div className="flex items-start gap-3 mb-4">
                <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                  a.is_correct ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                }`}>
                  {a.is_correct ? "✓" : "✗"}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 text-sm">{a.question}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      a.is_correct
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-700"
                    }`}>
                      Your answer: {a.user_answer}
                    </span>
                    {!a.is_correct && a.correct_answer && (
                      <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-blue-50 text-blue-700">
                        Correct: {a.correct_answer}
                      </span>
                    )}
                  </div>
                </div>
                <span className={`flex-shrink-0 text-xs font-bold px-2 py-1 rounded-lg ${
                  a.is_correct ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"
                }`}>
                  {a.is_correct ? "+10 XP" : "0 XP"}
                </span>
              </div>

              {/* All options shown */}
              {a.options && (
                <div className="grid grid-cols-2 gap-1.5 mb-4 ml-10">
                  {a.options.map((opt, j) => {
                    const letter     = String.fromCharCode(65 + j);
                    const isCorrect  = letter === a.correct_answer_letter || opt === a.correct_answer;
                    const isChosen   = opt === a.user_answer;
                    return (
                      <div key={j} className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs ${
                        isCorrect && isChosen  ? "bg-green-100 text-green-800 font-medium" :
                        isCorrect              ? "bg-green-50 text-green-700 font-medium" :
                        isChosen               ? "bg-red-50 text-red-700" :
                                                 "bg-gray-50 text-gray-500"
                      }`}>
                        <span className={`w-5 h-5 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                          isCorrect ? "bg-green-200 text-green-800" :
                          isChosen  ? "bg-red-200 text-red-800" :
                                      "bg-gray-200 text-gray-600"
                        }`}>
                          {letter}
                        </span>
                        <span className="flex-1 truncate">{opt}</span>
                        {isCorrect && <span>✓</span>}
                        {isChosen && !isCorrect && <span>✗</span>}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* AI Feedback */}
              <div className="ml-10 space-y-2">
                {a.feedback && (
                  <div className={`text-xs leading-relaxed p-3 rounded-xl ${
                    a.is_correct ? "bg-green-50 text-green-800" : "bg-orange-50 text-orange-800"
                  }`}>
                    <span className="font-semibold">Feedback: </span>{a.feedback}
                  </div>
                )}
                {a.explanation && (
  <div className="text-xs leading-relaxed p-3 rounded-xl bg-blue-50 text-blue-800">
    <span className="font-semibold">📖 Explanation: </span>{a.explanation}
  </div>
)}
{a.tip && (
  <div className="text-xs leading-relaxed p-3 rounded-xl bg-amber-50 text-amber-800">
    <span className="font-semibold">💡 Tip: </span>{a.tip}
  </div>
)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function QuizPage() {
  const location = useLocation();
  const initTopic = location.state?.topic || TOPICS[0].topic;

  const [phase, setPhase]           = useState("setup");
  const [topic, setTopic]           = useState(initTopic);
  const [numQ, setNumQ]             = useState(5);
  const [questions, setQuestions]   = useState([]);
  const [current, setCurrent]       = useState(0);
  const [selected, setSelected]     = useState(null);
  const [result, setResult]         = useState(null);
  const [score, setScore]           = useState(0);
  const [lives, setLives]           = useState(3);
  const [timer, setTimer]           = useState(TIME_LIMIT);
  const [loading, setLoading]       = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [answers, setAnswers]       = useState([]);
  const [showNext, setShowNext]     = useState(false);

  // Timer
  useEffect(() => {
    if (phase !== "playing" || selected || evaluating) return;
    if (timer <= 0) { handleTimeout(); return; }
    const t = setInterval(() => setTimer(p => p - 1), 1000);
    return () => clearInterval(t);
  }, [phase, timer, selected, evaluating]);

  const handleTimeout = () => {
    if (selected) return;
    setSelected("__timeout__");
    const newLives = Math.max(0, lives - 1);
    setLives(newLives);
    toast.error("Time's up! ⏰", { duration: 1500 });
    setAnswers(prev => [...prev, {
      question: questions[current]?.question || "",
      user_answer: "(no answer — timed out)",
      is_correct: false,
      score: 0,
      feedback: "You ran out of time on this question.",
      explanation: "",
      tip: "Try to answer within " + TIME_LIMIT + " seconds.",
      options: questions[current]?.options || [],
      correct_answer: questions[current]?.correct_answer || "",
    }]);
    setShowNext(true);
  };

  const startQuiz = async () => {
    setLoading(true);
    try {
      const { data } = await quizAPI.generate({ topic, num_questions: numQ });
      setQuestions(data);
      setCurrent(0);
      setScore(0);
      setLives(3);
      setAnswers([]);
      setSelected(null);
      setResult(null);
      setShowNext(false);
      setTimer(TIME_LIMIT);
      setPhase("playing");
    } catch {
      toast.error("Failed to generate quiz");
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (opt) => {
    if (selected || evaluating) return;
    setSelected(opt);
    setEvaluating(true);

    try {
      const q = questions[current];
      const { data } = await quizAPI.evaluate({
        quiz_id: q.id,
        question: q.question,
        correct_answer: q.correct_answer,
        user_answer: opt,
        topic,
      });

      setResult(data);
      setAnswers(prev => [...prev, {
        ...data,
        question: q.question,
        user_answer: opt,
        options: q.options,
        correct_answer_letter: q.correct_answer,
      }]);

      if (data.is_correct) {
        setScore(s => s + 1);
        toast.success("Correct! ✅", { duration: 800 });
      } else {
        setLives(l => Math.max(0, l - 1));
        toast.error("Not quite! ❌", { duration: 800 });
      }

      setShowNext(true);
    } catch {
      toast.error("Evaluation error — please try again");
      setSelected(null);
    } finally {
      setEvaluating(false);
    }
  };

  const handleNext = () => {
    const outOfLives  = lives <= 0 || (result && !result.is_correct && lives <= 1);
    const isLast      = current + 1 >= questions.length;

    if (isLast || (outOfLives && !result?.is_correct)) {
      setPhase("results");
    } else {
      setCurrent(c => c + 1);
      setSelected(null);
      setResult(null);
      setShowNext(false);
      setTimer(TIME_LIMIT);
    }
  };

  const q        = questions[current];
  const timerPct = (timer / TIME_LIMIT) * 100;

  return (
    <div className="h-full overflow-y-auto bg-gray-50">
      <div className="max-w-2xl mx-auto px-6 py-8">

        {/* ── SETUP ── */}
        {phase === "setup" && (
          <div>
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Quiz Practice</h1>
              <p className="text-gray-500 mt-1 text-sm">Test your knowledge · Earn XP · Level up ⭐</p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-4">
              <h3 className="font-semibold text-gray-900 text-sm mb-3">Choose a Topic</h3>
              <div className="grid grid-cols-5 gap-2">
                {TOPICS.map((t) => (
                  <button key={t.topic} onClick={() => setTopic(t.topic)}
                    className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border transition-all text-center ${
                      topic === t.topic
                        ? "border-indigo-400 bg-indigo-50"
                        : "border-gray-100 hover:border-gray-200 bg-gray-50"
                    }`}>
                    <span className="text-xl">{t.emoji}</span>
                    <span className="text-xs text-gray-600 leading-tight">{t.topic}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-5">
              <h3 className="font-semibold text-gray-900 text-sm mb-4">Settings</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-600">Number of questions</span>
                    <span className="font-semibold text-indigo-600">{numQ}</span>
                  </div>
                  <input type="range" min={3} max={10} value={numQ}
                    onChange={(e) => setNumQ(Number(e.target.value))} className="w-full" />
                  <div className="flex justify-between text-xs text-gray-300 mt-1">
                    <span>3</span><span>10</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center text-xs text-gray-500">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <div className="text-2xl mb-1">❤️❤️❤️</div>
                    <div>3 lives</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <div className="text-2xl mb-1">⏱️</div>
                    <div>{TIME_LIMIT}s per question</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <div className="text-2xl mb-1">⭐</div>
                    <div>{numQ * 10} XP max</div>
                  </div>
                </div>
              </div>
            </div>

            <button onClick={startQuiz} disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 rounded-2xl transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {loading
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Generating quiz...</>
                : <>⚡ Start Quiz</>
              }
            </button>
          </div>
        )}

        {/* ── PLAYING ── */}
        {phase === "playing" && q && (
          <div>
            {/* HUD */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-1">
                {Array.from({ length: 3 }, (_, i) => (
                  <span key={i} className={`text-xl transition-all ${i < lives ? "opacity-100" : "opacity-20 grayscale"}`}>❤️</span>
                ))}
              </div>
              <div className="text-sm font-medium text-gray-500">
                {current + 1} / {questions.length}
              </div>
              <div className={`font-bold text-sm px-3 py-1 rounded-full ${
                timer > 15 ? "bg-green-100 text-green-700" :
                timer > 7  ? "bg-amber-100 text-amber-700" :
                              "bg-red-100 text-red-700"
              }`}>
                ⏱ {timer}s
              </div>
            </div>

            {/* Progress */}
            <div className="h-1.5 bg-gray-200 rounded-full mb-1 overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                style={{ width: `${(current / questions.length) * 100}%` }} />
            </div>
            <div className="h-1 bg-gray-100 rounded-full mb-6 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-1000 ${
                timer > 15 ? "bg-green-400" : timer > 7 ? "bg-amber-400" : "bg-red-400"
              }`} style={{ width: `${timerPct}%` }} />
            </div>

            {/* Question */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-7 mb-5">
              <div className="text-xs text-indigo-500 font-semibold mb-3 uppercase tracking-wide">
                Question {current + 1}
              </div>
              <h2 className="text-xl font-bold text-gray-900 leading-snug">{q.question}</h2>
            </div>

            {/* Options */}
            <div className="space-y-3 mb-5">
              {q.options.map((opt, i) => {
                const letter   = String.fromCharCode(65 + i);
                const isChosen = selected === opt;
                const isCorrectOpt = result && (
                  letter === q.correct_answer ||
                  opt === result.correct_answer
                );
                const isWrong  = isChosen && result && !result.is_correct;
                const isRight  = isChosen && result && result.is_correct;

                return (
                  <button key={i} onClick={() => handleSelect(opt)}
                    disabled={!!selected || evaluating}
                    className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl border-2 text-left transition-all ${
                      isRight      ? "bg-green-50 border-green-400 text-green-800 scale-[1.01]" :
                      isWrong      ? "bg-red-50 border-red-400 text-red-800" :
                      isCorrectOpt && selected ? "bg-green-50 border-green-300 text-green-700" :
                      isChosen     ? "bg-indigo-50 border-indigo-400 text-indigo-800" :
                      selected     ? "bg-white border-gray-100 text-gray-400 cursor-not-allowed" :
                                     "bg-white border-gray-200 text-gray-800 hover:border-indigo-300 hover:bg-indigo-50"
                    }`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                      isRight      ? "bg-green-200 text-green-800" :
                      isWrong      ? "bg-red-200 text-red-800" :
                      isCorrectOpt && selected ? "bg-green-100 text-green-700" :
                      isChosen     ? "bg-indigo-200 text-indigo-800" :
                                     "bg-gray-100 text-gray-500"
                    }`}>
                      {isRight ? "✓" : isWrong ? "✗" : letter}
                    </div>
                    <span className="flex-1 font-medium">{opt}</span>
                    {evaluating && isChosen && (
                      <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Feedback + Next */}
            {result && showNext && (
              <div className="space-y-3">
                {/* Feedback card */}
                <div className={`rounded-2xl p-5 border ${
                  result.is_correct
                    ? "bg-green-50 border-green-200"
                    : "bg-red-50 border-red-200"
                }`}>
                  <p className="font-bold text-sm mb-2">
                    {result.is_correct ? "✅ Correct!" : "❌ Not quite"}
                  </p>
                  {result.feedback && (
                    <p className="text-sm text-gray-700 mb-2">{result.feedback}</p>
                  )}
                  {result.explanation && (
                    <p className="text-xs text-gray-600 bg-white/60 rounded-xl p-3 mb-2">
                      🧠 <span className="font-semibold">Explanation:</span> {result.explanation}
                    </p>
                  )}
                  {result.tip && (
                    <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3">
                      💡 <span className="font-semibold">Tip:</span> {result.tip}
                    </p>
                  )}
                </div>

                {/* Next button */}
                <button onClick={handleNext}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 rounded-2xl transition-colors text-sm flex items-center justify-center gap-2">
                  {current + 1 >= questions.length || (lives <= 1 && !result.is_correct)
                    ? "See Results 📜"
                    : "Next Question →"
                  }
                </button>
              </div>
            )}

            {/* Timed-out Next */}
            {showNext && !result && (
              <button onClick={handleNext}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3.5 rounded-2xl transition-colors text-sm">
                {current + 1 >= questions.length ? "See Results 📜" : "Next Question →"}
              </button>
            )}
          </div>
        )}

        {/* ── RESULTS ── */}
        {phase === "results" && (
          <ResultsScreen
            answers={answers}
            questions={questions}
            onRetry={() => {
              setPhase("setup");
              setAnswers([]);
            }}
            onNewTopic={() => {
              const next = TOPICS[Math.floor(Math.random() * TOPICS.length)];
              setTopic(next.topic);
              setPhase("setup");
              setAnswers([]);
            }}
          />
        )}
      </div>
    </div>
  );
}

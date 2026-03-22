import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { progressAPI } from "../api/endpoints";
import useAuthStore from "../store/authStore";
import toast from "react-hot-toast";

const LEVEL_COLORS = {
  A1: { bg: "bg-emerald-100", text: "text-emerald-700", bar: "bg-emerald-500", ring: "ring-emerald-400" },
  A2: { bg: "bg-teal-100",    text: "text-teal-700",    bar: "bg-teal-500",    ring: "ring-teal-400"    },
  B1: { bg: "bg-blue-100",    text: "text-blue-700",    bar: "bg-blue-500",    ring: "ring-blue-400"    },
  B2: { bg: "bg-violet-100",  text: "text-violet-700",  bar: "bg-violet-500",  ring: "ring-violet-400"  },
  C1: { bg: "bg-orange-100",  text: "text-orange-700",  bar: "bg-orange-500",  ring: "ring-orange-400"  },
  C2: { bg: "bg-rose-100",    text: "text-rose-700",    bar: "bg-rose-500",    ring: "ring-rose-400"    },
};

const LEARNING_PATH = [
  { id: 1, title: "Greetings & Introductions", type: "vocabulary", topic: "Greetings",    level: "A1", emoji: "👋", xp: 50  },
  { id: 2, title: "Numbers & Time",            type: "vocabulary", topic: "Numbers",      level: "A1", emoji: "🔢", xp: 50  },
  { id: 3, title: "Colors & Descriptions",     type: "vocabulary", topic: "Colors",       level: "A1", emoji: "🎨", xp: 75  },
  { id: 4, title: "Family & Relationships",    type: "grammar",    topic: "Family",       level: "A1", emoji: "👨‍👩‍👧", xp: 75 },
  { id: 5, title: "Food & Dining",             type: "vocabulary", topic: "Food & Drinks",level: "A2", emoji: "🍕", xp: 100 },
  { id: 6, title: "Travel & Directions",       type: "grammar",    topic: "Travel",       level: "A2", emoji: "✈️", xp: 100 },
  { id: 7, title: "Work & Professions",        type: "grammar",    topic: "Work",         level: "B1", emoji: "💼", xp: 150 },
  { id: 8, title: "Past Tense Mastery",        type: "grammar",    topic: "Past Tense",   level: "B1", emoji: "📖", xp: 150 },
];

const DAILY_CHALLENGES = [
  { id: "lesson",  label: "Complete a lesson",      xp: 20,  done: false, icon: "📚" },
  { id: "quiz",    label: "Score 80%+ on a quiz",   xp: 30,  done: false, icon: "🎯" },
  { id: "chat",    label: "5 messages with Klaus",  xp: 25,  done: false, icon: "💬" },
];

export default function Dashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [xpAnim, setXpAnim]   = useState(false);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    progressAPI.dashboard()
      .then((r) => { setData(r.data); setTimeout(() => setXpAnim(true), 300); })
      .catch(() => toast.error("Could not load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-full bg-gray-50">
      <div className="text-center">
        <div className="text-5xl mb-4 animate-bounce">🇩🇪</div>
        <p className="text-gray-500 text-sm">Loading your journey...</p>
      </div>
    </div>
  );

  const level    = data?.current_level || "A1";
  const colors   = LEVEL_COLORS[level] || LEVEL_COLORS.A1;
  const xp       = data?.total_xp || 0;
  const nextXp   = 500;
  const xpPct    = Math.min((xp / nextXp) * 100, 100);
  const accuracy = data?.overall_accuracy || 0;
  const streak   = data?.streak_days || 0;
  const completedLessons = data?.total_lessons || 0;

  return (
    <div className="h-full overflow-y-auto bg-gray-50">
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">

        {/* Hero greeting */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 rounded-3xl p-7 text-white overflow-hidden">
          <div className="absolute top-0 right-0 text-[200px] leading-none opacity-10 select-none pointer-events-none">🇩🇪</div>
          <div className="relative">
            <p className="text-indigo-200 text-sm font-medium mb-1">Guten Tag,</p>
            <h1 className="text-3xl font-bold mb-1">{user?.username || "Learner"}! 👋</h1>
            <p className="text-indigo-200 text-sm">
              {streak > 0 ? `🔥 ${streak}-day streak! Keep it up!` : "Start your first lesson today!"}
            </p>
          </div>

          {/* XP bar */}
          <div className="relative mt-5">
            <div className="flex justify-between text-xs text-indigo-200 mb-1.5">
              <span className="font-medium">{xp} XP</span>
              <span>{nextXp} XP → next level</span>
            </div>
            <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-1000 ease-out"
                style={{ width: xpAnim ? `${xpPct}%` : "0%" }}
              />
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Level",    value: level,         icon: "🎓", sub: "CEFR",        col: colors.bg + " " + colors.text },
            { label: "Streak",   value: `${streak}d`,  icon: "🔥", sub: "days in a row", col: "bg-orange-50 text-orange-700" },
            { label: "Accuracy", value: `${Math.round(accuracy)}%`, icon: "🎯", sub: "avg score", col: "bg-blue-50 text-blue-700" },
            { label: "Lessons",  value: completedLessons, icon: "📚", sub: "completed", col: "bg-purple-50 text-purple-700" },
          ].map(({ label, value, icon, sub, col }) => (
            <div key={label} className={`rounded-2xl p-4 ${col}`}>
              <div className="text-2xl mb-2">{icon}</div>
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs opacity-70 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-5">
          {/* Learning Path */}
          <div className="col-span-2 bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-gray-900">Your Learning Path</h2>
                <p className="text-xs text-gray-400 mt-0.5">Structured curriculum · A1 → C2</p>
              </div>
              <span className="text-xs bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full font-medium">
                {completedLessons}/{LEARNING_PATH.length} done
              </span>
            </div>

            <div className="space-y-2">
              {LEARNING_PATH.map((item, i) => {
                const done    = i < completedLessons;
                const current = i === completedLessons;
                const locked  = i > completedLessons;

                return (
                  <button
                    key={item.id}
                    disabled={locked}
                    onClick={() => navigate("/lesson", { state: { topic: item.topic, type: item.type, level: item.level } })}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left ${
                      done    ? "bg-green-50 border border-green-100 opacity-70" :
                      current ? "bg-indigo-50 border-2 border-indigo-300 shadow-sm shadow-indigo-100 scale-[1.01]" :
                               "bg-gray-50 border border-gray-100 opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${
                      done ? "bg-green-100" : current ? "bg-indigo-100" : "bg-gray-100"
                    }`}>
                      {done ? "✅" : item.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${done ? "text-green-700 line-through" : current ? "text-indigo-700" : "text-gray-400"}`}>
                          {item.title}
                        </span>
                        {current && <span className="text-xs bg-indigo-500 text-white px-1.5 py-0.5 rounded-full">Next up</span>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-400">{item.level}</span>
                        <span className="text-xs text-gray-300">·</span>
                        <span className="text-xs text-gray-400 capitalize">{item.type}</span>
                        <span className="text-xs text-gray-300">·</span>
                        <span className="text-xs text-amber-600">+{item.xp} XP</span>
                      </div>
                    </div>
                    {!locked && !done && (
                      <span className="text-indigo-400 text-sm flex-shrink-0">→</span>
                    )}
                    {locked && <span className="text-gray-300 text-sm flex-shrink-0">🔒</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-4">
            {/* Daily challenges */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">⚡</span>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Daily Challenges</h3>
                  <p className="text-xs text-gray-400">Resets in 8h</p>
                </div>
              </div>
              <div className="space-y-2.5">
                {DAILY_CHALLENGES.map((ch) => (
                  <div key={ch.id} className={`flex items-center gap-2.5 p-2.5 rounded-xl ${ch.done ? "bg-green-50" : "bg-gray-50"}`}>
                    <span className="text-base">{ch.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium ${ch.done ? "text-green-600 line-through" : "text-gray-700"}`}>
                        {ch.label}
                      </p>
                    </div>
                    <span className="text-xs text-amber-600 font-medium">+{ch.xp}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI tip */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">🤖</span>
                <h3 className="font-bold text-gray-900 text-sm">Klaus says...</h3>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed italic">
                "{data?.encouragement || "Willkommen! The best time to learn German was yesterday. The second best time is right now!"}"
              </p>
              <button
                onClick={() => navigate("/chat")}
                className="mt-3 w-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium py-2 rounded-xl transition-colors"
              >
                Chat with Klaus →
              </button>
            </div>

            {/* Quick actions */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 className="font-bold text-gray-900 text-sm mb-3">Quick Start</h3>
              <div className="space-y-2">
                {[
                  { label: "Random Lesson",  emoji: "🎲", path: "/lesson", color: "bg-indigo-50 text-indigo-700 hover:bg-indigo-100" },
                  { label: "Quick Quiz",     emoji: "⚡", path: "/quiz",   color: "bg-violet-50 text-violet-700 hover:bg-violet-100" },
                  { label: "Practice Chat",  emoji: "💬", path: "/chat",   color: "bg-green-50 text-green-700 hover:bg-green-100"   },
                ].map(({ label, emoji, path, color }) => (
                  <button key={label} onClick={() => navigate(path)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${color}`}>
                    <span>{emoji}</span>{label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Due for review */}
        {data?.due_for_review?.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">🔁</span>
              <div>
                <h3 className="font-bold text-gray-900">Due for Review</h3>
                <p className="text-xs text-gray-400">Spaced repetition keeps knowledge fresh</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {data.due_for_review.slice(0, 6).map((item) => (
                <button key={item.id}
                  onClick={() => navigate("/quiz", { state: { topic: item.topic } })}
                  className="flex items-center gap-2 p-3 bg-amber-50 hover:bg-amber-100 rounded-xl transition-colors text-left">
                  <span className="text-lg">🔄</span>
                  <div>
                    <p className="text-xs font-medium text-amber-800 capitalize">{item.topic}</p>
                    <p className="text-xs text-amber-600">{Math.round(item.accuracy * 100)}% accuracy</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
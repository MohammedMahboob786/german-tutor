import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { lessonAPI } from "../api/endpoints";
import toast from "react-hot-toast";
import ReactMarkdown from "react-markdown";

const CURRICULUM = [
  { topic: "Greetings",     type: "vocabulary", level: "A1", emoji: "👋", desc: "Say hello like a local" },
  { topic: "Numbers",       type: "vocabulary", level: "A1", emoji: "🔢", desc: "Count to 100 and beyond" },
  { topic: "Colors",        type: "vocabulary", level: "A1", emoji: "🎨", desc: "Describe the world around you" },
  { topic: "Family",        type: "grammar",    level: "A1", emoji: "👨‍👩‍👧", desc: "Talk about the people you love" },
  { topic: "Food & Drinks", type: "vocabulary", level: "A2", emoji: "🍕", desc: "Order confidently at any restaurant" },
  { topic: "Travel",        type: "grammar",    level: "A2", emoji: "✈️", desc: "Navigate airports, trains & hotels" },
  { topic: "Work",          type: "grammar",    level: "B1", emoji: "💼", desc: "Professional German vocabulary" },
  { topic: "Past Tense",    type: "grammar",    level: "B1", emoji: "📖", desc: "Tell stories about the past" },
  { topic: "Modal Verbs",   type: "grammar",    level: "B1", emoji: "⚙️", desc: "Can, must, should in German" },
  { topic: "Shopping",      type: "vocabulary", level: "A2", emoji: "🛍️", desc: "Bargain and browse like a pro" },
  { topic: "Weather",       type: "vocabulary", level: "A1", emoji: "☀️", desc: "Talk about the forecast" },
  { topic: "Hobbies",       type: "grammar",    level: "A2", emoji: "🎮", desc: "Share what you love doing" },
];

const LEVEL_BADGE = {
  A1: "bg-emerald-100 text-emerald-700",
  A2: "bg-teal-100 text-teal-700",
  B1: "bg-blue-100 text-blue-700",
  B2: "bg-violet-100 text-violet-700",
  C1: "bg-orange-100 text-orange-700",
  C2: "bg-rose-100 text-rose-700",
};

export default function LessonPage() {
  const location = useLocation();
  const [selected, setSelected] = useState(
    location.state ? CURRICULUM.find(c => c.topic === location.state.topic) || CURRICULUM[0] : null
  );
  const [lesson, setLesson]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [readTime, setReadTime] = useState(0);
  const [filter, setFilter]     = useState("all");

  // Auto-generate if navigated with state
  useEffect(() => {
    if (location.state?.topic && selected) {
      handleGenerate(selected);
    }
  }, []);

  // Reading timer
  useEffect(() => {
    if (!lesson) return;
    const t = setInterval(() => setReadTime((r) => r + 1), 1000);
    return () => clearInterval(t);
  }, [lesson]);

  const handleGenerate = async (item) => {
    setSelected(item);
    setLoading(true);
    setLesson(null);
    setReadTime(0);
    try {
      const { data } = await lessonAPI.generate({
        topic: item.topic,
        lesson_type: item.type,
        cefr_level: item.level,
      });
      setLesson(data);
      toast.success(`+20 XP earned! 🎉`, { icon: "⭐" });
    } catch (err) {
      toast.error(err.response?.data?.detail || "Couldn't generate lesson");
    } finally {
      setLoading(false);
    }
  };

  const filtered = filter === "all" ? CURRICULUM : CURRICULUM.filter(c => c.level === filter);

  return (
    <div className="h-full overflow-y-auto bg-gray-50">
      <div className="max-w-5xl mx-auto px-6 py-8">

        {!lesson && !loading && (
          <>
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Choose a Lesson</h1>
              <p className="text-gray-500 mt-1 text-sm">Each lesson is AI-generated and tailored to your level</p>
            </div>

            {/* Level filter */}
            <div className="flex gap-2 mb-5 flex-wrap">
              {["all", "A1", "A2", "B1", "B2"].map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    filter === f
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-gray-600 border border-gray-200 hover:border-indigo-300"
                  }`}>
                  {f === "all" ? "All Levels" : f}
                </button>
              ))}
            </div>

            {/* Topic cards */}
            <div className="grid grid-cols-3 gap-4">
              {filtered.map((item) => (
                <button key={item.topic} onClick={() => handleGenerate(item)}
                  className={`bg-white rounded-2xl border p-5 text-left hover:border-indigo-300 hover:shadow-md hover:shadow-indigo-50 transition-all group ${
                    selected?.topic === item.topic ? "border-indigo-400 shadow-md shadow-indigo-50" : "border-gray-100"
                  }`}>
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-3xl">{item.emoji}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${LEVEL_BADGE[item.level] || "bg-gray-100 text-gray-600"}`}>
                      {item.level}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-900 text-sm mb-1">{item.topic}</h3>
                  <p className="text-xs text-gray-400">{item.desc}</p>
                  <div className="mt-3 flex items-center gap-1.5">
                    <span className="text-xs text-gray-300 capitalize">{item.type}</span>
                    <span className="text-xs text-gray-200">·</span>
                    <span className="text-xs text-amber-500">+20 XP</span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="relative mb-6">
              <div className="w-20 h-20 bg-indigo-100 rounded-3xl flex items-center justify-center text-4xl animate-pulse">
                {selected?.emoji || "📚"}
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center">
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Generating your lesson...</h3>
            <p className="text-sm text-gray-400">Klaus is preparing something special for you</p>
            <div className="mt-6 flex gap-1.5">
              {[0,1,2].map(i => (
                <div key={i} className="w-2 h-2 bg-indigo-300 rounded-full animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}

        {/* Lesson viewer */}
        {lesson && !loading && (
          <div>
            {/* Back + meta */}
            <div className="flex items-center gap-3 mb-6">
              <button onClick={() => setLesson(null)}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
                ← Back to lessons
              </button>
              <span className="text-gray-200">|</span>
              <div className="flex items-center gap-2">
                <span className="text-lg">{selected?.emoji}</span>
                <span className="font-semibold text-gray-900">{lesson.topic}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${LEVEL_BADGE[lesson.cefr_level]}`}>
                  {lesson.cefr_level}
                </span>
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full capitalize">
                  {lesson.lesson_type}
                </span>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <span className="text-xs text-gray-400">⏱ {Math.floor(readTime / 60)}:{String(readTime % 60).padStart(2, "0")} reading</span>
                <span className="text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full font-medium">+20 XP earned ⭐</span>
              </div>
            </div>

            {/* Lesson card */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Title bar */}
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-6 text-white">
                <h1 className="text-2xl font-bold">{lesson.title}</h1>
                <p className="text-indigo-200 text-sm mt-1">Read carefully · Vocabulary will appear in your quiz</p>
              </div>

              {/* Content */}
              <div className="px-8 py-8">
                <div className="
                  prose prose-sm max-w-none
                  prose-headings:font-bold prose-headings:text-gray-900
                  prose-h2:text-lg prose-h2:mt-8 prose-h2:mb-3 prose-h2:pb-2 prose-h2:border-b prose-h2:border-gray-100
                  prose-h3:text-base prose-h3:mt-5 prose-h3:mb-2 prose-h3:text-indigo-700
                  prose-p:text-gray-700 prose-p:leading-relaxed
                  prose-strong:text-gray-900 prose-strong:font-semibold
                  prose-ul:list-disc prose-ul:pl-5
                  prose-li:text-gray-700 prose-li:mb-1.5
                  prose-code:bg-indigo-50 prose-code:text-indigo-700 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-medium
                  prose-blockquote:border-l-4 prose-blockquote:border-indigo-300 prose-blockquote:bg-indigo-50 prose-blockquote:px-4 prose-blockquote:py-2 prose-blockquote:rounded-r-xl prose-blockquote:not-italic
                ">
                  <ReactMarkdown>{lesson.content}</ReactMarkdown>
                </div>
              </div>

              {/* CTA footer */}
              <div className="bg-gray-50 border-t border-gray-100 px-8 py-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Ready to test your knowledge?</p>
                  <p className="text-xs text-gray-400 mt-0.5">Take a quiz on what you just learned</p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setLesson(null)}
                    className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors">
                    Back
                  </button>
                  <a href="/quiz"
                    className="px-5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors flex items-center gap-2">
                    Take Quiz →
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
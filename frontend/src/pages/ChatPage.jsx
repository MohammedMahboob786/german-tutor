import { useState, useRef, useEffect } from "react";
import useAuthStore from "../store/authStore";

const CONVERSATION_STARTERS = [
  { label: "👋 Introduce myself",   msg: "Ich heiße... Wie heißen Sie?",          topic: "general conversation" },
  { label: "🍕 Order at a café",     msg: "Ich möchte einen Kaffee, bitte.",        topic: "food"                 },
  { label: "✈️ Ask for directions",  msg: "Entschuldigung, wo ist der Bahnhof?",    topic: "travel"               },
  { label: "🌤️ Talk about weather",  msg: "Wie ist das Wetter heute?",              topic: "general conversation" },
  { label: "🛍️ Go shopping",         msg: "Was kostet das? Haben Sie das in Blau?", topic: "shopping"             },
  { label: "💼 Talk about work",     msg: "Was machen Sie beruflich?",              topic: "work"                 },
];

const TOPICS = [
  { id: "general conversation", label: "Free talk",    emoji: "💬" },
  { id: "travel",               label: "Travel",       emoji: "✈️" },
  { id: "food",                 label: "Food",         emoji: "🍕" },
  { id: "work",                 label: "Work",         emoji: "💼" },
  { id: "shopping",             label: "Shopping",     emoji: "🛍️" },
  { id: "family",               label: "Family",       emoji: "👨‍👩‍👧" },
];

const WELCOME = `Hallo! Ich bin Klaus, dein persönlicher Deutschlehrer! 🇩🇪

Ich bin hier um dir zu helfen, Deutsch zu lernen. I'll speak to you in German, and gently correct any mistakes you make along the way.

**A few things I can do:**
- 💬 Have a conversation on any topic
- ✏️ Correct your grammar naturally  
- 📖 Explain vocabulary in context
- 🎯 Challenge you with questions

Worüber möchten wir heute sprechen? *(What would you like to talk about today?)*`;

export default function ChatPage() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: WELCOME, time: new Date() }
  ]);
  const [input, setInput]       = useState("");
  const [streaming, setStreaming] = useState(false);
  const [topic, setTopic]       = useState("general conversation");
  const [msgCount, setMsgCount] = useState(0);
  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);
  const token      = useAuthStore((s) => s.token);
  const user       = useAuthStore((s) => s.user);
  const level      = user?.profile?.current_level || "A1";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input;
    if (!msg.trim() || streaming) return;

    const userMsg = { role: "user", content: msg, time: new Date() };
    const history = messages.filter(m => m.role !== "system").slice(-12)
      .map(m => ({ role: m.role, content: m.content }));

    setMessages(prev => [...prev, userMsg, { role: "assistant", content: "", time: new Date(), streaming: true }]);
    setInput("");
    setStreaming(true);
    setMsgCount(c => c + 1);

    try {
      const res = await fetch("http://localhost:8000/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: msg, history, topic }),
      });

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value);
        setMessages(prev => {
          const updated = [...prev];
          const last = { ...updated[updated.length - 1] };
          last.content = full;
          updated[updated.length - 1] = last;
          return updated;
        });
      }

      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], streaming: false };
        return updated;
      });
    } catch {
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: "Entschuldigung! Something went wrong. Please try again.",
          streaming: false,
        };
        return updated;
      });
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleStarter = (s) => {
    setTopic(s.topic);
    sendMessage(s.msg);
  };

  const formatTime = (d) =>
    d?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const renderContent = (text) => {
    // Bold **text**
    return text.split(/(\*\*.*?\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**")
        ? <strong key={i}>{part.slice(2, -2)}</strong>
        : part
    );
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-100 px-6 py-3.5 flex items-center gap-4">
        {/* Klaus avatar */}
        <div className="relative">
          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center text-lg">
            🧑‍🏫
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-gray-900 text-sm">Klaus</p>
          <p className="text-xs text-gray-400">Your AI German tutor · Level {level} mode</p>
        </div>

        {/* Topic selector */}
        <div className="flex gap-1.5">
          {TOPICS.map((t) => (
            <button key={t.id} onClick={() => setTopic(t.id)}
              title={t.label}
              className={`w-8 h-8 rounded-xl text-sm transition-all ${
                topic === t.id
                  ? "bg-indigo-100 ring-2 ring-indigo-300"
                  : "bg-gray-100 hover:bg-gray-200"
              }`}>
              {t.emoji}
            </button>
          ))}
        </div>

        {/* Message count badge */}
        {msgCount >= 5 && (
          <div className="bg-amber-100 text-amber-700 text-xs px-2.5 py-1 rounded-full font-medium">
            +25 XP 🌟
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

        {/* Conversation starters (show only at start) */}
        {messages.length === 1 && (
          <div className="mb-4">
            <p className="text-xs text-gray-400 text-center mb-3">Quick starters · click to send</p>
            <div className="grid grid-cols-3 gap-2">
              {CONVERSATION_STARTERS.map((s, i) => (
                <button key={i} onClick={() => handleStarter(s)}
                  className="text-left p-3 bg-white border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50 rounded-xl transition-all text-xs font-medium text-gray-700 group">
                  <span className="mr-1">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>

            {/* Avatar */}
            <div className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
              msg.role === "user"
                ? "bg-indigo-600 text-white font-bold"
                : "bg-gradient-to-br from-indigo-100 to-violet-100 text-lg"
            }`}>
              {msg.role === "user"
                ? (user?.username?.[0] || "U").toUpperCase()
                : "🧑‍🏫"}
            </div>

            {/* Bubble */}
            <div className={`max-w-[72%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-indigo-600 text-white rounded-tr-sm"
                  : "bg-white border border-gray-100 text-gray-800 rounded-tl-sm shadow-sm"
              }`}>
                {msg.streaming && !msg.content ? (
                  <div className="flex items-center gap-1.5 py-1">
                    {[0,1,2].map(j => (
                      <div key={j} className="w-2 h-2 bg-gray-300 rounded-full animate-bounce"
                        style={{ animationDelay: `${j * 0.15}s` }} />
                    ))}
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">
                    {msg.content.split('\n').map((line, j) => (
                      <p key={j} className={j > 0 ? "mt-1" : ""}>{renderContent(line)}</p>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-xs text-gray-300 px-1">{formatTime(msg.time)}</span>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-100 px-6 py-4">
        {/* Level hint */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs text-gray-300">
            💡 Tip: Make mistakes — Klaus will correct them gently
          </span>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-gray-300">
            <span>Topic:</span>
            <span className="text-gray-500 font-medium capitalize">{topic.replace("_", " ")}</span>
          </div>
        </div>

        <div className="flex gap-3 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Type in German or English... (Enter to send)"
              rows={1}
              className="w-full resize-none px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent max-h-28 pr-12"
              style={{ minHeight: "48px" }}
            />
          </div>
          <button onClick={() => sendMessage()} disabled={!input.trim() || streaming}
            className={`flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
              input.trim() && !streaming
                ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200 scale-100"
                : "bg-gray-100 text-gray-300 cursor-not-allowed"
            }`}>
            {streaming
              ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
            }
          </button>
        </div>
        <p className="text-xs text-gray-300 mt-1.5 text-center">Shift+Enter for new line · Enter to send</p>
      </div>
    </div>
  );
}
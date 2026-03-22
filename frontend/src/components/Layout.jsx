import { Outlet, NavLink, useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";

const nav = [
  { to: "/dashboard", emoji: "🏠", label: "Home"     },
  { to: "/lesson",    emoji: "📚", label: "Lessons"  },
  { to: "/quiz",      emoji: "⚡", label: "Quiz"     },
  { to: "/chat",      emoji: "💬", label: "Practice" },
];

const LEVEL_COLORS = {
  A1: "bg-emerald-100 text-emerald-700",
  A2: "bg-teal-100 text-teal-700",
  B1: "bg-blue-100 text-blue-700",
  B2: "bg-violet-100 text-violet-700",
  C1: "bg-orange-100 text-orange-700",
  C2: "bg-rose-100 text-rose-700",
};

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const level = user?.profile?.current_level || "A1";
  const xp    = user?.profile?.total_xp || 0;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-100 flex flex-col flex-shrink-0">

        {/* Logo */}
        <div className="px-5 py-5 border-b border-gray-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center text-base">
              🇩🇪
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm leading-tight">GermanTutor</p>
              <p className="text-xs text-gray-400 leading-tight">AI-powered learning</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {nav.map(({ to, emoji, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }`
            }>
              <span className="text-base">{emoji}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User profile */}
        <div className="px-3 py-4 border-t border-gray-50">
          {/* XP mini bar */}
          <div className="px-3 mb-3">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>⭐ {xp} XP</span>
              <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium ${LEVEL_COLORS[level]}`}>
                {level}
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-400 rounded-full"
                style={{ width: `${Math.min((xp / 500) * 100, 100)}%` }} />
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-gray-50 transition-colors">
            <div className="w-8 h-8 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-indigo-700 text-sm font-bold">
                {user?.username?.[0]?.toUpperCase() || "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.username}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate("/login"); }}
            className="flex items-center gap-2 mt-2 px-3 py-2 text-xs text-gray-400 hover:text-red-500 transition-colors w-full rounded-xl hover:bg-red-50">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-hidden flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
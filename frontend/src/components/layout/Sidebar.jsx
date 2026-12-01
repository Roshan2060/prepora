import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { BookOpen, LayoutDashboard, GraduationCap, LogOut } from "lucide-react";
import { logoutUser } from "../../api/auth";

const navigation = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Subjects", path: "/subjects", icon: BookOpen },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutUser();
    } finally {
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  }

  return (
    <aside className="flex h-full min-h-screen w-64 shrink-0 flex-col border-r border-zinc-200 bg-[#FAFAF9] px-4 py-6">
      <div className="mb-10 flex items-center gap-3 px-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white"><GraduationCap size={20} /></div>
        <span className="text-xl font-semibold tracking-tight text-zinc-900">StudyAI</span>
      </div>
      <div className="mb-3 px-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Workspace</div>
      <nav className="space-y-1">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive ? "bg-indigo-50 font-medium text-indigo-700" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"}`}>
            <Icon size={18} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto border-t border-zinc-200 pt-4">
        <button type="button" onClick={handleLogout} disabled={loggingOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50">
          <LogOut size={18} />{loggingOut ? "Signing out..." : "Log out"}
        </button>
      </div>
    </aside>
  );
}

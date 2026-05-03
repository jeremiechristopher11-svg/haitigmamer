import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLang } from "../contexts/LanguageContext";
import { Button } from "./ui/button";
import { Gamepad2, LogOut, Globe, LayoutDashboard } from "lucide-react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t, lang, toggle } = useLang();
  const nav = useNavigate();

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-zinc-950/70 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
          <div className="w-9 h-9 rounded-xl bg-yellow-500 flex items-center justify-center text-black">
            <Gamepad2 size={20} strokeWidth={2.5} />
          </div>
          <span className="text-lg font-black tracking-tight">{t.brand}</span>
          <span className="text-xs text-yellow-500 font-mono">·HT</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-300">
          <Link to="/games" className="hover:text-yellow-400 transition" data-testid="nav-games">{t.nav.games}</Link>
          <a href="/#how" className="hover:text-yellow-400 transition" data-testid="nav-how">{t.nav.howItWorks}</a>
          {user && user.role && (
            <Link to={user.role === "admin" ? "/admin" : "/dashboard"} className="hover:text-yellow-400 transition" data-testid="nav-dashboard">
              {user.role === "admin" ? t.nav.admin : t.nav.dashboard}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button onClick={toggle} data-testid="lang-toggle" className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest px-3 py-2 rounded-full border border-white/10 hover:border-yellow-500/50 hover:text-yellow-400 transition">
            <Globe size={14} /> {lang === "fr" ? "FR" : "KR"}
          </button>
          {user && user.id ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => nav(user.role === "admin" ? "/admin" : "/dashboard")} data-testid="nav-quick-dashboard" className="hidden sm:inline-flex text-zinc-200 hover:text-yellow-400">
                <LayoutDashboard size={16} className="mr-1.5" /> {user.role === "admin" ? t.nav.admin : t.nav.dashboard}
              </Button>
              <Button size="sm" variant="outline" onClick={async () => { await logout(); nav("/"); }} data-testid="nav-logout" className="border-white/10 hover:border-red-500/50 hover:text-red-400">
                <LogOut size={16} />
              </Button>
            </>
          ) : (
            <>
              <Link to="/login"><Button size="sm" variant="ghost" data-testid="nav-login" className="text-zinc-200 hover:text-yellow-400">{t.nav.login}</Button></Link>
              <Link to="/register"><Button size="sm" data-testid="nav-register" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wide rounded-full">{t.nav.register}</Button></Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

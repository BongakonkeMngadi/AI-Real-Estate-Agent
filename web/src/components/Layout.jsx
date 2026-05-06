import { Link, NavLink, Outlet } from 'react-router-dom';
import { Bot, LogOut, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout, demoMode } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo_q.png" alt="EstateFlow AI" className="h-11 w-auto object-contain" />
            <div>
              <div className="text-sm font-black uppercase tracking-[0.32em] text-gold">EstateFlow</div>
              <div className="text-xs text-white/45">AI Property Sales Agent</div>
            </div>
          </Link>
          <nav className="hidden items-center gap-2 md:flex">
            <NavLink to="/dashboard" className={({ isActive }) => `rounded-full px-4 py-2 text-sm ${isActive ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}>Dashboard</NavLink>
            <NavLink to="/simulator" className={({ isActive }) => `rounded-full px-4 py-2 text-sm ${isActive ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}>Simulator</NavLink>
          </nav>
          <div className="flex items-center gap-3">
            {demoMode && <span className="hidden rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs text-gold sm:inline-flex"><Radio size={12} className="mr-1" /> demo mode</span>}
            {user ? (
              <button onClick={logout} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white/65 hover:text-white"><LogOut size={16} /> Logout</button>
            ) : (
              <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-black"><Bot size={16} /> Login</Link>
            )}
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-white/10 px-5 py-8 text-center text-xs text-white/35">
        WhatsApp in, qualified viewing out. Built for estate agencies that need speed-to-lead.
      </footer>
    </div>
  );
}

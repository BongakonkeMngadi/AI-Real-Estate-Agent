import { useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { loginWithGoogle, demoMode } = useAuth();
  const navigate = useNavigate();

  async function login() {
    await loginWithGoogle();
    navigate('/dashboard');
  }

  return (
    <section className="mx-auto flex max-w-5xl items-center justify-center px-5 py-20">
      <div className="glass w-full max-w-xl rounded-[2rem] p-8 text-center">
        <img src="/logo_q.png" alt="EstateFlow AI" className="mx-auto h-20 w-auto object-contain" />
        <h1 className="mt-6 text-4xl font-black tracking-tight">Agent dashboard login</h1>
        <p className="mt-3 text-white/55">Continue with Google to monitor leads, bookings, conversations, and escalations.</p>
        <button onClick={login} className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 font-black text-black hover:bg-gold"><LogIn size={18} /> Continue with Google</button>
        {demoMode && <div className="mt-4 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm text-gold">Firebase web credentials are not set yet, so this dashboard is running in demo mode.</div>}
      </div>
    </section>
  );
}

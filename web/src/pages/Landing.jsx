import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, MessageCircle, Sparkles, TableProperties } from 'lucide-react';

export default function Landing() {
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm text-gold">
          <Sparkles size={16} /> WhatsApp-native AI sales agent for estate agencies
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl font-black leading-[0.95] tracking-tight md:text-7xl">
          Turn property enquiries into booked viewings automatically.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-white/60">
          EstateFlow greets leads on WhatsApp, qualifies budget and area, recommends top listings, checks real calendar availability, books viewings, sends reminders, follows up, and escalates hot buyers with a clean human summary.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-4 font-black text-black hover:bg-gold">Open dashboard <ArrowRight size={18} /></Link>
          <Link to="/simulator" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-4 font-black text-white/75 hover:text-white">Test WhatsApp flow</Link>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            ['Qualify', 'Budget, area, type, bedrooms, timeline'],
            ['Match', 'Top 3 listings with image and details'],
            ['Book', 'Calendar invite, reminders, follow-up'],
          ].map(([title, body]) => (
            <div key={title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
              <div className="font-black text-gold">{title}</div>
              <div className="mt-2 text-sm text-white/50">{body}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="glass rounded-[2rem] p-5 shadow-glow">
        <div className="rounded-[1.5rem] bg-black/40 p-5">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-4">
            <MessageCircle className="text-gold" />
            <div>
              <div className="font-black">Live WhatsApp pipeline</div>
              <div className="text-xs text-white/40">Inbound lead handled in seconds</div>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="ml-auto max-w-[85%] rounded-2xl bg-emerald-500/15 p-4 text-emerald-50">Hi, I need a 3 bed townhouse in Midrand. Budget around R2.5m.</div>
            <div className="max-w-[90%] rounded-2xl bg-white/10 p-4 text-white/70">Great — I found 3 matches near Waterfall. I can book a viewing tomorrow at 12:00 or Thursday at 14:00.</div>
            <div className="grid gap-3 rounded-2xl border border-gold/20 bg-gold/10 p-4">
              <div className="flex items-center gap-2 font-black text-gold"><TableProperties size={16} /> Best match</div>
              <div>Family Townhouse Near Waterfall · R2,450,000 · 3 bed · pet friendly</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="flex items-center gap-2 font-black"><CalendarCheck size={16} className="text-gold" /> Viewing booked</div>
              <div className="mt-1 text-white/45">Calendar invite + 24hr WhatsApp reminder scheduled.</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

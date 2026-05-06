import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Flame, Home, MessageCircle } from 'lucide-react';
import LeadCard from '../components/LeadCard.jsx';
import MetricCard from '../components/MetricCard.jsx';
import PropertyCard from '../components/PropertyCard.jsx';
import { api } from '../lib/api.js';
import { formatDate } from '../utils/format.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.overview(), api.health()])
      .then(([overview, healthStatus]) => {
        setData(overview);
        setHealth(healthStatus);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="mx-auto max-w-4xl px-5 py-16 text-red-200">{error}</div>;
  if (!data) return <div className="mx-auto max-w-4xl px-5 py-16 text-white/50">Loading live estate pipeline...</div>;

  return (
    <section className="mx-auto max-w-7xl px-5 py-10">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <div className="text-sm uppercase tracking-[0.3em] text-gold">Control room</div>
          <h1 className="mt-3 text-4xl font-black md:text-5xl">AI sales pipeline</h1>
          <p className="mt-3 max-w-2xl text-white/55">Monitor WhatsApp leads, matched listings, calendar bookings, CRM status, and handoffs to your human agents.</p>
        </div>
        <Link to="/simulator" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-black text-black hover:bg-gold"><MessageCircle size={18} /> Simulate lead</Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-4">
        <MetricCard label="Total leads" value={data.metrics.leads} detail="WhatsApp + manual" icon={MessageCircle} />
        <MetricCard label="Hot leads" value={data.metrics.hotLeads} detail="Auto-escalated" icon={Flame} />
        <MetricCard label="Bookings" value={data.metrics.bookings} detail="Calendar-backed" icon={CalendarCheck} />
        <MetricCard label="Listings" value={data.metrics.listings} detail="Supabase/API inventory" icon={Home} />
      </div>

      {health && (
        <div className="mt-6 grid gap-3 rounded-[1.5rem] border border-white/10 bg-black/25 p-4 text-xs text-white/45 md:grid-cols-5">
          <span>AI: {health.ai}</span>
          <span>Firebase: {health.firebase}</span>
          <span>Supabase: {health.supabase}</span>
          <span>Twilio: {health.twilio}</span>
          <span>Google: {health.google}</span>
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-black">Active leads</h2>
            <span className="text-sm text-white/40">Realtime-ready</span>
          </div>
          <div className="grid gap-4">
            {data.leads.map((lead) => <LeadCard key={lead.id} lead={lead} />)}
          </div>
        </div>
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-black">Bookings</h2>
            <span className="text-sm text-white/40">Reminder actions available inside lead view</span>
          </div>
          <div className="glass rounded-[1.5rem] p-5">
            <div className="space-y-3">
              {data.bookings.map((booking) => (
                <div key={booking.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="font-black">{formatDate(booking.startsAt)}</div>
                  <div className="mt-1 text-sm text-white/45">Lead: {booking.leadId} · Status: {booking.status}</div>
                </div>
              ))}
            </div>
          </div>
          <h2 className="mb-4 mt-8 text-2xl font-black">Listing inventory</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {data.properties.slice(0, 4).map((property) => <PropertyCard key={property.id} property={property} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

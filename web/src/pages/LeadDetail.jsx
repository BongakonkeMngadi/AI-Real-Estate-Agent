import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, MessageCircle, RefreshCw, Send, UserCheck } from 'lucide-react';
import PropertyCard from '../components/PropertyCard.jsx';
import { api } from '../lib/api.js';
import { formatCurrency, formatDate, temperatureClass } from '../utils/format.js';

export default function LeadDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const detail = await api.getLead(id);
    setData(detail);
    setSelectedProperty(detail.matches[0]?.id || '');
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
    api.slots().then((res) => setSlots(res.slots)).catch(() => null);
  }, [id]);

  async function bookViewing() {
    const slot = slots.find((item) => item.startsAt === selectedSlot) || slots[0];
    if (!slot || !selectedProperty) return;
    setStatus('Booking viewing...');
    await api.bookViewing({ leadId: id, propertyId: selectedProperty, startsAt: slot.startsAt, endsAt: slot.endsAt });
    setStatus('Viewing booked and WhatsApp confirmation sent.');
    await load();
  }

  async function bookingAction(bookingId, action) {
    setStatus('Running workflow...');
    if (action === 'reminder') await api.sendReminder(bookingId);
    if (action === 'no-show') await api.markNoShow(bookingId);
    if (action === 'follow-up') await api.followUp(bookingId);
    setStatus('Workflow completed.');
    await load();
  }

  if (error) return <div className="mx-auto max-w-4xl px-5 py-16 text-red-200">{error}</div>;
  if (!data) return <div className="mx-auto max-w-4xl px-5 py-16 text-white/50">Loading lead...</div>;

  const { lead, conversation, matches, bookings } = data;

  return (
    <section className="mx-auto max-w-7xl px-5 py-10">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/45 hover:text-white"><ArrowLeft size={16} /> Back to dashboard</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="space-y-5">
          <div className="glass rounded-[2rem] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black">{lead.name || 'WhatsApp Lead'}</h1>
                <p className="mt-2 text-white/45">{lead.phone}</p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs uppercase ${temperatureClass(lead.temperature)}`}>{lead.temperature}</span>
            </div>
            <div className="mt-6 grid gap-3 text-sm">
              <Info label="Budget" value={lead.budget ? formatCurrency(lead.budget) : 'Unknown'} />
              <Info label="Area" value={lead.area || 'Unknown'} />
              <Info label="Property type" value={lead.propertyType || 'Unknown'} />
              <Info label="Bedrooms" value={lead.bedrooms || 'Unknown'} />
              <Info label="Timeline" value={lead.timeline || 'Unknown'} />
              <Info label="Status" value={lead.status || 'new'} />
            </div>
            <div className="mt-6 rounded-2xl bg-black/25 p-4 text-sm text-white/60">{lead.summary || 'No summary yet.'}</div>
          </div>

          <div className="glass rounded-[2rem] p-6">
            <h2 className="flex items-center gap-2 text-xl font-black"><CalendarPlus className="text-gold" /> Book viewing</h2>
            <label className="mt-5 block text-sm text-white/45">Property</label>
            <select className="input mt-2" value={selectedProperty} onChange={(event) => setSelectedProperty(event.target.value)}>
              {matches.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}
            </select>
            <label className="mt-4 block text-sm text-white/45">Available slot</label>
            <select className="input mt-2" value={selectedSlot} onChange={(event) => setSelectedSlot(event.target.value)}>
              <option value="">Use first available</option>
              {slots.map((slot) => <option key={slot.startsAt} value={slot.startsAt}>{slot.label}</option>)}
            </select>
            <button onClick={bookViewing} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 font-black text-black hover:bg-gold"><Send size={16} /> Book + notify lead</button>
            {status && <div className="mt-4 rounded-2xl border border-gold/25 bg-gold/10 p-3 text-sm text-gold">{status}</div>}
          </div>
        </aside>

        <div className="space-y-8">
          <div>
            <h2 className="mb-4 text-2xl font-black">Top matching listings</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {matches.map((property) => <PropertyCard key={property.id} property={property} />)}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass rounded-[2rem] p-6">
              <h2 className="flex items-center gap-2 text-2xl font-black"><MessageCircle className="text-gold" /> Conversation</h2>
              <div className="mt-5 max-h-[32rem] space-y-3 overflow-auto pr-1">
                {conversation.map((message) => (
                  <div key={message.id} className={`rounded-2xl p-4 text-sm ${message.direction === 'outbound' ? 'ml-8 bg-gold/10 text-gold' : 'mr-8 bg-white/10 text-white/70'}`}>
                    <div className="mb-1 text-[10px] uppercase tracking-[0.2em] text-white/35">{message.direction} · {formatDate(message.createdAt)}</div>
                    {message.body}
                  </div>
                ))}
              </div>
            </div>

            <div className="glass rounded-[2rem] p-6">
              <h2 className="flex items-center gap-2 text-2xl font-black"><UserCheck className="text-gold" /> Booking workflows</h2>
              <div className="mt-5 space-y-3">
                {bookings.length === 0 && <div className="rounded-2xl bg-black/25 p-4 text-sm text-white/45">No viewing booked yet.</div>}
                {bookings.map((booking) => (
                  <div key={booking.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <div className="font-black">{formatDate(booking.startsAt)}</div>
                    <div className="mt-1 text-sm text-white/45">Status: {booking.status}</div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => bookingAction(booking.id, 'reminder')} className="rounded-full border border-white/10 px-3 py-2 text-xs text-white/65 hover:text-white">24hr reminder</button>
                      <button onClick={() => bookingAction(booking.id, 'no-show')} className="rounded-full border border-white/10 px-3 py-2 text-xs text-white/65 hover:text-white"><RefreshCw size={12} className="mr-1 inline" /> No-show reschedule</button>
                      <button onClick={() => bookingAction(booking.id, 'follow-up')} className="rounded-full border border-white/10 px-3 py-2 text-xs text-white/65 hover:text-white">Post-view follow-up</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Info({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-black/25 px-4 py-3">
      <span className="text-white/40">{label}</span>
      <span className="font-bold text-white/80">{value}</span>
    </div>
  );
}

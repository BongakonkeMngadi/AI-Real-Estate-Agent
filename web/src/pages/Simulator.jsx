import { useState } from 'react';
import { Bot, MessageCircle, Send } from 'lucide-react';
import PropertyCard from '../components/PropertyCard.jsx';
import { api } from '../lib/api.js';

const examples = [
  'Hi, I need a 2 bedroom apartment in Sandton. Budget is R2.2m and I want to view this week.',
  'Looking for a family townhouse in Midrand near Waterfall, around R2.5m.',
  'I am pre-approved and need a 4 bedroom house in Fourways ASAP.',
];

export default function Simulator() {
  const [from, setFrom] = useState('whatsapp:+27820000000');
  const [body, setBody] = useState(examples[0]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.simulateMessage({ from, body });
      setResult(response);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-5 py-10">
      <div className="max-w-3xl">
        <div className="text-sm uppercase tracking-[0.3em] text-gold">Test bench</div>
        <h1 className="mt-3 text-4xl font-black md:text-5xl">WhatsApp lead simulator</h1>
        <p className="mt-3 text-white/55">Use this before Twilio is connected. It calls the same agent workflow as the real `/api/whatsapp/webhook` endpoint.</p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
        <form onSubmit={submit} className="glass rounded-[2rem] p-6">
          <label className="text-sm text-white/45">From</label>
          <input className="input mt-2" value={from} onChange={(event) => setFrom(event.target.value)} />
          <label className="mt-5 block text-sm text-white/45">Inbound WhatsApp message</label>
          <textarea className="input mt-2 min-h-40" value={body} onChange={(event) => setBody(event.target.value)} />
          <div className="mt-4 flex flex-wrap gap-2">
            {examples.map((example) => <button type="button" key={example} onClick={() => setBody(example)} className="rounded-full border border-white/10 px-3 py-2 text-xs text-white/50 hover:text-white">Use example</button>)}
          </div>
          <button disabled={loading} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-4 font-black text-black hover:bg-gold disabled:opacity-50"><Send size={18} /> {loading ? 'Agent thinking...' : 'Send to agent'}</button>
          {error && <div className="mt-4 rounded-2xl border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-100">{error}</div>}
        </form>

        <div className="space-y-6">
          <div className="glass rounded-[2rem] p-6">
            <h2 className="flex items-center gap-2 text-2xl font-black"><Bot className="text-gold" /> Agent response</h2>
            {!result && <div className="mt-5 rounded-2xl bg-black/25 p-5 text-white/45">Send a message to see qualification, matching, CRM logging, and WhatsApp reply behavior.</div>}
            {result && (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-gold/10 p-5 text-gold whitespace-pre-wrap">{result.reply}</div>
                <div className="grid gap-3 text-sm md:grid-cols-3">
                  <Stat label="Lead" value={result.lead.name} />
                  <Stat label="Temperature" value={result.lead.temperature} />
                  <Stat label="Next action" value={result.qualification.nextAction} />
                </div>
              </div>
            )}
          </div>

          {result?.matches?.length > 0 && (
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-2xl font-black"><MessageCircle className="text-gold" /> Listings sent</h2>
              <div className="grid gap-4 md:grid-cols-3">
                {result.matches.map((property) => <PropertyCard key={property.id} property={property} />)}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-black/25 p-4">
      <div className="text-white/35">{label}</div>
      <div className="mt-1 font-black capitalize">{value || 'Unknown'}</div>
    </div>
  );
}

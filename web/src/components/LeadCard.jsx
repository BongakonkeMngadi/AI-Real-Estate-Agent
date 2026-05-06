import { Link } from 'react-router-dom';
import { ArrowRight, Flame, MapPin } from 'lucide-react';
import { formatCurrency, temperatureClass } from '../utils/format.js';

export default function LeadCard({ lead }) {
  return (
    <Link to={`/leads/${lead.id}`} className="glass block rounded-[1.5rem] p-5 transition hover:-translate-y-1 hover:border-gold/30">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-black">{lead.name || 'WhatsApp Lead'}</h3>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase ${temperatureClass(lead.temperature)}`}><Flame size={10} className="mr-1 inline" />{lead.temperature}</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm text-white/45"><MapPin size={14} /> {lead.area || 'Area unknown'} · {lead.propertyType || 'type unknown'}</div>
        </div>
        <ArrowRight className="text-white/30" size={18} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl bg-black/25 p-3"><div className="text-white/35">Budget</div><div className="font-bold">{lead.budget ? formatCurrency(lead.budget) : 'Unknown'}</div></div>
        <div className="rounded-2xl bg-black/25 p-3"><div className="text-white/35">Timeline</div><div className="font-bold">{lead.timeline || 'Qualify'}</div></div>
      </div>
      <p className="mt-4 line-clamp-2 text-sm text-white/55">{lead.summary || lead.lastMessage || 'No summary yet.'}</p>
    </Link>
  );
}

import { BedDouble, Bath, Car, ExternalLink } from 'lucide-react';
import { formatCurrency } from '../utils/format.js';

export default function PropertyCard({ property }) {
  return (
    <article className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-white/[0.04]">
      <img src={property.imageUrl} alt={property.title} className="h-44 w-full object-cover" />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-black leading-tight">{property.title}</h3>
            <div className="mt-1 text-sm text-gold">{formatCurrency(property.price)}</div>
          </div>
          {property.matchScore !== undefined && <span className="rounded-full bg-gold px-2 py-1 text-xs font-black text-black">{property.matchScore}%</span>}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-white/55">
          <span className="inline-flex items-center gap-1"><BedDouble size={14} /> {property.bedrooms}</span>
          <span className="inline-flex items-center gap-1"><Bath size={14} /> {property.bathrooms}</span>
          <span className="inline-flex items-center gap-1"><Car size={14} /> {property.parking}</span>
        </div>
        <p className="mt-4 text-sm text-white/55">{property.description}</p>
        <a href={property.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-gold hover:text-white"><ExternalLink size={14} /> View listing</a>
      </div>
    </article>
  );
}

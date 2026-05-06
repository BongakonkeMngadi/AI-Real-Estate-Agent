export default function MetricCard({ label, value, detail, icon: Icon }) {
  return (
    <div className="glass rounded-[1.5rem] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm text-white/45">{label}</div>
          <div className="mt-2 text-3xl font-black">{value}</div>
          {detail && <div className="mt-2 text-xs text-white/40">{detail}</div>}
        </div>
        {Icon && <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gold/10 text-gold"><Icon size={20} /></div>}
      </div>
    </div>
  );
}

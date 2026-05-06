export function formatCurrency(value) {
  return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' });
}

export function temperatureClass(value) {
  if (value === 'hot') return 'border-ember/50 bg-ember/15 text-orange-100';
  if (value === 'cold') return 'border-white/10 bg-white/5 text-white/55';
  return 'border-gold/40 bg-gold/10 text-gold';
}

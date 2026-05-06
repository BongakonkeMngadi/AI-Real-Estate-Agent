function normalize(text = '') {
  return String(text).trim().toLowerCase();
}

function parseBudget(value) {
  if (!value) return null;
  if (typeof value === 'number') return value;
  const text = String(value).toLowerCase().replace(/,/g, '').replace(/r/g, '').trim();
  const num = Number.parseFloat(text);
  if (!Number.isFinite(num)) return null;
  if (text.includes('m')) return Math.round(num * 1000000);
  if (text.includes('k')) return Math.round(num * 1000);
  return Math.round(num);
}

export function scoreProperty(property, lead = {}) {
  let score = 0;
  const area = normalize(lead.area);
  const type = normalize(lead.propertyType);
  const budget = parseBudget(lead.budget);
  const desiredBedrooms = Number(lead.bedrooms || 0);

  if (area && normalize(property.area).includes(area)) score += 35;
  if (type && normalize(property.propertyType).includes(type)) score += 25;
  if (budget && property.price <= budget) score += 25;
  if (budget && property.price > budget) score -= Math.min(20, Math.round(((property.price - budget) / budget) * 100));
  if (desiredBedrooms && Number(property.bedrooms) === desiredBedrooms) score += 25;
  if (desiredBedrooms && Number(property.bedrooms) > desiredBedrooms) score += 5;
  if (desiredBedrooms && Number(property.bedrooms) < desiredBedrooms) score -= 20;
  if (normalize(lead.timeline).includes('now') || normalize(lead.timeline).includes('30')) score += 5;

  return score;
}

export function topMatches(properties, lead, limit = 3) {
  return properties
    .map((property) => ({ ...property, matchScore: scoreProperty(property, lead) }))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

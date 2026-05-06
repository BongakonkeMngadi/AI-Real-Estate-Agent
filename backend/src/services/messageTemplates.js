export function formatCurrency(value) {
  return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(Number(value || 0));
}

export function listingsMessage(matches) {
  if (!matches?.length) return `I see what you're after — unfortunately I don't have a strong match in my current listings right now. I'm flagging this with the team and will keep an eye out for close alternatives.`;
  const count = matches.length;
  const intro = count === 1
    ? `I found one property that fits what you're looking for:`
    : `I found ${count} properties that match your criteria — here are the top picks:`;
  const listings = matches.map((item, index) => `${index + 1}. *${item.title}*\n   ${formatCurrency(item.price)} · ${item.bedrooms} bed · ${item.bathrooms} bath · ${item.area}\n   ${item.description}\n   ${item.url}`).join('\n\n');
  const outro = count === 1
    ? `\n\nInterested? I can check viewing availability right away.`
    : `\n\nAny of these catch your eye? Let me know and I'll check the diary for viewing slots.`;
  return `${intro}\n\n${listings}${outro}`;
}

export function slotsMessage(slots) {
  if (!slots?.length) return `The diary is looking tight right now — let me check with the team for the next available slots and get back to you.`;
  return `Here are the next available viewing slots:\n${slots.map((slot, index) => `${index + 1}. ${slot.label}`).join('\n')}\n\nWhich works for you? Just reply 1, 2, or 3.`;
}

export function bookingMessage(property, slot) {
  return `All set — I've booked your viewing for ${property.title} on ${slot.label}.`;
}

export function followUpMessage(calculation, preApprovalUrl = 'https://example.com/pre-approval') {
  return `Hope the viewing went well! A rough bond estimate on this would be around ${formatCurrency(calculation.monthlyPayment)}/month over ${calculation.years} years at ${calculation.annualRate}%. If you want to get pre-approved, you can start here: ${preApprovalUrl}`;
}

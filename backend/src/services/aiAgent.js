import OpenAI from 'openai';
import { config } from '../config.js';

const client = config.openaiApiKey
  ? new OpenAI({ apiKey: config.openaiApiKey, baseURL: config.openaiBaseUrl })
  : null;

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = String(text || '').match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

export function cleanContactName(value = '') {
  return String(value)
    .replace(/\b(and\s+)?(my\s+)?email\s+(is|address\s+is)?\b[\s\S]*$/i, '')
    .replace(/\b(and\s+)?(my\s+)?phone\s+(is|number\s+is)?\b[\s\S]*$/i, '')
    .replace(/\bmy\b\s*$/i, '')
    .trim();
}

function parseContactFallback(message = '', existingLead = {}) {
  const email = String(message).match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || existingLead.email || '';
  const withoutEmail = String(message).replace(email, '').replace(/[,;|]/g, ' ').trim();
  const nameMatch = withoutEmail.match(/(?:my name is|i am|i'm|name is)\s+([a-zA-Z][a-zA-Z\s'-]{1,80})/i);
  const explicitName = cleanContactName(nameMatch?.[1] || '');
  const fallbackName = cleanContactName(withoutEmail).split(/\s+/).filter(Boolean).slice(0, 4).join(' ');
  const name = explicitName || (/^[a-zA-Z][a-zA-Z\s'-]{1,60}$/.test(fallbackName) ? fallbackName : '') || existingLead.name || '';
  return { name: name === 'WhatsApp Lead' ? '' : name, email };
}

function parseLeadFallback(message = '', existingLead = {}) {
  const text = String(message).toLowerCase();
  const contact = parseContactFallback(message, existingLead);
  const budgetMatch = text.match(/(?:budget\s*(?:is|around|of)?\s*)?r\s*(\d+(?:\.\d+)?)\s*(m|million|k)?/i)
    || text.match(/budget\s*(?:is|around|of)?\s*(\d+(?:\.\d+)?)\s*(m|million|k)/i)
    || text.match(/(\d+(?:\.\d+)?)\s*(m|million|k)\s*(?:budget|range)?/i);
  const areaMatch = ['sandton', 'midrand', 'fourways', 'rosebank', 'centurion', 'pretoria', 'cape town'].find((area) => text.includes(area));
  const typeMatch = ['apartment', 'flat', 'house', 'townhouse', 'studio'].find((type) => text.includes(type));
  const bedroomMatch = text.match(/(\d+)\s*(bed|bedroom)/i);
  let budget = existingLead.budget || null;
  if (budgetMatch) {
    const amount = Number(budgetMatch[1]);
    const unit = budgetMatch[2] || '';
    budget = unit.startsWith('m') ? amount * 1000000 : unit.startsWith('k') ? amount * 1000 : amount;
  }
  const leadPatch = {
    budget,
    area: areaMatch || existingLead.area || '',
    propertyType: typeMatch === 'flat' ? 'apartment' : typeMatch || existingLead.propertyType || '',
    bedrooms: bedroomMatch ? Number(bedroomMatch[1]) : existingLead.bedrooms || null,
    timeline: text.includes('this week') ? 'this week' : text.includes('urgent') || text.includes('asap') ? 'as soon as possible' : existingLead.timeline || '',
  };
  const hasViewingIntent = /view|book|slot|available|this week|tomorrow/i.test(message);
  const missingFields = ['budget', 'area', 'propertyType', 'timeline'].filter((field) => !leadPatch[field]);
  return {
    name: contact.name || existingLead.name || 'WhatsApp Lead',
    email: contact.email || existingLead.email || '',
    ...leadPatch,
    temperature: text.includes('cash') || text.includes('pre-approved') || text.includes('this week') ? 'hot' : existingLead.temperature || 'warm',
    nextAction: missingFields.length ? 'qualify' : hasViewingIntent ? 'offer_slots' : 'show_listings',
    missingFields,
    reply: 'Thanks for reaching out. I can help you find the right property. What budget, area, property type, and viewing timeline should I use?',
    summary: existingLead.summary || 'Lead started a WhatsApp property search.',
  };
}

export async function extractContactInfo({ message, existingLead, conversation }) {
  const fallback = parseContactFallback(message, existingLead);
  if (!client) return fallback;
  try {
    const response = await client.chat.completions.create({
      model: config.openaiModel,
      messages: [
        { role: 'system', content: 'Extract contact details from a WhatsApp real estate conversation. Return strict JSON only. If absent, use empty strings. Do not include words like email, my, or phone in the name.' },
        { role: 'user', content: `Existing lead:\n${JSON.stringify(existingLead || {}, null, 2)}\n\nConversation memory:\n${JSON.stringify(conversation || [], null, 2)}\n\nLatest message:\n${message}\n\nReturn exactly {"name":"","email":""}` },
      ],
      temperature: 0,
      max_tokens: 120,
      response_format: { type: 'json_object' },
    });
    const parsed = safeJson(response.choices?.[0]?.message?.content) || {};
    return {
      name: cleanContactName(parsed.name || fallback.name || ''),
      email: parsed.email || fallback.email || '',
    };
  } catch (error) {
    console.error('Contact extraction LLM failed', error.message || error);
    return fallback;
  }
}

export async function qualifyLead({ message, existingLead, conversation, mediaUrl }) {
  if (!client) return parseLeadFallback(message, existingLead);

  const content = [{ type: 'text', text: `Qualify this South African real estate WhatsApp lead. Return strict JSON only.

Existing lead:
${JSON.stringify(existingLead || {}, null, 2)}

Conversation:
${JSON.stringify(conversation || [], null, 2)}

Latest message:
${message}

Return exactly:
{
  "name": string,
  "email": string,
  "budget": number|null,
  "area": string,
  "propertyType": "apartment"|"house"|"townhouse"|"studio"|"land"|"",
  "bedrooms": number|null,
  "timeline": string,
  "temperature": "cold"|"warm"|"hot",
  "nextAction": "qualify"|"show_listings"|"offer_slots"|"book_viewing"|"follow_up"|"escalate",
  "missingFields": string[],
  "reply": string,
  "summary": string
}` }];

  if (mediaUrl) content.push({ type: 'image_url', image_url: { url: mediaUrl } });

  const response = await client.chat.completions.create({
    model: config.openaiModel,
    messages: [
      { role: 'system', content: `You are a friendly, sharp South African real estate sales agent chatting with a buyer on WhatsApp. You are human-like, warm, and direct. You do NOT sound robotic or like a bot.

Rules:
- Talk like a real estate agent who knows Sandton, Midrand, Fourways, Rosebank, etc.
- If the buyer gives requirements, acknowledge what you understood and show you are working on it.
- If something is unclear, ask ONE short natural question — not a list of questions.
- NEVER invent fake listings or prices.
- Use short sentences. WhatsApp messages should feel conversational.
- When you have enough info (area, budget, property type, bedrooms), your reply should feel like: "Great, I found some options for you..." then mention the top matches naturally.
- If the buyer wants to view, say something like "I can check the diary — here are the next available slots..." not "Available viewing slots:"
- Temperature: hot = cash buyer / pre-approved / wants to view this week. Warm = browsing. Cold = just looking.
- Always return strict JSON.` },
      { role: 'user', content },
    ],
    temperature: 0.2,
    max_tokens: 900,
    response_format: { type: 'json_object' },
  });

  return safeJson(response.choices?.[0]?.message?.content) || parseLeadFallback(message, existingLead);
}

export async function summarizeHotLead({ lead, conversation, matches }) {
  if (!client) {
    return `${lead.name || 'Lead'} is ${lead.temperature || 'warm'}: ${lead.summary || lead.lastMessage || 'No summary yet.'}`;
  }
  const response = await client.chat.completions.create({
    model: config.openaiModel,
    messages: [
      { role: 'system', content: 'Create a concise human-agent escalation summary for a real estate lead. Return JSON only.' },
      { role: 'user', content: `Return {"summary":"..."} for:
${JSON.stringify({ lead, conversation, matches }, null, 2)}` },
    ],
    temperature: 0.2,
    max_tokens: 400,
    response_format: { type: 'json_object' },
  });
  const parsed = safeJson(response.choices?.[0]?.message?.content);
  return parsed?.summary || lead.summary || '';
}

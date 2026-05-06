import { supabase, hasSupabaseConfig } from './supabaseClient.js';
import { demoBookings, demoConversations, demoLeads, demoProperties } from './demoData.js';
import { createId, nowIso } from '../utils/ids.js';

const memory = {
  leads: [...demoLeads],
  conversations: [...demoConversations],
  bookings: [...demoBookings],
  properties: [...demoProperties],
};

function fromDb(row = {}) {
  return {
    ...row,
    leadId: row.lead_id ?? row.leadId,
    propertyId: row.property_id ?? row.propertyId,
    propertyType: row.property_type ?? row.propertyType,
    lastOfferedSlots: row.last_offered_slots ?? row.lastOfferedSlots,
    lastMatchedPropertyIds: row.last_matched_property_ids ?? row.lastMatchedPropertyIds,
    selectedSlot: row.selected_slot ?? row.selectedSlot,
    pendingPropertyId: row.pending_property_id ?? row.pendingPropertyId,
    lastMessage: row.last_message ?? row.lastMessage,
    mediaUrl: row.media_url ?? row.mediaUrl,
    imageUrl: row.image_url ?? row.imageUrl,
    calendarEventId: row.calendar_event_id ?? row.calendarEventId,
    followUpAt: row.follow_up_at ?? row.followUpAt,
    startsAt: row.starts_at ?? row.startsAt,
    endsAt: row.ends_at ?? row.endsAt,
    createdAt: row.created_at ?? row.createdAt,
    updatedAt: row.updated_at ?? row.updatedAt,
  };
}

function toDb(item = {}) {
  const row = { ...item };
  const pairs = {
    leadId: 'lead_id',
    propertyId: 'property_id',
    propertyType: 'property_type',
    lastOfferedSlots: 'last_offered_slots',
    lastMatchedPropertyIds: 'last_matched_property_ids',
    selectedSlot: 'selected_slot',
    pendingPropertyId: 'pending_property_id',
    lastMessage: 'last_message',
    mediaUrl: 'media_url',
    imageUrl: 'image_url',
    calendarEventId: 'calendar_event_id',
    followUpAt: 'follow_up_at',
    startsAt: 'starts_at',
    endsAt: 'ends_at',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  };
  Object.entries(pairs).forEach(([camel, snake]) => {
    if (row[camel] !== undefined) {
      row[snake] = row[camel];
      delete row[camel];
    }
  });
  return row;
}

async function list(table, fallback, order = 'created_at') {
  if (!hasSupabaseConfig) return [...fallback];
  const query = supabase.from(table).select('*');
  if (order) query.order(order, { ascending: false });
  const { data, error } = await query;
  if (error) throw error;
  return data.map(fromDb);
}

async function insert(table, item, fallback) {
  if (!hasSupabaseConfig) {
    fallback.unshift(item);
    return item;
  }
  const { data, error } = await supabase.from(table).insert(toDb(item)).select('*').single();
  if (error) throw error;
  return fromDb(data);
}

async function update(table, id, patch, fallback) {
  if (!hasSupabaseConfig) {
    const index = fallback.findIndex((item) => item.id === id);
    if (index === -1) return null;
    fallback[index] = { ...fallback[index], ...patch, updatedAt: nowIso() };
    return fallback[index];
  }
  const { data, error } = await supabase.from(table).update(toDb(patch)).eq('id', id).select('*').single();
  if (error) throw error;
  return fromDb(data);
}

export const repository = {
  async listLeads() {
    return list('leads', memory.leads);
  },

  async getLead(id) {
    const leads = await this.listLeads();
    return leads.find((lead) => lead.id === id) || null;
  },

  async findLeadByPhone(phone) {
    if (!hasSupabaseConfig) return memory.leads.find((lead) => lead.phone === phone) || null;
    const { data, error } = await supabase.from('leads').select('*').eq('phone', phone).maybeSingle();
    if (error) throw error;
    return data ? fromDb(data) : null;
  },

  async createLead(payload) {
    const lead = {
      id: createId('lead'),
      name: payload.name || 'WhatsApp Lead',
      phone: payload.phone || '',
      email: payload.email || '',
      budget: payload.budget || null,
      area: payload.area || '',
      propertyType: payload.propertyType || '',
      bedrooms: payload.bedrooms || null,
      timeline: payload.timeline || '',
      status: payload.status || 'new',
      stage: payload.stage || 'new_lead',
      lastOfferedSlots: payload.lastOfferedSlots || [],
      lastMatchedPropertyIds: payload.lastMatchedPropertyIds || [],
      selectedSlot: payload.selectedSlot || null,
      pendingPropertyId: payload.pendingPropertyId || '',
      temperature: payload.temperature || 'warm',
      lastMessage: payload.lastMessage || '',
      summary: payload.summary || '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    return insert('leads', lead, memory.leads);
  },

  async updateLead(id, patch) {
    return update('leads', id, { ...patch, updatedAt: nowIso() }, memory.leads);
  },

  async listConversations(leadId) {
    const rows = await list('conversations', memory.conversations);
    return rows.filter((row) => !leadId || row.leadId === leadId).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  },

  async addConversation(payload) {
    const item = {
      id: createId('msg'),
      leadId: payload.leadId,
      direction: payload.direction || 'inbound',
      channel: payload.channel || 'whatsapp',
      body: payload.body || '',
      mediaUrl: payload.mediaUrl || '',
      createdAt: nowIso(),
    };
    return insert('conversations', item, memory.conversations);
  },

  async listProperties() {
    const rows = await list('properties', memory.properties);
    return rows.length ? rows : [...demoProperties];
  },

  async upsertProperty(payload) {
    const existing = memory.properties.find((item) => item.id === payload.id);
    if (!hasSupabaseConfig && existing) Object.assign(existing, payload);
    if (!hasSupabaseConfig && existing) return existing;
    const item = { id: payload.id || createId('prop'), ...payload, updatedAt: nowIso() };
    if (!hasSupabaseConfig) {
      memory.properties.unshift(item);
      return item;
    }
    const { data, error } = await supabase.from('properties').upsert(toDb(item)).select('*').single();
    if (error) throw error;
    return fromDb(data);
  },

  async listBookings() {
    return list('bookings', memory.bookings);
  },

  async createBooking(payload) {
    const item = {
      id: createId('booking'),
      leadId: payload.leadId,
      propertyId: payload.propertyId,
      startsAt: payload.startsAt,
      endsAt: payload.endsAt,
      status: payload.status || 'confirmed',
      calendarEventId: payload.calendarEventId || '',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    return insert('bookings', item, memory.bookings);
  },

  async updateBooking(id, patch) {
    return update('bookings', id, { ...patch, updatedAt: nowIso() }, memory.bookings);
  },

  async getGoogleTokens() {
    if (!hasSupabaseConfig) return memory.googleTokens || null;
    const { data, error } = await supabase.from('google_tokens').select('*').limit(1).maybeSingle();
    if (error) throw error;
    return data ? fromDb(data) : null;
  },

  async upsertGoogleTokens({ tokens, email }) {
    const item = { id: 'gtok_1', access_token: tokens.access_token, refresh_token: tokens.refresh_token || '', expiry_date: tokens.expiry_date || null, email, updated_at: nowIso() };
    if (!hasSupabaseConfig) {
      memory.googleTokens = item;
      return item;
    }
    const { data, error } = await supabase.from('google_tokens').upsert(item).select('*').single();
    if (error) throw error;
    return fromDb(data);
  },

  async deleteGoogleTokens() {
    if (!hasSupabaseConfig) {
      delete memory.googleTokens;
      return;
    }
    await supabase.from('google_tokens').delete().neq('id', '');
  },
};

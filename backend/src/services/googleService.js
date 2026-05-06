import { config } from '../config.js';
import { addDays, addHours } from '../utils/ids.js';
import { repository } from '../data/repository.js';

const scopes = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/spreadsheets',
];

const hasGoogleConfig = Boolean(config.google.clientEmail && config.google.privateKey);
let googleApi = null;

async function getGoogle() {
  if (!hasGoogleConfig) return null;
  if (!googleApi) {
    const mod = await import('googleapis');
    googleApi = mod.google;
  }
  return googleApi;
}

async function getAuth() {
  if (!hasGoogleConfig) return null;
  const google = await getGoogle();
  return new google.auth.JWT({
    email: config.google.clientEmail,
    key: config.google.privateKey,
    scopes,
  });
}

async function getOAuth2Auth() {
  const tokens = await repository.getGoogleTokens();
  if (!tokens?.access_token) return null;
  const google = await getGoogle();
  const oauth2 = new google.auth.OAuth2(config.google.oauthClientId, config.google.oauthClientSecret, config.google.oauthRedirectUri);
  oauth2.setCredentials({ access_token: tokens.access_token, refresh_token: tokens.refresh_token, expiry_date: tokens.expiry_date });
  oauth2.on('tokens', (newTokens) => {
    repository.upsertGoogleTokens({ tokens: { ...tokens, ...newTokens }, email: config.google.gmailFrom || 'agent' }).catch(() => {});
  });
  return oauth2;
}

export async function getAvailableSlots(days = 5) {
  console.log('[Google Tool] calendar.freebusy.start', { days, configured: hasGoogleConfig });
  const now = new Date();
  const makeFallback = (startDay, count) => [1, 2, 3].slice(0, count).map((day, index) => {
    const start = addDays(now, startDay + day - 1);
    start.setHours(10 + index * 2, 0, 0, 0);
    return {
      startsAt: start.toISOString(),
      endsAt: addHours(start, 1).toISOString(),
      label: start.toLocaleString('en-ZA', { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Africa/Johannesburg' }),
    };
  });
  const fallback = makeFallback(1, 3);
  const auth = await getAuth();
  if (!auth) {
    console.log('[Google Tool] calendar.freebusy.fallback', { slots: fallback.length });
    return fallback;
  }

  const google = await getGoogle();
  const calendar = google.calendar({ version: 'v3', auth });
  const timeMin = now.toISOString();
  const timeMax = addDays(now, days).toISOString();
  const { data } = await calendar.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      items: [{ id: config.google.calendarId }],
    },
  });
  const busy = data.calendars?.[config.google.calendarId]?.busy || [];
  let slots = fallback.filter((slot) => !busy.some((item) => new Date(slot.startsAt) < new Date(item.end) && new Date(slot.endsAt) > new Date(item.start)));
  if (slots.length < 2) {
    const extendedFallback = makeFallback(4, 3);
    const extendedBusy = busy;
    const extraSlots = extendedFallback.filter((slot) => !extendedBusy.some((item) => new Date(slot.startsAt) < new Date(item.end) && new Date(slot.endsAt) > new Date(item.start)));
    slots = [...slots, ...extraSlots].slice(0, 3);
    console.log('[Google Tool] calendar.freebusy.extended', { originalSlots: fallback.length, extraSlots: extraSlots.length, total: slots.length });
  }
  console.log('[Google Tool] calendar.freebusy.done', { busy: busy.length, slots: slots.length });
  return slots;
}

export async function bookViewing({ lead, property, startsAt, endsAt }) {
  console.log('[Google Tool] calendar.insert.start', { calendarId: config.google.calendarId, lead: lead.phone, propertyId: property.id });
  const auth = await getAuth();
  if (!auth) {
    console.log('[Google Tool] calendar.insert.fallback', { propertyId: property.id });
    return { id: 'demo_calendar_event', htmlLink: '', demo: true };
  }
  const google = await getGoogle();
  const calendar = google.calendar({ version: 'v3', auth });
  const attendees = config.google.inviteAttendees ? [lead.email].filter(Boolean).map((email) => ({ email })) : [];
  const sendUpdates = attendees.length ? 'all' : 'none';
  const { data } = await calendar.events.insert({
    calendarId: config.google.calendarId,
    sendUpdates,
    requestBody: {
      summary: `Viewing: ${property.title}`,
      description: `Lead: ${lead.name || lead.phone}\nPhone: ${lead.phone}\nEmail: ${lead.email || 'not provided'}\nProperty: ${property.url || property.title}`,
      start: { dateTime: startsAt, timeZone: 'Africa/Johannesburg' },
      end: { dateTime: endsAt, timeZone: 'Africa/Johannesburg' },
      attendees,
    },
  });
  console.log('[Google Tool] calendar.insert.done', { eventId: data.id, attendees: attendees.length, sendUpdates });
  return data;
}

export async function sendEmail({ to, subject, body }) {
  console.log('[Google Tool] gmail.send.start', { to: to || 'missing', oauthConfigured: Boolean(config.google.oauthClientId), enabled: config.google.sendGmail });
  if (!config.google.sendGmail || !to) {
    console.log('[Google Tool] gmail.send.skipped');
    return { skipped: true, demo: true };
  }
  const oauth2 = await getOAuth2Auth();
  const auth = oauth2 || await getAuth();
  if (!auth || (!oauth2 && !config.google.gmailFrom)) {
    console.log('[Google Tool] gmail.send.skipped');
    return { skipped: true, demo: true };
  }
  const google = await getGoogle();
  const gmail = google.gmail({ version: 'v1', auth });
  const from = config.google.gmailFrom || 'me';
  const raw = Buffer.from([
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\n')).toString('base64url');
  const result = await gmail.users.messages.send({ userId: 'me', requestBody: { raw } });
  console.log('[Google Tool] gmail.send.done', { id: result.data?.id });
  return result.data;
}

export async function listEmails({ maxResults = 10, query = '' } = {}) {
  console.log('[Google Tool] gmail.list.start', { maxResults, query });
  const oauth2 = await getOAuth2Auth();
  if (!oauth2) {
    console.log('[Google Tool] gmail.list.skipped');
    return { skipped: true };
  }
  const google = await getGoogle();
  const gmail = google.gmail({ version: 'v1', auth: oauth2 });
  const { data } = await gmail.users.messages.list({ userId: 'me', maxResults, q: query });
  const messages = await Promise.all((data.messages || []).map(async (msg) => {
    const detail = await gmail.users.messages.get({ userId: 'me', id: msg.id, format: 'metadata', metadataHeaders: ['From', 'Subject', 'Date'] });
    const headers = {};
    (detail.data.payload?.headers || []).forEach((h) => { headers[h.name] = h.value; });
    return { id: msg.id, threadId: msg.threadId, from: headers.From, subject: headers.Subject, date: headers.Date, snippet: detail.data.snippet };
  }));
  console.log('[Google Tool] gmail.list.done', { count: messages.length });
  return messages;
}

export async function getEmail(messageId) {
  console.log('[Google Tool] gmail.get.start', { messageId });
  const oauth2 = await getOAuth2Auth();
  if (!oauth2) return { skipped: true };
  const google = await getGoogle();
  const gmail = google.gmail({ version: 'v1', auth: oauth2 });
  const { data } = await gmail.users.messages.get({ userId: 'me', id: messageId, format: 'full' });
  const body = data.payload?.parts?.find((p) => p.mimeType === 'text/plain')?.body?.data
    || data.payload?.body?.data || '';
  const decoded = body ? Buffer.from(body, 'base64').toString('utf-8') : '';
  console.log('[Google Tool] gmail.get.done', { messageId, bodyLength: decoded.length });
  return { id: data.id, threadId: data.threadId, snippet: data.snippet, body: decoded };
}

export async function appendLeadToSheet({ lead, booking }) {
  console.log('[Google Tool] sheets.append.start', { sheetsId: config.google.sheetsId ? 'configured' : 'missing', leadId: lead.id });
  const auth = await getAuth();
  if (!auth || !config.google.sheetsId) {
    console.log('[Google Tool] sheets.append.skipped');
    return { skipped: true };
  }
  const google = await getGoogle();
  const sheets = google.sheets({ version: 'v4', auth });
  const result = await sheets.spreadsheets.values.append({
    spreadsheetId: config.google.sheetsId,
    range: 'Leads!A:K',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [[
        new Date().toISOString(),
        lead.name || '',
        lead.phone || '',
        lead.email || '',
        lead.budget || '',
        lead.area || '',
        lead.propertyType || '',
        lead.timeline || '',
        lead.temperature || '',
        booking?.startsAt || '',
        lead.summary || '',
      ]],
    },
  });
  console.log('[Google Tool] sheets.append.done', { updatedRange: result.data?.updates?.updatedRange });
  return result;
}

export async function googleStatus() {
  const tokens = await repository.getGoogleTokens();
  return {
    serviceAccount: hasGoogleConfig ? 'configured' : 'missing',
    oauth: tokens?.access_token ? 'connected' : 'disconnected',
    gmail: tokens?.access_token ? 'ready' : 'oauth-required',
    calendar: hasGoogleConfig ? 'ready' : 'fallback',
    sheets: config.google.sheetsId ? 'ready' : 'missing',
  };
}

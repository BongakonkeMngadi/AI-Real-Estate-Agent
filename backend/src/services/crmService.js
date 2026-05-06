import { config } from '../config.js';

export async function logToCrm({ lead, conversation, booking, matches }) {
  const payload = { lead, conversation, booking, matches, loggedAt: new Date().toISOString() };
  const results = [];

  if (config.hubspotAccessToken) {
    const response = await fetch('https://api.hubapi.com/crm/v3/objects/contacts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.hubspotAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: {
          email: lead.email || undefined,
          firstname: lead.name || 'WhatsApp Lead',
          phone: lead.phone || undefined,
          lifecyclestage: 'lead',
        },
      }),
    });
    results.push({ target: 'hubspot', ok: response.ok });
  }

  results.push({ target: 'local', ok: true, payload });
  return results;
}

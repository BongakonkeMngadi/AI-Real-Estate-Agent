import { config } from '../config.js';

const hasTwilioConfig = Boolean(config.twilio.accountSid && config.twilio.authToken && config.twilio.whatsappFrom);
let client = null;

async function getClient() {
  if (!hasTwilioConfig) return null;
  if (!client) {
    const mod = await import('twilio');
    const twilio = mod.default;
    client = twilio(config.twilio.accountSid, config.twilio.authToken);
  }
  return client;
}

export async function sendWhatsApp(to, body, mediaUrl) {
  const twilioClient = await getClient();
  if (!twilioClient || !to) {
    console.log('WhatsApp outbound skipped', { to: maskPhone(to), configured: Boolean(twilioClient), hasRecipient: Boolean(to) });
    return { sid: 'demo_whatsapp', to, body, mediaUrl, demo: true };
  }
  const payload = {
    from: config.twilio.whatsappFrom,
    to,
    body,
  };
  if (mediaUrl) payload.mediaUrl = [mediaUrl];
  try {
    console.log('WhatsApp outbound sending', { from: config.twilio.whatsappFrom, to: maskPhone(to), bodyLength: body.length, hasMedia: Boolean(mediaUrl) });
    const message = await twilioClient.messages.create(payload);
    console.log('WhatsApp outbound accepted', { sid: message.sid, status: message.status, to: maskPhone(to) });
    return message;
  } catch (error) {
    console.error('WhatsApp outbound failed', { code: error.code, status: error.status, message: error.message, to: maskPhone(to) });
    throw error;
  }
}

export async function alertHumanAgent(body, { exclude } = {}) {
  if (!config.twilio.humanAgentWhatsapp) return { skipped: true };
  if (exclude && config.twilio.humanAgentWhatsapp === exclude) return { skipped: true, reason: 'same-recipient' };
  return sendWhatsApp(config.twilio.humanAgentWhatsapp, body);
}

export function twilioStatus() {
  return hasTwilioConfig ? 'configured' : 'demo-fallback';
}

function maskPhone(value = '') {
  return String(value).replace(/(whatsapp:\+?\d{2})\d+(\d{3})$/, '$1***$2');
}

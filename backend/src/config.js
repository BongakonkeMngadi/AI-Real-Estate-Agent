import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4020),
  webOrigin: process.env.WEB_ORIGIN || 'http://localhost:5174',
  requireAuth: process.env.REQUIRE_AUTH === 'true',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.fireworks.ai/inference/v1',
  openaiModel: process.env.OPENAI_MODEL || 'accounts/fireworks/models/kimi-k2p6',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  },
  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    bucket: process.env.SUPABASE_STORAGE_BUCKET || 'property-media',
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    whatsappFrom: process.env.TWILIO_WHATSAPP_FROM || '',
    humanAgentWhatsapp: process.env.HUMAN_AGENT_WHATSAPP || '',
  },
  google: {
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL || '',
    privateKey: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
    gmailFrom: process.env.GMAIL_FROM || '',
    sheetsId: process.env.GOOGLE_SHEETS_ID || '',
    inviteAttendees: process.env.GOOGLE_CALENDAR_INVITE_ATTENDEES === 'true',
    sendGmail: process.env.GOOGLE_GMAIL_SEND_ENABLED === 'true',
    oauthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID || '',
    oauthClientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET || '',
    oauthRedirectUri: process.env.GOOGLE_OAUTH_REDIRECT_URI || 'http://localhost:4020/api/google/auth/callback',
  },
  hubspotAccessToken: process.env.HUBSPOT_ACCESS_TOKEN || '',
  demoFollowUpsEnabled: process.env.DEMO_FOLLOW_UPS_ENABLED !== 'false',
};

import { Router } from 'express';
import { config } from '../config.js';
import { repository } from '../data/repository.js';

export const googleAuthRouter = Router();

async function makeOAuth2Client() {
  if (!config.google.oauthClientId) return null;
  const mod = await import('googleapis');
  return new mod.google.auth.OAuth2(config.google.oauthClientId, config.google.oauthClientSecret, config.google.oauthRedirectUri);
}

googleAuthRouter.get('/url', async (_req, res) => {
  const oauth2 = await makeOAuth2Client();
  if (!oauth2) return res.json({ ok: false, error: 'Google OAuth not configured' });
  const url = oauth2.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/gmail.send', 'https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/calendar', 'https://www.googleapis.com/auth/spreadsheets'],
  });
  res.json({ ok: true, url });
});

googleAuthRouter.get('/callback', async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).send('Missing code');
  try {
    const oauth2 = await makeOAuth2Client();
    const { tokens } = await oauth2.getToken(code);
    await repository.upsertGoogleTokens({ tokens, email: config.google.gmailFrom || 'agent' });
    res.send('<html><body><h2>Google connected!</h2><p>You can close this window.</p><script>window.close()</script></body></html>');
  } catch (err) {
    res.status(500).send(`Auth failed: ${err.message}`);
  }
});

googleAuthRouter.get('/status', async (_req, res) => {
  const tokens = await repository.getGoogleTokens();
  res.json({
    ok: true,
    gmail: { connected: Boolean(tokens?.access_token), email: config.google.gmailFrom || '' },
    calendar: { connected: Boolean(config.google.clientEmail), calendarId: config.google.calendarId },
    sheets: { connected: Boolean(config.google.sheetsId), sheetsId: config.google.sheetsId },
    oauthConfigured: Boolean(config.google.oauthClientId),
  });
});

googleAuthRouter.post('/disconnect', async (_req, res) => {
  await repository.deleteGoogleTokens();
  res.json({ ok: true });
});

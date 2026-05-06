# EstateFlow AI Property Sales Agent

A JavaScript-only full-stack MVP for a real-estate WhatsApp sales agent.

It uses the same style and architecture as the existing Annotated/Handio projects:

- React + Vite + Tailwind dashboard
- Express backend
- Firebase Auth for agent/admin login
- Supabase for leads, conversations, listings, and bookings
- Kimi K2.6 multimodal through an OpenAI-compatible API
- Twilio WhatsApp for inbound/outbound messages
- Google Calendar/Gmail/Sheets integration points

## 1. Install dependencies

From `RealEstateAgent`:

```powershell
npm --prefix backend install
npm --prefix web install
```

## 2. Configure environment

Copy the examples:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item web\.env.example web\.env
```

Then fill them with your existing private credentials from your previous projects.

Important:

- Keep real keys only in `.env` files.
- Do not commit `.env` files.
- The app works in demo fallback mode if credentials are missing.
- Use the same Kimi model config: `accounts/fireworks/models/kimi-k2p6`.

## 3. Run locally

Terminal 1:

```powershell
npm run dev:backend
```

Terminal 2:

```powershell
npm run dev:web
```

Open:

```text
http://localhost:5174
```

Backend health:

```text
http://localhost:4020/api/health
```

## 4. Test without Twilio

Open the dashboard simulator:

```text
http://localhost:5174/simulator
```

Try:

```text
Hi, I need a 2 bedroom apartment in Sandton. Budget is R2.2m and I want to view this week.
```

This calls:

```text
POST /api/agent/simulate
```

It runs the same workflow as the Twilio webhook.

## 5. Add Supabase tables

Run `supabase/schema.sql` in your Supabase SQL editor.

If you keep Supabase env vars empty, the backend uses demo memory data.

## 6. Connect Twilio WhatsApp

In Twilio WhatsApp Sandbox or Business WhatsApp settings, set the inbound webhook to:

```text
https://YOUR_NGROK_DOMAIN.ngrok-free.app/api/whatsapp/webhook
```

Local tunnel example:

```powershell
ngrok http 4020
```

Required backend env values:

```text
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
HUMAN_AGENT_WHATSAPP=whatsapp:+27...
```

## 7. Connect Google Calendar/Gmail/Sheets

Create a Google Cloud service account with Calendar, Gmail, and Sheets scopes.

Required backend env values:

```text
GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
GOOGLE_CALENDAR_ID=primary
GMAIL_FROM=
GOOGLE_SHEETS_ID=
```

For Gmail sending, your Workspace may require domain-wide delegation. If Gmail is not configured, booking still works in demo mode.

## 8. Connect Firebase Auth

Use the same Firebase web app credentials pattern as Annotated/Handio in `web/.env`.

Use Firebase Admin service account values in `backend/.env` if you set:

```text
REQUIRE_AUTH=true
```

For early local testing, keep:

```text
REQUIRE_AUTH=false
```

## 9. What is already implemented

- WhatsApp inbound webhook
- Local WhatsApp simulator
- Kimi-based lead qualification with fallback parser
- Top 3 listing matching
- Listing card responses with images
- Google Calendar booking integration with demo fallback
- Manual 24-hour reminder trigger
- Manual no-show reschedule trigger
- Post-viewing follow-up with bond calculator
- Local/HubSpot CRM logging hook
- Google Sheets append hook
- Hot lead escalation to human WhatsApp
- Firebase Auth dashboard with demo fallback

## 10. Next build steps

1. Add a real Property24 integration or agency-owned listings import.
2. Add scheduled jobs for automatic reminders and follow-ups.
3. Add Twilio webhook signature verification.
4. Add human takeover mode in the dashboard.
5. Add Supabase Realtime subscriptions for live updates.
6. Deploy backend to Railway/Render and frontend to Vercel/Netlify.

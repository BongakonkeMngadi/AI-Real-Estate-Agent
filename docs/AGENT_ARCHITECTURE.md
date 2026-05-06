# AI Property Sales Agent Architecture

## Flow

1. A lead sends a WhatsApp message to Twilio.
2. Twilio posts to `POST /api/whatsapp/webhook`.
3. The Express backend stores the inbound message.
4. Kimi K2.6 qualifies the lead into structured fields.
5. The matcher selects the top 3 listings from Supabase or demo inventory.
6. The agent replies over WhatsApp with listings and/or available viewing slots.
7. Bookings create Google Calendar events and optional Gmail confirmations.
8. Reminders, no-show rescheduling, and post-viewing bond follow-ups are triggered from the dashboard or can later be scheduled.
9. CRM logs go to local storage, Google Sheets, and optional HubSpot.
10. Hot leads are escalated to a human agent by WhatsApp with an AI summary.

## Backend modules

- `src/routes/whatsapp.js` receives Twilio webhooks.
- `src/routes/agent.js` provides local simulation without Twilio.
- `src/routes/dashboard.js` powers the admin dashboard.
- `src/services/agentWorkflow.js` owns the end-to-end sales workflow.
- `src/services/aiAgent.js` calls Kimi K2.6 through the OpenAI-compatible SDK.
- `src/services/propertyMatcher.js` ranks listings.
- `src/services/googleService.js` checks slots, books events, sends email, and appends Sheets rows.
- `src/services/whatsappService.js` sends Twilio WhatsApp messages.
- `src/data/repository.js` uses Supabase when configured and in-memory demo data otherwise.

## Frontend modules

- `web/src/pages/Dashboard.jsx` shows metrics, leads, bookings, and inventory.
- `web/src/pages/LeadDetail.jsx` shows qualification, conversations, matched listings, and booking workflows.
- `web/src/pages/Simulator.jsx` tests the agent locally before Twilio setup.
- `web/src/context/AuthContext.jsx` uses Firebase Auth with demo fallback.

## Production hardening checklist

- Add Twilio signature validation for webhook requests.
- Add scheduled jobs for automatic 24-hour reminders and post-view follow-ups.
- Replace demo property links with Property24 API integration or approved scraping pipeline.
- Add Supabase Row Level Security policies if the dashboard uses browser Supabase access later.
- Add consent/disclaimer copy for WhatsApp automation and pre-approval partner links.

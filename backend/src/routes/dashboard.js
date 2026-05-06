import express from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { repository } from '../data/repository.js';
import { topMatches } from '../services/propertyMatcher.js';
import { getAvailableSlots } from '../services/googleService.js';
import { bookLeadViewing, rescheduleNoShow, sendPostViewingFollowUp, sendViewingReminder } from '../services/agentWorkflow.js';
import { calculateBond } from '../services/bondCalculator.js';

export const dashboardRouter = express.Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get('/overview', asyncHandler(async (_req, res) => {
  const [leads, properties, bookings] = await Promise.all([
    repository.listLeads(),
    repository.listProperties(),
    repository.listBookings(),
  ]);
  res.json({
    ok: true,
    metrics: {
      leads: leads.length,
      hotLeads: leads.filter((lead) => lead.temperature === 'hot').length,
      bookings: bookings.length,
      listings: properties.length,
    },
    leads,
    properties,
    bookings,
  });
}));

dashboardRouter.get('/leads/:id', asyncHandler(async (req, res) => {
  const lead = await repository.getLead(req.params.id);
  if (!lead) return res.status(404).json({ ok: false, error: 'Lead not found' });
  const [conversation, properties, bookings] = await Promise.all([
    repository.listConversations(lead.id),
    repository.listProperties(),
    repository.listBookings(),
  ]);
  res.json({
    ok: true,
    lead,
    conversation,
    matches: topMatches(properties, lead, 3),
    bookings: bookings.filter((booking) => booking.leadId === lead.id),
  });
}));

dashboardRouter.get('/slots', asyncHandler(async (_req, res) => {
  const slots = await getAvailableSlots();
  res.json({ ok: true, slots });
}));

dashboardRouter.post('/bookings', asyncHandler(async (req, res) => {
  const result = await bookLeadViewing(req.body);
  res.json({ ok: true, ...result });
}));

dashboardRouter.post('/bookings/:id/reminder', asyncHandler(async (req, res) => {
  const result = await sendViewingReminder(req.params.id);
  res.json({ ok: true, ...result });
}));

dashboardRouter.post('/bookings/:id/no-show', asyncHandler(async (req, res) => {
  const result = await rescheduleNoShow(req.params.id);
  res.json({ ok: true, ...result });
}));

dashboardRouter.post('/bookings/:id/follow-up', asyncHandler(async (req, res) => {
  const result = await sendPostViewingFollowUp(req.params.id);
  res.json({ ok: true, ...result });
}));

dashboardRouter.post('/bond', asyncHandler(async (req, res) => {
  res.json({ ok: true, calculation: calculateBond(req.body) });
}));

dashboardRouter.post('/properties', asyncHandler(async (req, res) => {
  const property = await repository.upsertProperty(req.body);
  res.json({ ok: true, property });
}));

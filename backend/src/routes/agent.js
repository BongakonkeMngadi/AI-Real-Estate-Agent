import express from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { handleInboundWhatsApp } from '../services/agentWorkflow.js';

export const agentRouter = express.Router();

agentRouter.post('/simulate', asyncHandler(async (req, res) => {
  const result = await handleInboundWhatsApp({
    from: req.body.from || 'whatsapp:+27820000000',
    body: req.body.body || req.body.message || '',
    mediaUrl: req.body.mediaUrl || '',
  });
  res.json({ ok: true, ...result });
}));

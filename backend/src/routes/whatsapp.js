import express from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { handleInboundWhatsApp } from '../services/agentWorkflow.js';

export const whatsappRouter = express.Router();

whatsappRouter.post('/webhook', asyncHandler(async (req, res) => {
  const from = req.body.From || req.body.from;
  const body = req.body.Body || req.body.body || '';
  const mediaUrl = req.body.MediaUrl0 || req.body.mediaUrl || '';
  console.log('WhatsApp webhook inbound', { from: maskPhone(from), bodyLength: body.length, hasMedia: Boolean(mediaUrl) });

  res.type('text/xml').send('<Response></Response>');

  const workflowPromise = handleInboundWhatsApp({
    from,
    body,
    mediaUrl,
    sendOutbound: true,
  });

  workflowPromise
    .then((result) => console.log('WhatsApp outbound reply sent', { to: maskPhone(from), replyLength: result.reply.length }))
    .catch((error) => console.error('WhatsApp webhook background workflow failed', error.message || error));
}));

function maskPhone(value = '') {
  return String(value).replace(/(whatsapp:\+?\d{2})\d+(\d{3})$/, '$1***$2');
}


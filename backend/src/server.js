import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { optionalAuth } from './middleware/auth.js';
import { hasFirebaseConfig } from './firebaseAdmin.js';
import { hasSupabaseConfig } from './data/supabaseClient.js';
import { twilioStatus } from './services/whatsappService.js';
import { googleStatus } from './services/googleService.js';
import { agentRouter } from './routes/agent.js';
import { dashboardRouter } from './routes/dashboard.js';
import { whatsappRouter } from './routes/whatsapp.js';
import { googleAuthRouter } from './routes/googleAuth.js';

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection', reason?.message || reason);
});

const app = express();

app.use(cors({
  origin(origin, callback) {
    if (!origin || origin === config.webOrigin) return callback(null, true);
    return callback(new Error('Origin is not allowed by Property Agent CORS'));
  },
  credentials: true,
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '8mb' }));
app.use(optionalAuth);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'ai-property-sales-agent',
    firebase: hasFirebaseConfig ? 'configured' : 'demo-fallback',
    supabase: hasSupabaseConfig ? 'configured' : 'memory-fallback',
    ai: config.openaiApiKey ? config.openaiModel : 'fallback',
    twilio: twilioStatus(),
    google: googleStatus(),
  });
});

app.use('/api/agent', agentRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/whatsapp', whatsappRouter);
app.use('/api/google/auth', googleAuthRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({ ok: false, error: error.message || 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`AI Property Sales Agent API running on http://localhost:${config.port}`);
});

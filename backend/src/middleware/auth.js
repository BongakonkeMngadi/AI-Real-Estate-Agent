import { auth } from '../firebaseAdmin.js';
import { config } from '../config.js';

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  req.user = { uid: 'demo_admin', email: 'demo@propertyagent.local', displayName: 'Demo Agent' };
  if (!token || !auth) return next();
  try {
    req.user = await auth.verifyIdToken(token);
  } catch {
    if (config.requireAuth) {
      const error = new Error('Invalid auth token');
      error.status = 401;
      return next(error);
    }
  }
  return next();
}

export function requireAuth(req, _res, next) {
  if (!config.requireAuth) return next();
  if (req.user?.uid && req.user.uid !== 'demo_admin') return next();
  const error = new Error('Authentication required');
  error.status = 401;
  return next(error);
}

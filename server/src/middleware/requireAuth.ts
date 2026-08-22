import type { NextFunction, Request, Response } from 'express';

// Gate for routes that require a signed-in user. Assumes session middleware
// has already run; sessions carry the userId set at login/registration.
const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session.userId) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
};

export default requireAuth;

import { Router } from 'express';
import {
  createContactMessage,
  deleteContactMessage,
  listContactMessages,
  markContactMessageRead,
} from '../controllers/contactController.ts';
import { adminOnly, protect } from '../middleware/authMiddleware.ts';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.ts';

const router = Router();

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  keyPrefix: 'contact',
  message: 'Too many messages. Please try again in a few minutes.',
});

// Public — submit contact form
router.post('/', contactLimiter, createContactMessage);

// Admin only — view / manage messages
router.get('/', protect, adminOnly, listContactMessages);
router.put('/:id/read', protect, adminOnly, markContactMessageRead);
router.delete('/:id', protect, adminOnly, deleteContactMessage);

export default router;

export interface ContactMessage {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
}
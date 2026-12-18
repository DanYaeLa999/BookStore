import { Request, Response } from 'express';
import { isMongoPersistenceEnabled } from '../config/db.ts';
import { generateObjectId, loadStore, runStoreTransaction } from '../config/store.ts';
import { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { ContactMessageModel } from '../models/ContactMessage.ts';
import { sendContactEmail } from '../utils/sendEmail.ts';

export async function createContactMessage(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, subject, message } = req.body as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ message: 'Please enter your name.' });
      return;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }
    if (!subject || subject.trim().length < 2) {
      res.status(400).json({ message: 'Please enter a subject.' });
      return;
    }
    if (!message || message.trim().length < 10) {
      res.status(400).json({ message: 'Message must be at least 10 characters.' });
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    let savedMessageId = '';

    if (isMongoPersistenceEnabled()) {
      const doc = await ContactMessageModel.create({
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
      });
      savedMessageId = doc._id.toString();
    } else {
      const nowIso = new Date().toISOString();
      const newMsg = {
        _id: generateObjectId(),
        name: cleanName,
        email: cleanEmail,
        subject: cleanSubject,
        message: cleanMessage,
        isRead: false,
        readAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await runStoreTransaction((db) => {
        const dbAny = db as unknown as { contactMessages?: unknown[] };
        if (!Array.isArray(dbAny.contactMessages)) {
          dbAny.contactMessages = [];
        }
        dbAny.contactMessages.push(newMsg);
      });

      savedMessageId = newMsg._id;
    }

    // Best-effort email — message is already saved in DB
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@bookhaven.mm';
      await sendContactEmail({
        to: adminEmail,
        from: cleanEmail,
        name: cleanName,
        subject: cleanSubject,
        message: cleanMessage,
      });
    } catch (emailErr) {
      console.warn('[Contact] Email send failed (message still saved):', emailErr);
    }

    res.status(201).json({
      message: 'Message sent. We will reply within 24 hours.',
      id: savedMessageId,
    });
  } catch (err) {
    const error = err as Error & { status?: number; code?: string };
    res.status(error.status || 500).json({
      message: error.message || 'Could not send message.',
      code: error.code,
    });
  }
}

export async function listContactMessages(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized.' });
      return;
    }

    if (isMongoPersistenceEnabled()) {
      const [messages, unreadCount] = await Promise.all([
        ContactMessageModel.find().sort({ createdAt: -1 }).lean(),
        ContactMessageModel.countDocuments({ isRead: false }),
      ]);
      res.json({ messages, unreadCount });
      return;
    }

    const db = loadStore();
    const messages = ((db as unknown as { contactMessages?: unknown[] }).contactMessages ||
      []) as Array<Record<string, unknown>>;
    const sorted = [...messages].sort(
      (a, b) =>
        new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime()
    );
    const unreadCount = sorted.filter((m) => !m.isRead).length;
    res.json({ messages: sorted, unreadCount });
  } catch (err) {
    res.status(500).json({ message: (err as Error).message || 'Could not load messages.' });
  }
}

export async function markContactMessageRead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized.' });
      return;
    }
    const { id } = req.params;

    if (isMongoPersistenceEnabled()) {
      const doc = await ContactMessageModel.findByIdAndUpdate(
        id,
        { isRead: true, readAt: new Date() },
        { new: true }
      );
      if (!doc) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }
      res.json({ message: doc });
      return;
    }

    const updated = await runStoreTransaction((db) => {
      const dbAny = db as unknown as { contactMessages?: Array<Record<string, unknown>> };
      if (!Array.isArray(dbAny.contactMessages)) {
        dbAny.contactMessages = [];
      }
      const msg = dbAny.contactMessages.find((m) => m._id === id);
      if (!msg) {
        const err = new Error('Message not found.') as Error & { status?: number };
        err.status = 404;
        throw err;
      }
      msg.isRead = true;
      msg.readAt = new Date().toISOString();
      msg.updatedAt = new Date().toISOString();
      return msg;
    });

    res.json({ message: updated });
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status || 500).json({ message: error.message || 'Could not update message.' });
  }
}

export async function deleteContactMessage(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized.' });
      return;
    }
    const { id } = req.params;

    if (isMongoPersistenceEnabled()) {
      const result = await ContactMessageModel.findByIdAndDelete(id);
      if (!result) {
        res.status(404).json({ message: 'Message not found.' });
        return;
      }
      res.json({ message: 'Message deleted.' });
      return;
    }

    await runStoreTransaction((db) => {
      const dbAny = db as unknown as { contactMessages?: Array<Record<string, unknown>> };
      if (!Array.isArray(dbAny.contactMessages)) {
        dbAny.contactMessages = [];
      }
      const before = dbAny.contactMessages.length;
      dbAny.contactMessages = dbAny.contactMessages.filter((m) => m._id !== id);
      if (dbAny.contactMessages.length === before) {
        const err = new Error('Message not found.') as Error & { status?: number };
        err.status = 404;
        throw err;
      }
    });

    res.json({ message: 'Message deleted.' });
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status || 500).json({ message: error.message || 'Could not delete message.' });
  }
}
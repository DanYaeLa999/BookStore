import { Router } from 'express';
import {
  createCoupon,
  getAdminAnalytics,
  getCoupons,
  toggleCoupon,
  getCustomers,
  updateCustomerStatus,
  getReports,
  getInventoryHistory,
  getAdminActivity,
} from '../controllers/adminController.ts';
import {
  importCatalogBook,
  searchBookImportCandidates,
} from '../controllers/bookImportController.ts';
import { administratorOnly, adminOnly, protect } from '../middleware/authMiddleware.ts';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.ts';

const router = Router();

const bookImportSearchLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
  keyPrefix: 'book-import-search',
  message: 'Too many catalog searches. Please try again later.',
});

const bookImportLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  maxRequests: 30,
  keyPrefix: 'book-import',
  message: 'Too many book imports. Please try again later.',
});

router.get(
  '/books/import/search',
  protect,
  administratorOnly,
  bookImportSearchLimiter,
  searchBookImportCandidates
);
router.post(
  '/books/import',
  protect,
  administratorOnly,
  bookImportLimiter,
  importCatalogBook
);

router.get('/analytics', protect, adminOnly, getAdminAnalytics);
router.get('/coupons', protect, adminOnly, getCoupons);
router.post('/coupons', protect, adminOnly, createCoupon);
router.put('/coupons/:id/toggle', protect, adminOnly, toggleCoupon);
router.get('/customers', protect, adminOnly, getCustomers);
router.put('/customers/:id/status', protect, adminOnly, updateCustomerStatus);
router.get('/reports', protect, adminOnly, getReports);
router.get('/inventory/history', protect, adminOnly, getInventoryHistory);
router.get('/activity', protect, adminOnly, getAdminActivity);

export default router;

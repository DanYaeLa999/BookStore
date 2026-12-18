import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Response } from 'express';
import {
  adminOnly,
  administratorOnly,
  AuthenticatedRequest,
} from './authMiddleware.ts';

function runGuard(
  guard: typeof administratorOnly | typeof adminOnly,
  role: 'customer' | 'staff' | 'admin'
) {
  let statusCode = 200;
  let payload: unknown;
  let nextCalled = false;
  const req = {
    user: {
      id: 'user-id',
      name: 'Test User',
      email: 'test@example.com',
      role,
      isVerified: true,
    },
  } as AuthenticatedRequest;
  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      payload = body;
      return this;
    },
  } as unknown as Response;

  guard(req, res, () => {
    nextCalled = true;
  });

  return { statusCode, payload, nextCalled };
}

test('catalog administrator guard denies staff and customers but allows administrators', () => {
  assert.equal(runGuard(administratorOnly, 'staff').statusCode, 403);
  assert.equal(runGuard(administratorOnly, 'customer').statusCode, 403);
  assert.equal(runGuard(administratorOnly, 'admin').nextCalled, true);
});

test('existing staff authorization remains available through adminOnly', () => {
  assert.equal(runGuard(adminOnly, 'staff').nextCalled, true);
});

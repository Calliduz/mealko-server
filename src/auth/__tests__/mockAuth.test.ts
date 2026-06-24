import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import authRouter from '../../routes/auth';
import { verifyFirebaseToken } from '../middleware';

// Initialize Express test app
const app = express();
app.use(express.json());

// In this test file we want to test the actual verifyFirebaseToken middleware alongside the routes!
app.use('/auth', verifyFirebaseToken, authRouter);

// Mock database query builder methods
const { mockSelect, mockFrom, mockWhere, mockInsert, mockValues, mockReturning } = vi.hoisted(() => {
  const select = vi.fn();
  const from = vi.fn();
  const where = vi.fn();
  const insert = vi.fn();
  const values = vi.fn();
  const returning = vi.fn();

  select.mockReturnValue({ from });
  from.mockReturnValue({ where });
  insert.mockReturnValue({ values });
  values.mockReturnValue({ returning });

  return {
    mockSelect: select,
    mockFrom: from,
    mockWhere: where,
    mockInsert: insert,
    mockValues: values,
    mockReturning: returning,
  };
});

vi.mock('../../db/client', () => ({
  db: {
    select: mockSelect,
    insert: mockInsert,
  },
}));

describe('Auth routes with Mock Token Bypass integration', () => {
  const originalEnv = process.env.ALLOW_MOCK_AUTH;

  beforeEach(() => {
    process.env.ALLOW_MOCK_AUTH = 'true';
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env.ALLOW_MOCK_AUTH = originalEnv;
  });

  describe('GET /auth/test with mock token', () => {
    it('should authenticate successfully with mock-user-1', async () => {
      const response = await request(app)
        .get('/auth/test')
        .set('Authorization', 'Bearer mock-user-1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true, userId: 'mock-user-1' });
    });

    it('should authenticate successfully with mock-user-2', async () => {
      const response = await request(app)
        .get('/auth/test')
        .set('Authorization', 'Bearer mock-user-2');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true, userId: 'mock-user-2' });
    });

    it('should fail authentication if ALLOW_MOCK_AUTH is false', async () => {
      process.env.ALLOW_MOCK_AUTH = 'false';

      const response = await request(app)
        .get('/auth/test')
        .set('Authorization', 'Bearer mock-user-1');

      expect(response.status).toBe(401);
    });
  });

  describe('GET /auth/me with mock token', () => {
    it('should return the mock user profile from db', async () => {
      const mockDbUser = {
        id: 'mock-user-1',
        email: 'alice@mealko.com',
        displayName: 'Alice Meal Planner',
        defaultHouseholdSize: 2,
      };
      mockWhere.mockResolvedValueOnce([mockDbUser]);

      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', 'Bearer mock-user-1');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ user: mockDbUser });
      expect(mockSelect).toHaveBeenCalled();
    });
  });

  describe('POST /auth/provision with mock token', () => {
    it('should provision mock user if they do not exist', async () => {
      mockWhere.mockResolvedValueOnce([]); // doesn't exist

      const mockCreatedUser = {
        id: 'mock-user-3',
        email: 'charlie@mealko.com',
        displayName: 'Charlie Meal Planner',
        defaultHouseholdSize: 1,
      };
      mockReturning.mockResolvedValueOnce([mockCreatedUser]);

      const response = await request(app)
        .post('/auth/provision')
        .set('Authorization', 'Bearer mock-user-3');

      expect(response.status).toBe(201);
      expect(response.body).toEqual({ user: mockCreatedUser });
      expect(mockInsert).toHaveBeenCalled();
    });
  });
});

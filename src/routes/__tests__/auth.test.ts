import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import authRouter from '../auth';
import { verifyFirebaseToken } from '../../auth/middleware';

// Create a test Express app instance to isolate auth router testing
const app = express();
app.use(express.json());

// Mock request attributes that middleware normally sets
app.use((req, res, next) => {
  // We will manually inject mock auth data in tests
  next();
});

// Mock database query builder methods using vi.hoisted to prevent hoisting reference errors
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

// Mock verifyFirebaseToken middleware for route-level isolation
vi.mock('../../auth/middleware', () => {
  return {
    verifyFirebaseToken: vi.fn((req, res, next) => {
      // Mock authorization extraction: we expect tests to pass mock headers
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Missing or malformed Authorization header' });
        return;
      }
      const token = authHeader.split('Bearer ')[1];
      if (token === 'invalid') {
        res.status(401).json({ error: 'Invalid or expired token' });
        return;
      }
      
      // Inject user info based on token
      req.userId = 'user123';
      req.userEmail = 'test@mealko.com';
      req.userDisplayName = 'Test User';
      next();
    }),
  };
});

app.use('/auth', verifyFirebaseToken, authRouter);

describe('Auth routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /auth/test', () => {
    it('should return 401 if unauthorized', async () => {
      const response = await request(app).get('/auth/test');
      expect(response.status).toBe(401);
    });

    it('should return ok and userId if authenticated', async () => {
      const response = await request(app)
        .get('/auth/test')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true, userId: 'user123' });
    });
  });

  describe('POST /auth/provision', () => {
    it('should provision a new user if they do not exist', async () => {
      // Mock db select to return empty array (user doesn't exist)
      mockWhere.mockResolvedValueOnce([]);
      
      // Mock db insert to return the newly created user
      const mockCreatedUser = {
        id: 'user123',
        email: 'test@mealko.com',
        displayName: 'Test User',
        defaultHouseholdSize: 1,
      };
      mockReturning.mockResolvedValueOnce([mockCreatedUser]);

      const response = await request(app)
        .post('/auth/provision')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(201);
      expect(response.body).toEqual({ user: mockCreatedUser });
      expect(mockSelect).toHaveBeenCalled();
      expect(mockInsert).toHaveBeenCalled();
    });

    it('should return existing user if they are already provisioned', async () => {
      // Mock db select to return existing user
      const mockExistingUser = {
        id: 'user123',
        email: 'test@mealko.com',
        displayName: 'Test User',
        defaultHouseholdSize: 1,
      };
      mockWhere.mockResolvedValueOnce([mockExistingUser]);

      const response = await request(app)
        .post('/auth/provision')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ user: mockExistingUser });
      expect(mockSelect).toHaveBeenCalled();
      expect(mockInsert).not.toHaveBeenCalled(); // Should not insert
    });
  });

  describe('GET /auth/me', () => {
    it('should return user profile if found', async () => {
      const mockUser = {
        id: 'user123',
        email: 'test@mealko.com',
        displayName: 'Test User',
        defaultHouseholdSize: 1,
      };
      mockWhere.mockResolvedValueOnce([mockUser]);

      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ user: mockUser });
    });

    it('should return 404 if user not found', async () => {
      mockWhere.mockResolvedValueOnce([]);

      const response = await request(app)
        .get('/auth/me')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'User not found' });
    });
  });
});

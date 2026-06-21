import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { verifyFirebaseToken } from '../middleware';
import { getAuth } from 'firebase-admin/auth';

// Mock firebase-admin/auth
vi.mock('firebase-admin/auth', () => {
  const verifyIdTokenMock = vi.fn();
  return {
    getAuth: vi.fn(() => ({
      verifyIdToken: verifyIdTokenMock,
    })),
  };
});

describe('verifyFirebaseToken middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {},
    };
    mockResponse = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    nextFunction = vi.fn();
    vi.clearAllMocks();
  });

  it('should return 401 if Authorization header is missing', async () => {
    await verifyFirebaseToken(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Missing or malformed Authorization header',
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should return 401 if Authorization header is malformed (no Bearer prefix)', async () => {
    mockRequest.headers = { authorization: 'InvalidToken123' };

    await verifyFirebaseToken(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Missing or malformed Authorization header',
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should return 401 if Firebase token verification fails', async () => {
    mockRequest.headers = { authorization: 'Bearer invalid-token' };
    const authInstance = getAuth();
    vi.mocked(authInstance.verifyIdToken).mockRejectedValueOnce(
      new Error('Token expired')
    );

    await verifyFirebaseToken(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );

    expect(mockResponse.status).toHaveBeenCalledWith(401);
    expect(mockResponse.json).toHaveBeenCalledWith({
      error: 'Invalid or expired token',
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should call next() and attach user details to request if token is valid', async () => {
    mockRequest.headers = { authorization: 'Bearer valid-token' };
    const authInstance = getAuth();
    const mockDecodedToken = {
      uid: 'user123',
      email: 'test@mealko.com',
      name: 'Test User',
    };
    vi.mocked(authInstance.verifyIdToken).mockResolvedValueOnce(mockDecodedToken as any);

    await verifyFirebaseToken(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );

    expect(mockRequest.userId).toBe('user123');
    expect(mockRequest.userEmail).toBe('test@mealko.com');
    expect(mockRequest.userDisplayName).toBe('Test User');
    expect(nextFunction).toHaveBeenCalled();
  });
});

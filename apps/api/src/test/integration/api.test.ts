import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import Fastify, { type FastifyInstance } from 'fastify';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

describe('API Integration Tests', () => {
  let app: FastifyInstance;
  let authToken: string;

  beforeAll(async () => {
    app = Fastify({ logger: false });

    await app.register(cors);
    await app.register(jwt, {
      secret: 'test-secret',
    });

    // Register dummy authentication decorator
    app.decorate('authenticate', async (request: any, reply: any) => {
      try {
        await request.jwtVerify();
      } catch (_err) {
        void reply.status(401).send({ error: "Unauthorized" });
      }
    });

    // Mock routes for testing
    app.get('/api/v1/health', async () => {
      return { status: 'ok' };
    });

    app.post('/api/v1/auth/login', async () => {
      const token = app.jwt.sign({ sub: 'test-user' });
      return { success: true, token };
    });

    app.get('/api/v1/protected', {
      preValidation: [app.authenticate],
    }, async (request) => {
      return { user: request.user };
    });

    await app.ready();

    // Get auth token for protected routes
    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'test@example.com',
        password: 'password',
      },
    });

    const loginData = JSON.parse(loginResponse.body);
    authToken = loginData.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Check', () => {
    it('should return OK status', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/health',
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.status).toBe('ok');
    });
  });

  describe('Authentication', () => {
    it('should login successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {
          email: 'test@example.com',
          password: 'password',
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.token).toBeDefined();
    });

    it('should access protected route with token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/protected',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.user).toBeDefined();
    });

    it('should reject protected route without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/protected',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('CORS Headers', () => {
    it('should include CORS headers', async () => {
      const response = await app.inject({
        method: 'OPTIONS',
        url: '/api/v1/health',
        headers: {
          origin: 'http://localhost:3000',
        },
      });

      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });
});
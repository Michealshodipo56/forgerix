import { config } from 'dotenv';
import { beforeAll, afterAll, afterEach } from 'vitest';

// Load test environment variables
config({ path: '.env.test' });

// Mock Redis for tests
const mockRedis = {
  zremrangebyscore: vi.fn().mockResolvedValue(0),
  zcard: vi.fn().mockResolvedValue(0),
  zrange: vi.fn().mockResolvedValue([]),
  zadd: vi.fn().mockResolvedValue(1),
  expire: vi.fn().mockResolvedValue(1),
  get: vi.fn().mockResolvedValue(null),
  set: vi.fn().mockResolvedValue('OK'),
  del: vi.fn().mockResolvedValue(1),
};

vi.mock('../redis', () => ({
  redis: mockRedis,
}));

// Mock database for tests
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  limit: vi.fn().mockResolvedValue([]),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn().mockResolvedValue([]),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
};

vi.mock('../db', () => ({
  db: mockDb,
}));

beforeAll(() => {
  // Global test setup
});

afterAll(() => {
  // Global test cleanup
});

afterEach(() => {
  // Clear mocks after each test
  vi.clearAllMocks();
});

declare global {
  const vi: typeof import('vitest').vi;
}
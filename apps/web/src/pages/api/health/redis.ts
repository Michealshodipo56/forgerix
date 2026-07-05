import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // In a real implementation, you would check your Redis connection
    // For example: await redis.ping();
    
    // Mock Redis check - replace with actual Redis ping
    const redisHealthy = true; // await checkRedisConnection();

    if (redisHealthy) {
      res.status(200).json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        service: 'redis'
      });
    } else {
      res.status(503).json({ 
        status: 'unhealthy', 
        timestamp: new Date().toISOString(),
        service: 'redis',
        error: 'Redis connection failed'
      });
    }
  } catch (error) {
    res.status(503).json({ 
      status: 'unhealthy', 
      timestamp: new Date().toISOString(),
      service: 'redis',
      error: 'Redis health check failed'
    });
  }
}
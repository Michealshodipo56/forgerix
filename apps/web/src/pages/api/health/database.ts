import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // In a real implementation, you would check your database connection
    // For example, with Drizzle: await db.select().from(users).limit(1);
    
    // Mock database check - replace with actual database ping
    const dbHealthy = true; // await checkDatabaseConnection();

    if (dbHealthy) {
      res.status(200).json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        service: 'database'
      });
    } else {
      res.status(503).json({ 
        status: 'unhealthy', 
        timestamp: new Date().toISOString(),
        service: 'database',
        error: 'Database connection failed'
      });
    }
  } catch (error) {
    res.status(503).json({ 
      status: 'unhealthy', 
      timestamp: new Date().toISOString(),
      service: 'database',
      error: 'Database health check failed'
    });
  }
}
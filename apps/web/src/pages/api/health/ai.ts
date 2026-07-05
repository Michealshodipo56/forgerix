import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // In a real implementation, you would check your AI service connections
    // For example: await openai.models.list() or similar health check
    
    // Mock AI service check - replace with actual AI service ping
    const aiHealthy = true; // await checkAIServices();

    if (aiHealthy) {
      res.status(200).json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        service: 'ai',
        providers: ['openai', 'anthropic', 'openrouter']
      });
    } else {
      res.status(503).json({ 
        status: 'unhealthy', 
        timestamp: new Date().toISOString(),
        service: 'ai',
        error: 'AI services unavailable'
      });
    }
  } catch (error) {
    res.status(503).json({ 
      status: 'unhealthy', 
      timestamp: new Date().toISOString(),
      service: 'ai',
      error: 'AI health check failed'
    });
  }
}
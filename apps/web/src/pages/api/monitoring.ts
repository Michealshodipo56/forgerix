import type { NextApiRequest, NextApiResponse } from 'next';

interface MonitoringData {
  type: string;
  data: any;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { type, data }: MonitoringData = req.body;

    // Validate the monitoring data
    if (!type || !data) {
      return res.status(400).json({ error: 'Missing type or data' });
    }

    // In a production environment, you would:
    // 1. Send data to your monitoring service (Sentry, DataDog, etc.)
    // 2. Store critical errors in your database
    // 3. Send alerts for critical issues
    // 4. Rate limit this endpoint

    // For now, we'll log the data
    console.log(`Monitoring [${type}]:`, {
      timestamp: new Date().toISOString(),
      type,
      data,
      userAgent: req.headers['user-agent'],
      ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
    });

    // Handle different types of monitoring data
    switch (type) {
      case 'error':
        // Critical errors should trigger alerts
        if (data.severity === 'critical') {
          // In production, send alert to team
          console.error('🚨 CRITICAL ERROR:', data);
        }
        break;

      case 'performance':
        // Track performance degradation
        if (data.name.includes('api_') && data.value > 5000) {
          console.warn('⚠️ SLOW API CALL:', data);
        }
        break;

      case 'health':
        // Track system health issues
        if (data.status !== 'healthy') {
          console.warn('⚠️ SYSTEM HEALTH ISSUE:', data);
        }
        break;

      case 'activity':
        // Track user activity for analytics
        break;

      default:
        console.log('Unknown monitoring type:', type);
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Monitoring endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
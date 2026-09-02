import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  retryStrategy(times) {
    if (process.env.NODE_ENV !== "production" && times > 2) {
      return null;
    }
    return Math.min(times * 200, 2000);
  },
});

redis.on("error", (err) => {
  if (process.env.NODE_ENV === "production") {
    console.error("Redis connection error:", err);
  }
});

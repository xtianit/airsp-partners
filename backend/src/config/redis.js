import { createClient } from 'redis';
import dotenv from 'dotenv';
dotenv.config();

let client;

export async function connectRedis() {
  client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
  client.on('error', (err) => console.error('Redis error:', err));
  await client.connect();
  console.log('✅ Redis connected');
  return client;
}

export function getRedis() {
  if (!client) throw new Error('Redis not initialised — call connectRedis() first');
  return client;
}

export default { connectRedis, getRedis };

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { connectRedis } from './config/redis.js';
// Imported as the default supabase client object instance
import supabase from './config/database.js'; 
import routes from './routes/index.js';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({
  origin:         (process.env.FRONTEND_URL || 'http://localhost:5173').split(','),
  credentials:    true,
  methods:        ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

const globalLimiter = rateLimit({ windowMs: 15*60*1000, max: 300, standardHeaders: true, legacyHeaders: false });
const authLimiter   = rateLimit({ windowMs: 15*60*1000, max: 20, message: { status:'error', message:'Too many auth attempts.' } });
app.use(globalLimiter);
app.use('/api/auth', authLimiter);

app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use('/api', routes);
app.use((req, res) => res.status(404).json({ status: 'error', message: 'Route not found.' }));
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ status: 'error', message: 'Internal server error.' });
});

async function startServer() {
  try { 
    await connectRedis(); 
  } catch (e) { 
    console.warn('Redis unavailable:', e.message); 
  }

  // Refactored to test database accessibility over standard HTTPS port 443
  try {
    const { data, error } = await supabase.from('states').select('id').limit(1);
    
    if (error) throw error;
    
    console.log('PostgreSQL connected securely via HTTPS Gateway (Supabase)');
  } catch (err) {
    console.error('PostgreSQL HTTPS connection validation FAILED');
    console.error('Error message:', err.message);
    console.error('Target URL:', process.env.SUPABASE_URL);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log('AIRSP API running on http://localhost:' + PORT);
  });
}

startServer();
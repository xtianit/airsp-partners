# AIRSP Supabase Connection Fix v4
# Run from project root:
#   cd C:\Users\user\Desktop\MyProducts\airsp-rebuild
#   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
#   .\fix_supabase.ps1

Write-Host "AIRSP Supabase Fix Script v4" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan

# --- 1. Write database.js ---
$dbConfig = @"
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err.message);
});

export const query = (text, params) => pool.query(text, params);
export const getClient = () => pool.connect();
export default pool;
"@

$dbPath = "backend\src\config\database.js"
[System.IO.File]::WriteAllText(
  (Join-Path (Get-Location).Path $dbPath),
  $dbConfig,
  [System.Text.UTF8Encoding]::new($false)
)
Write-Host "Written: $dbPath" -ForegroundColor Green

# --- 2. Write server.js ---
$serverCode = @"
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { connectRedis } from './config/redis.js';
import pool from './config/database.js';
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
  } catch (err) {
    console.warn('Redis unavailable:', err.message);
  }

  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    console.log('PostgreSQL connected (Supabase)');
  } catch (err) {
    console.error('PostgreSQL connection FAILED:', err.message);
    console.error('DATABASE_URL starts with:', (process.env.DATABASE_URL || 'NOT SET').slice(0, 50));
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log('AIRSP API running on http://localhost:' + PORT);
  });
}

startServer();
"@

$serverPath = "backend\src\server.js"
[System.IO.File]::WriteAllText(
  (Join-Path (Get-Location).Path $serverPath),
  $serverCode,
  [System.Text.UTF8Encoding]::new($false)
)
Write-Host "Written: $serverPath" -ForegroundColor Green

# --- 3. Write .env ---
# IMPORTANT RULES for dotenv:
#   - No quotes around values
#   - Special chars in DATABASE_URL must be percent-encoded
#   - Password lgm29%@mbTianit => lgm29%25%40mbTianit in URL
#
# FROM YOUR SUPABASE SCREENSHOT:
#   Direct connection:  host=db.goyahswfufmbgzozribh.supabase.co  port=5432  user=postgres
#   Pooler connection:  host=aws-0-eu-central-1.pooler.supabase.com  port=6543  user=postgres.goyahswfufmbgzozribh
#
# We use the DIRECT connection (port 5432) which does NOT need the tenant prefix in username.
# This avoids the ENOTFOUND tenant/user DNS resolution bug entirely.

$envContent = @"
NODE_ENV=development
PORT=5000

DATABASE_URL=postgresql://postgres:lgm29%25%40mbTianit@db.goyahswfufmbgzozribh.supabase.co:5432/postgres

REDIS_URL=redis://localhost:6379

JWT_SECRET=9ea3a94df46e552f7706689e6a9249a5d81bb3b399f7a2ef6f26d598ce833161
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your_app_password
EMAIL_FROM=noreply@airsppartners.com
EMAIL_FROM_NAME=AIRSP Partners

PAYSTACK_SECRET_KEY=sk_test_a2a8f5c97003c64e412d2b9a593fbe3af5c343c1
PAYSTACK_PUBLIC_KEY=pk_test_bed97038ebcf74b30219ed0500cfffc6e80948f1
PAYSTACK_WEBHOOK_SECRET=

ENCRYPTION_KEY=51f9207e0ee01aad08b6b5ad5f7812542faeed2016d867e9f897306d2775247d

FRONTEND_URL=http://localhost:5173

GEO_API_TOKEN=c86ec32c54dbc4
"@

$envPath = "backend\.env"
[System.IO.File]::WriteAllText(
  (Join-Path (Get-Location).Path $envPath),
  $envContent,
  [System.Text.UTF8Encoding]::new($false)
)
Write-Host "Written: $envPath" -ForegroundColor Green

# --- 4. Verify no BOM or quotes in .env ---
$rawBytes = [System.IO.File]::ReadAllBytes((Join-Path (Get-Location).Path $envPath))
if ($rawBytes[0] -eq 0xEF -and $rawBytes[1] -eq 0xBB -and $rawBytes[2] -eq 0xBF) {
  Write-Host "WARNING: BOM detected in .env - removing..." -ForegroundColor Red
  $noBom = $rawBytes[3..($rawBytes.Length-1)]
  [System.IO.File]::WriteAllBytes((Join-Path (Get-Location).Path $envPath), $noBom)
}

# Check for quote characters in DATABASE_URL line
$dbUrlLine = (Get-Content $envPath | Where-Object { $_ -match "^DATABASE_URL=" })
if ($dbUrlLine -match '"') {
  Write-Host "ERROR: Quotes found in DATABASE_URL - this will break dotenv!" -ForegroundColor Red
} else {
  Write-Host "OK: No quotes in DATABASE_URL" -ForegroundColor Green
}

Write-Host ""
Write-Host "--- DATABASE_URL being used ---" -ForegroundColor Yellow
Write-Host ($dbUrlLine -replace "DATABASE_URL=","")
Write-Host ""
Write-Host "--- File line counts ---"
Write-Host "  database.js : $((Get-Content $dbPath).Count) lines"
Write-Host "  server.js   : $((Get-Content $serverPath).Count) lines"
Write-Host "  .env        : $((Get-Content $envPath).Count) lines"
Write-Host ""
Write-Host "Done. Now run:" -ForegroundColor Green
Write-Host "  cd backend"
Write-Host "  npm run dev"

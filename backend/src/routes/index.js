import { Router } from 'express';
import {
  registerMember, registerAgent, verifyEmail,
  login, forgotPassword, resetPassword,
} from '../controllers/authController.js';
import {
  listFactories, getFactory, createFactory,
  updateFactory, factoryStats,
} from '../controllers/factoryController.js';
import {
  initiatePayment, verifyPayment,
  paystackWebhook, getPaymentHistory,
} from '../controllers/paymentController.js';
import {
  getMemberProfile, updateMemberProfile, changeMemberPassword,
  getMemberInvestment, adminUpdateMemberStatus, adminListMembers,
} from '../controllers/memberController.js';
import {
  getAgentProfile, getAgentMembers, getAgentCommissions,
  adminListAgents, adminUpdateAgentStatus,
} from '../controllers/agentController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate, registerMemberSchema, registerAgentSchema,
  loginSchema, verifyEmailSchema, forgotPasswordSchema,
  resetPasswordSchema, createFactorySchema, paymentInitSchema,
} from '../middleware/validate.js';
import { verifyGroupSplitPayment } from '../middleware/payment.js'; // 🧠 Imported your new middleware
import { query } from '../config/database.js';
import { getRedis } from '../config/redis.js';
import { getAllCountries, getCountriesByRegion } from '../utils/geoUtils.js';
import {
  getMessages, sendMessage, deleteMessage,
  pinMessage, setRoomLock, getRoomInfo, broadcastAnnouncement,
} from '../controllers/chatController.js';


const router = Router();

// Cache expiration presets (in seconds)
const CACHE_1_HOUR = 3600;
const CACHE_24_HOURS = 86400;

// ── Health ───────────────────────────────────────────────────────
router.get('/health', (_, res) => res.json({ status: 'ok', service: 'AIRSP API', version: '2.0.0', timestamp: new Date() }));

// ── Auth ─────────────────────────────────────────────────────────
router.post('/auth/register/member', validate(registerMemberSchema), registerMember);
router.post('/auth/register/agent',  validate(registerAgentSchema),  registerAgent);
router.post('/auth/verify-email',    validate(verifyEmailSchema),    verifyEmail);
router.post('/auth/login',           validate(loginSchema),           login);
router.post('/auth/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/auth/reset-password',  validate(resetPasswordSchema),  resetPassword);

// ── Geo / Reference (Cached to drop response times below 15ms) ────
router.get('/countries', async (_, res) => {
  const cacheKey = 'airsp:geo:countries';
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback if Redis isn't ready yet */ }

    // 🟢 ADD THIS TEMPORARY LINE HERE TO FORCE WIPE THE CACHE:
    if (redisClient) { 
      await redisClient.del(cacheKey); 
    }

    if (redisClient) {
      const cached = await redisClient.get(cacheKey);
      if (cached) return res.json({ status: 'success', data: JSON.parse(cached), source: 'cache' });
    }
    
    const data = await getAllCountries();
    if (redisClient && data) await redisClient.setEx(cacheKey, CACHE_24_HOURS, JSON.stringify(data));
    return res.json({ status: 'success', data });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/countries/regions', async (_, res) => {
  const cacheKey = 'airsp:geo:regions';
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback */ }

    if (redisClient) {
      const cached = await redisClient.get(cacheKey);
      if (cached) return res.json({ status: 'success', data: JSON.parse(cached), source: 'cache' });
    }
    const data = await getCountriesByRegion();
    if (redisClient && data) await redisClient.setEx(cacheKey, CACHE_24_HOURS, JSON.stringify(data));
    return res.json({ status: 'success', data });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/sectors', async (_, res) => {
  const cacheKey = 'airsp:reference:sectors';
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback */ }

    if (redisClient) {
      const cached = await redisClient.get(cacheKey);
      if (cached) return res.json({ status: 'success', data: JSON.parse(cached), source: 'cache' });
    }
    const { rows } = await query('SELECT * FROM sectors ORDER BY name');
    if (redisClient && rows.length > 0) await redisClient.setEx(cacheKey, CACHE_24_HOURS, JSON.stringify(rows));
    return res.json({ status: 'success', data: rows });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/industries', async (req, res) => {
  const { sector_id } = req.query;
  const cacheKey = sector_id ? `airsp:reference:industries:${sector_id}` : 'airsp:reference:industries:all';
  
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback */ }

    if (redisClient) {
      const cached = await redisClient.get(cacheKey);
      if (cached) return res.json({ status: 'success', data: JSON.parse(cached), source: 'cache' });
    }

    const { rows } = sector_id
      ? await query('SELECT * FROM industries WHERE sector_id=$1 ORDER BY name', [sector_id])
      : await query('SELECT * FROM industries ORDER BY name');

    if (redisClient && rows.length > 0) await redisClient.setEx(cacheKey, CACHE_24_HOURS, JSON.stringify(rows));
    return res.json({ status: 'success', data: rows });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

// ── Factories (public list) ───────────────────────────────────────
router.get('/factories',      listFactories);
router.get('/factories/:id',  getFactory);

// ── Factories (manager only) ─────────────────────────────────────
router.post('/factories',           authenticate, authorize('manager','super_admin'), validate(createFactorySchema), createFactory);
router.patch('/factories/:id',      authenticate, authorize('manager','super_admin'), updateFactory);
router.get('/factories/dashboard/stats', authenticate, authorize('manager','super_admin'), factoryStats);

// ── Payments ──────────────────────────────────────────────────────
// 🟢 Mounted verifyGroupSplitPayment here to filter incoming payloads
router.post('/payments/initiate', authenticate, authorize('member'), validate(paymentInitSchema), verifyGroupSplitPayment, initiatePayment);
router.get('/payments/verify',    authenticate, verifyPayment);
router.get('/payments/history',   authenticate, authorize('member'), getPaymentHistory);
router.post('/payments/webhook',  paystackWebhook);

// ── Member dashboard ─────────────────────────────────────────────
router.get('/member/profile',   authenticate, authorize('member'), getMemberProfile);
router.patch('/member/profile', authenticate, authorize('member'), updateMemberProfile);
router.patch('/member/change-password', authenticate, authorize('member'), changeMemberPassword);
router.get('/member/investment', authenticate, authorize('member'), getMemberInvestment);

// ── Agent dashboard ───────────────────────────────────────────────
router.get('/agent/profile',     authenticate, authorize('agent'), getAgentProfile);
router.get('/agent/members',     authenticate, authorize('agent'), getAgentMembers);
router.get('/agent/commissions', authenticate, authorize('agent'), getAgentCommissions);

// ── Manager / Admin ───────────────────────────────────────────────
router.get('/admin/members',              authenticate, authorize('manager','super_admin'), adminListMembers);
router.patch('/admin/members/:id/status', authenticate, authorize('manager','super_admin'), adminUpdateMemberStatus);
router.get('/admin/agents',               authenticate, authorize('manager','super_admin'), adminListAgents);
router.patch('/admin/agents/:id/status',  authenticate, authorize('manager','super_admin'), adminUpdateAgentStatus);

// Optimizing the heavy dashboard metrics call down from 10+ seconds
router.get('/admin/overview', authenticate, authorize('manager','super_admin'), async (req, res) => {
  const cacheKey = 'airsp:admin:overview_stats';
  
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback */ }

    if (redisClient) {
      const cached = await redisClient.get(cacheKey);
      if (cached) return res.json({ status: 'success', data: JSON.parse(cached), source: 'cache' });
    }

    const [members, agents, factories, revenue] = await Promise.all([
      query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status='approved') AS approved,
                   COUNT(*) FILTER (WHERE status='pending')  AS pending FROM members`),
      query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status='approved') AS approved FROM agents`),
      query(`SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE status='active') AS active,
                   SUM(investment_amount) AS total_invested FROM factories`),
      query(`SELECT SUM(amount) AS total FROM airsp_account WHERE ledger_date >= CURRENT_DATE - 30`),
    ]);

    const dashboardData = {
      members:     members.rows[0],
      agents:      agents.rows[0],
      factories:   factories.rows[0],
      revenue_30d: revenue.rows[0],
    };

    if (redisClient) await redisClient.setEx(cacheKey, CACHE_1_HOUR, JSON.stringify(dashboardData));

    return res.json({ status: 'success', data: dashboardData });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

// ── Exchange rates (manager) ──────────────────────────────────────
router.post('/exchange-rates', authenticate, authorize('manager','super_admin'), async (req, res) => {
  const { base_currency, target_currency, rate } = req.body;
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback */ }

    await query(`
      INSERT INTO exchange_rates (base_currency, target_currency, rate, effective_date)
      VALUES ($1,$2,$3,CURRENT_DATE)
      ON CONFLICT (base_currency,target_currency,effective_date) DO UPDATE SET rate=EXCLUDED.rate`,
      [base_currency||'NGN', target_currency, rate]);
    
    if (redisClient) await redisClient.del('airsp:finance:exchange_rates');

    return res.json({ status:'success', message:'Exchange rate updated.' });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/exchange-rates', async (req, res) => {
  const cacheKey = 'airsp:finance:exchange_rates';
  try {
    let redisClient;
    try { redisClient = getRedis(); } catch { /* Fallback */ }

    if (redisClient) {
      const cached = await redisClient.get(cacheKey);
      if (cached) return res.json({ status: 'success', data: JSON.parse(cached), source: 'cache' });
    }

    const { rows } = await query(`
      SELECT DISTINCT ON (target_currency)
        base_currency, target_currency, rate, effective_date
      FROM exchange_rates
      ORDER BY target_currency, effective_date DESC`);

    if (redisClient && rows.length > 0) await redisClient.setEx(cacheKey, CACHE_1_HOUR, JSON.stringify(rows));
    return res.json({ status:'success', data: rows });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

router.get('/chat/messages',                authenticate, getMessages);
router.post('/chat/messages',               authenticate, sendMessage);
router.delete('/chat/messages/:id',         authenticate, deleteMessage);
router.patch('/chat/messages/:id/pin',      authenticate, authorize('manager','super_admin'), pinMessage);
router.get('/chat/room',                    authenticate, getRoomInfo);
router.patch('/chat/rooms/:room/lock',      authenticate, authorize('manager','super_admin'), setRoomLock);
router.post('/chat/announce',               authenticate, authorize('manager','super_admin'), broadcastAnnouncement);

export default router;  
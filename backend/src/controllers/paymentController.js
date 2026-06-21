import axios from 'axios';
import crypto from 'crypto';
import { query, getClient } from '../config/database.js';

const PAYSTACK_BASE = 'https://api.paystack.co';
const PAYSTACK_KEY  = process.env.PAYSTACK_SECRET_KEY;

const generateTxCode = () => `TX${Date.now()}${Math.random().toString(36).slice(2,8).toUpperCase()}`;

// ── Initialise payment (Paystack) ────────────────────────────────
// export const initiatePayment = async (req, res) => {
//   try {
//     const { factory_id, slots, currency: requestedCurrency } = req.body;
//     const memberId = req.user.id;

//     // 🟢 FIXED: Added ::uuid cast to $1 for factory verification
//     const factoryRes = await query(
//       'SELECT id, factory_name, unit_price, currency, available_slots, status FROM factories WHERE id=$1::uuid',
//       [factory_id]
//     );
//     const factory = factoryRes.rows[0];
//     if (!factory)                    return res.status(404).json({ status: 'error', message: 'Factory not found.' });
//     if (factory.status !== 'active') return res.status(400).json({ status: 'error', message: 'Factory is not accepting investments.' });
//     if (factory.available_slots < slots) return res.status(400).json({ status: 'error', message: `Only ${factory.available_slots} slots available.` });

//     // 🟢 FIXED: Added ::uuid cast to $1 for member validation
//     const memberRes = await query('SELECT email, preferred_currency FROM members WHERE id=$1::uuid', [memberId]);
//     const member    = memberRes.rows[0];

//     // Resolve currency and FX rate
//     const currency = requestedCurrency || member.preferred_currency || factory.currency || 'NGN';
//     let fxRate = 1;
//     if (currency !== factory.currency) {
//       const fxRes = await query(
//         `SELECT rate FROM exchange_rates
//          WHERE base_currency=$1 AND target_currency=$2
//          ORDER BY effective_date DESC LIMIT 1`,
//         [factory.currency, currency]
//       );
//       if (fxRes.rows[0]) fxRate = parseFloat(fxRes.rows[0].rate);
//     }

//     const amountNGN  = parseFloat(factory.unit_price) * slots;
//     const amount     = Math.round(amountNGN * fxRate * 100); // in kobo/lowest unit
//     const txCode     = generateTxCode();

//     // Create pending payment record
//     // 🟢 FIXED: Added ::uuid cast to $1 (member_id) and $2 (factory_id)
//     await query(`
//       INSERT INTO payments
//         (member_id, factory_id, transaction_code, amount, currency, amount_ngn, fx_rate, slots, status)
//       VALUES ($1::uuid,$2::uuid,$3,$4,$5,$6,$7,$8,'pending')
//     `, [memberId, factory_id, txCode, amount/100, currency, amountNGN, fxRate, slots]);

//     // Initiate with Paystack
//     const psRes = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, {
//       email:     member.email,
//       amount,
//       currency,
//       reference: txCode,
//       metadata: {
//         factory_id,
//         slots,
//         member_id: memberId,
//         factory_name: factory.factory_name,
//       },
//       callback_url: `${process.env.FRONTEND_URL}/investment/verify?ref=${txCode}`,
//     }, {
//       headers: { Authorization: `Bearer ${PAYSTACK_KEY}` },
//     });

//     const { authorization_url, access_code, reference } = psRes.data.data;

//     // Update reference
//     await query('UPDATE payments SET reference=$1 WHERE transaction_code=$2', [reference, txCode]);

//     res.json({
//       status: 'success',
//       data: {
//         authorization_url,
//         access_code,
//         reference,
//         transaction_code: txCode,
//         amount:    amount/100,
//         currency,
//         slots,
//       },
//     });
//   } catch (err) {
//     console.error('initiatePayment error:', err.response?.data || err.message);
//     res.status(500).json({ status: 'error', message: 'Failed to initiate payment.' });
//   }
// };
// ── Updated initiatePayment inside backend/src/controllers/paymentController.js ───────
export const initiatePayment = async (req, res) => {
  try {
    const { factory_id, slots, currency: requestedCurrency, splits } = req.body;
    const memberId = req.user.id;

    // 1. Fetch factory information
    // Note: Adjusted the $1 query parameters cast from your code to drop ::uuid 
    // because factories.id is an integer (SERIAL) according to your SQL layout.
    const factoryRes = await query(
      'SELECT id, factory_name, unit_price, currency, available_slots, status FROM factories WHERE id=$1',
      [factory_id]
    );
    const factory = factoryRes.rows[0];
    if (!factory)                return res.status(404).json({ status: 'error', message: 'Factory not found.' });
    if (factory.status !== 'active') return res.status(400).json({ status: 'error', message: 'Factory is not accepting investments.' });
    if (factory.available_slots < slots) return res.status(400).json({ status: 'error', message: `Only ${factory.available_slots} slots available.` });

    // 2. Fetch primary member details
    const memberRes = await query('SELECT email, preferred_currency FROM members WHERE id=$1::uuid', [memberId]);
    const member    = memberRes.rows[0];

    // 3. Resolve currency configurations and FX calculations
    const currency = requestedCurrency || member.preferred_currency || factory.currency || 'NGN';
    let fxRate = 1;
    if (currency !== factory.currency) {
      const fxRes = await query(
        `SELECT rate FROM exchange_rates
         WHERE base_currency=$1 AND target_currency=$2
         ORDER BY effective_date DESC LIMIT 1`,
        [factory.currency, currency]
      );
      if (fxRes.rows[0]) fxRate = parseFloat(fxRes.rows[0].rate);
    }

    const amountNGN  = parseFloat(factory.unit_price) * slots;
    
    // ── CASE A: MERGER GROUP RATIO SPLIT FLOW ──────────────────────────────────────────
    if (splits && Array.isArray(splits) && splits.length > 0) {
      const groupPaymentRef = `GRP-PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      
      // Batch insert a pending checkout invoice entry for each member in the split layout
      const splitInvoicePromises = splits.map((item) => {
        const itemTxCode = generateTxCode();
        const itemAmountNGN = amountNGN * Number(item.ratio_percentage);
        const itemSlotsAllocated = Math.round(slots * Number(item.ratio_percentage));

        return query(`
          INSERT INTO payments
            (member_id, factory_id, transaction_code, group_payment_reference, amount, currency, amount_ngn, fx_rate, slots, status)
          VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
        `, [
          item.member_id, 
          factory_id, 
          itemTxCode, 
          groupPaymentRef, 
          item.split_amount, // Clean base currency amount verified by your middleware
          currency, 
          itemAmountNGN, 
          fxRate, 
          itemSlotsAllocated
        ]);
      });

      await Promise.all(splitInvoicePromises);

      return res.status(201).json({
        status: 'success',
        message: 'Group split payments generated successfully.',
        data: {
          group_payment_reference: groupPaymentRef,
          total_amount: (amountNGN * fxRate),
          currency,
          slots
        }
      });
    }

    // ── CASE B: SOLO INVESTOR FLOW (YOUR ORIGINAL LOGIC) ──────────────────────────────
    const amount = Math.round(amountNGN * fxRate * 100); // in kobo
    const txCode = generateTxCode();

    await query(`
      INSERT INTO payments
        (member_id, factory_id, transaction_code, amount, currency, amount_ngn, fx_rate, slots, status)
      VALUES ($1::uuid,$2,$3,$4,$5,$6,$7,$8,'pending')
    `, [memberId, factory_id, txCode, amount/100, currency, amountNGN, fxRate, slots]);

    // Handshake integration initialization to Paystack
    const psRes = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, {
      email:     member.email,
      amount,
      currency,
      reference: txCode,
      metadata: {
        factory_id,
        slots,
        member_id: memberId,
        factory_name: factory.factory_name,
      },
      callback_url: `${process.env.FRONTEND_URL}/investment/verify?ref=${txCode}`,
    }, {
      headers: { Authorization: `Bearer ${PAYSTACK_KEY}` },
    });

    const { authorization_url, access_code, reference } = psRes.data.data;

    await query('UPDATE payments SET reference=$1 WHERE transaction_code=$2', [reference, txCode]);

    return res.json({
      status: 'success',
      data: {
        authorization_url,
        access_code,
        reference,
        transaction_code: txCode,
        amount:    amount/100,
        currency,
        slots,
      },
    });

  } catch (err) {
    console.error('initiatePayment error:', err.response?.data || err.message);
    return res.status(500).json({ status: 'error', message: 'Failed to initiate payment.' });
  }
};

// ── Verify payment (called from frontend after redirect) ─────────
export const verifyPayment = async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { reference } = req.query;

    const psRes = await axios.get(`${PAYSTACK_BASE}/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_KEY}` },
    });

    const txData = psRes.data.data;
    if (txData.status !== 'success') {
      return res.status(400).json({ status: 'error', message: 'Payment was not successful.' });
    }

    const paymentRes = await client.query(
      'SELECT * FROM payments WHERE reference=$1 AND status=$2',
      [reference, 'pending']
    );
    const payment = paymentRes.rows[0];
    if (!payment) return res.status(400).json({ status: 'error', message: 'Payment record not found or already processed.' });

    const { member_id, factory_id, slots, amount, amount_ngn } = payment;

    // Mark payment approved
    await client.query(
      `UPDATE payments SET status='approved', payment_date=CURRENT_DATE, gateway_response=$1 WHERE reference=$2`,
      [JSON.stringify(txData), reference]
    );

    // Update investment record
    // 🟢 FIXED: Added ::uuid cast to $3 (factory_id) and $4 (member_id)
    await client.query(`
      UPDATE investments
      SET units    = units + $1,
          balance  = balance + $2,
          status   = 'active',
          subscription = 'active',
          factory_id = $3::uuid
      WHERE member_id = $4::uuid
    `, [slots, amount_ngn, factory_id, member_id]);

    // Deduct factory slots
    // 🟢 FIXED: Added ::uuid cast to $3 (factory id)
    await client.query(`
      UPDATE factories
      SET available_slots  = available_slots - $1,
          investment_amount = investment_amount + $2
      WHERE id = $3::uuid
    `, [slots, amount_ngn, factory_id]);

    // Upsert factory_members
    // 🟢 FIXED: Added ::uuid cast to $1 (factory_id) and $2 (member_id)
    await client.query(`
      INSERT INTO factory_members (factory_id, member_id, status)
      VALUES ($1::uuid,$2::uuid,'active')
      ON CONFLICT (factory_id, member_id) DO UPDATE SET status='active'
    `, [factory_id, member_id]);

    // Platform 8% fee
    // 🟢 FIXED: Added ::uuid cast to $1 (factory id)
    const airspCut = amount_ngn * 0.08;
    await client.query(`
      INSERT INTO airsp_account (factory_id, amount, ledger_date)
      VALUES ($1::uuid,$2,CURRENT_DATE)
      ON CONFLICT (factory_id, ledger_date) DO UPDATE SET amount = airsp_account.amount + EXCLUDED.amount
    `, [factory_id, airspCut]);

    // Agent 2% commission
    // 🟢 FIXED: Added ::uuid cast to $1 (member id look up)
    const agentRes = await client.query('SELECT agent_id FROM members WHERE id=$1::uuid', [member_id]);
    const agentId  = agentRes.rows[0]?.agent_id;
    if (agentId) {
      const agentCut = amount_ngn * 0.02;
      await client.query(`
        UPDATE agents SET commission_total = commission_total + $1 WHERE agent_id = $2
      `, [agentCut, agentId]);
      
      // 🟢 FIXED: Added ::uuid cast to $2 (member_id) and $3 (factory_id)
      await client.query(`
        INSERT INTO agent_commissions (agent_id, member_id, factory_id, amount, ledger_date)
        VALUES ($1,$2::uuid,$3::uuid,$4,CURRENT_DATE)
        ON CONFLICT (agent_id, factory_id, ledger_date)
        DO UPDATE SET amount = agent_commissions.amount + EXCLUDED.amount
      `, [agentId, member_id, factory_id, agentCut]);
    }

    await client.query('COMMIT');

    res.json({
      status: 'success',
      message: 'Investment confirmed.',
      data: { slots, amount: amount_ngn, factory_id },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('verifyPayment error:', err.response?.data || err.message);
    res.status(500).json({ status: 'error', message: 'Payment verification failed.' });
  } finally {
    client.release();
  }
};

// ── Paystack webhook ─────────────────────────────────────────────
export const paystackWebhook = async (req, res) => {
  try {
    const hash = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ message: 'Invalid signature.' });
    }

    const { event, data } = req.body;
    res.sendStatus(200); // Acknowledge immediately

    if (event === 'charge.success') {
      console.log('📣 Paystack webhook: charge.success for', data.reference);
    }
  } catch (err) {
    console.error('paystackWebhook error:', err);
    res.sendStatus(200); // Always 200 to Paystack
  }
};

// ── Member payment history ───────────────────────────────────────
export const getPaymentHistory = async (req, res) => {
  try {
    const memberId = req.user.id;
    // 🟢 FIXED: Added ::uuid cast to $1 to handle the user ID format string gracefully
    const { rows } = await query(`
      SELECT
        p.id, p.transaction_code, p.reference, p.amount, p.currency,
        p.amount_ngn, p.slots, p.status, p.payment_date, p.created_at,
        f.factory_name, f.thumbnail_url,
        ac.name AS country_name, ac.currency_symbol
      FROM payments p
      LEFT JOIN factories f ON p.factory_id = f.id
      LEFT JOIN africa_countries ac ON f.country_id = ac.id
      WHERE p.member_id = $1::uuid
      ORDER BY p.created_at DESC
      LIMIT 50
    `, [memberId]);

    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('getPaymentHistory error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch payment history.' });
  }
};
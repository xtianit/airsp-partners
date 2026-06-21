import { query } from '../config/database.js';

// ── Agent profile ────────────────────────────────────────────────
export const getAgentProfile = async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT
        a.id, a.agent_id, a.agency_name, a.email, a.phone,
        a.status, a.level, a.commission_total,
        a.mfa_enabled, a.mfa_method, a.avatar_url,
        a.created_at, a.updated_at,
        ac.name AS country_name, ac.code AS country_code,
        ac.currency_symbol, ac.phone_code
      FROM agents a
      LEFT JOIN africa_countries ac ON a.country_id = ac.id
      WHERE a.id = $1
    `, [req.user.id]);

    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Agent not found.' });
    res.json({ status: 'success', data: rows[0] });
  } catch (err) {
    console.error('getAgentProfile error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch profile.' });
  }
};

// ── Agent's referred members ─────────────────────────────────────
export const getAgentMembers = async (req, res) => {
  try {
    // Get agent_id string for the authenticated agent
    const agentRes = await query('SELECT agent_id FROM agents WHERE id = $1', [req.user.id]);
    const agentId  = agentRes.rows[0]?.agent_id;
    if (!agentId) return res.status(404).json({ status: 'error', message: 'Agent not found.' });

    const { rows } = await query(`
      SELECT
        m.id, m.firstname, m.lastname, m.email, m.phone,
        m.status, m.created_at,
        ac.name AS country_name, ac.code AS country_code,
        i.balance, i.units, i.status AS inv_status,
        i.factory_id,
        f.factory_name
      FROM members m
      LEFT JOIN africa_countries ac ON m.country_id = ac.id
      LEFT JOIN investments       i  ON i.member_id  = m.id
      LEFT JOIN factories         f  ON f.id          = i.factory_id
      WHERE m.agent_id = $1
      ORDER BY m.created_at DESC
    `, [agentId]);

    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('getAgentMembers error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch members.' });
  }
};

// ── Agent commission ledger ──────────────────────────────────────
export const getAgentCommissions = async (req, res) => {
  try {
    const agentRes = await query('SELECT agent_id FROM agents WHERE id = $1', [req.user.id]);
    const agentId  = agentRes.rows[0]?.agent_id;
    if (!agentId) return res.status(404).json({ status: 'error', message: 'Agent not found.' });

    const { rows } = await query(`
      SELECT
        ac.id, ac.amount, ac.currency, ac.ledger_date, ac.created_at,
        f.factory_name, f.id AS factory_id
      FROM agent_commissions ac
      LEFT JOIN factories f ON ac.factory_id = f.id
      WHERE ac.agent_id = $1
      ORDER BY ac.ledger_date DESC
      LIMIT 200
    `, [agentId]);

    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('getAgentCommissions error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch commissions.' });
  }
};

// ── Admin: list all agents ────────────────────────────────────────
export const adminListAgents = async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT
        a.id, a.agent_id, a.agency_name, a.email, a.phone,
        a.status, a.level, a.commission_total, a.created_at,
        ac.name AS country_name, ac.code AS country_code,
        COUNT(m.id) AS member_count
      FROM agents a
      LEFT JOIN africa_countries ac ON a.country_id = ac.id
      LEFT JOIN members          m  ON m.agent_id   = a.agent_id
      GROUP BY a.id, ac.name, ac.code
      ORDER BY a.created_at DESC
    `);
    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('adminListAgents error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch agents.' });
  }
};

// ── Admin: update agent status ────────────────────────────────────
export const adminUpdateAgentStatus = async (req, res) => {
  try {
    const { id }     = req.params;
    const { status } = req.body;
    const allowed    = ['approved', 'pending', 'suspended'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid status.' });
    }
    const { rows } = await query(
      'UPDATE agents SET status = $1 WHERE id = $2 RETURNING id, email, status',
      [status, id]
    );
    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Agent not found.' });
    res.json({ status: 'success', message: `Agent ${status}.`, data: rows[0] });
  } catch (err) {
    console.error('adminUpdateAgentStatus error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update agent.' });
  }
};

import bcrypt from 'bcryptjs';
import { query, getClient } from '../config/database.js';
import { encryptData } from '../utils/crypto.js';
import { getCountryIdByCode } from '../utils/geoUtils.js';

// ── GET profile ──────────────────────────────────────────────────
export const getMemberProfile = async (req, res) => {
  try {
    // 🟢 FIXED: Added ::uuid cast to $1
    const { rows } = await query(`
      SELECT
        m.id, m.transaction_code, m.reg_type, m.merger_group_id,
        m.firstname, m.lastname, m.email, m.phone,
        m.sex, m.dob, m.marital, m.occupation,
        m.address, m.nok_name, m.nok_phone,
        m.status, m.role, m.email_verified,
        m.mfa_enabled, m.mfa_method,
        m.avatar_url, m.preferred_currency,
        m.created_at, m.updated_at, m.agent_id,
        ac.name  AS country_name,
        ac.code  AS country_code,
        ac.currency_symbol,
        ac.phone_code
      FROM members m
      LEFT JOIN africa_countries ac ON m.country_id = ac.id
      WHERE m.id = $1::uuid
    `, [req.user.id]);

    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Member not found.' });
    res.json({ status: 'success', data: rows[0] });
  } catch (err) {
    console.error('getMemberProfile error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch profile.' });
  }
};

// ── PATCH profile ────────────────────────────────────────────────
export const updateMemberProfile = async (req, res) => {
  try {
    const {
      firstname, lastname, phone,
      occupation, address,
      country_code, preferred_currency,
      nok_name, nok_phone,
    } = req.body;

    const countryId = country_code ? await getCountryIdByCode(country_code) : undefined;

    // Build dynamic SET clause
    const fields = {
      firstname, lastname, phone,
      occupation, address,
      preferred_currency,
      nok_name, nok_phone,
    };
    if (countryId) fields.country_id = countryId;

    const sets = [];
    const vals = [];
    let   idx  = 1;

    for (const [key, val] of Object.entries(fields)) {
      if (val !== undefined) {
        sets.push(`${key} = $${idx++}`);
        vals.push(val);
      }
    }

    if (!sets.length) {
      return res.status(400).json({ status: 'error', message: 'No valid fields provided.' });
    }

    vals.push(req.user.id);
    // 🟢 FIXED: Added ::uuid cast to the dynamic conditional ID index placeholder
    await query(
      `UPDATE members SET ${sets.join(', ')} WHERE id = $${idx}::uuid`,
      vals
    );

    res.json({ status: 'success', message: 'Profile updated successfully.' });
  } catch (err) {
    console.error('updateMemberProfile error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update profile.' });
  }
};

// ── Change password ──────────────────────────────────────────────
export const changeMemberPassword = async (req, res) => {
  try {
    const { old_password, new_password } = req.body;
    if (!old_password || !new_password) {
      return res.status(400).json({ status: 'error', message: 'Both old and new password are required.' });
    }
    if (new_password.length < 8) {
      return res.status(400).json({ status: 'error', message: 'New password must be at least 8 characters.' });
    }

    // 🟢 FIXED: Added ::uuid cast to $1
    const { rows } = await query('SELECT psw_hash FROM members WHERE id = $1::uuid', [req.user.id]);
    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Member not found.' });

    const valid = await bcrypt.compare(old_password, rows[0].psw_hash);
    if (!valid) return res.status(401).json({ status: 'error', message: 'Current password is incorrect.' });

    const newHash = await bcrypt.hash(new_password, 12);
    // 🟢 FIXED: Added ::uuid cast to $2
    await query('UPDATE members SET psw_hash = $1 WHERE id = $2::uuid', [newHash, req.user.id]);

    res.json({ status: 'success', message: 'Password changed successfully.' });
  } catch (err) {
    console.error('changeMemberPassword error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to change password.' });
  }
};

// ── GET investment (with factory detail) ─────────────────────────
export const getMemberInvestment = async (req, res) => {
  try {
    // 🟢 FIXED: Added ::uuid cast to $1
    const { rows } = await query(`
      SELECT
        i.id, i.member_id, i.factory_id, i.transaction_code,
        i.acc_number, i.units, i.balance, i.currency,
        i.status, i.subscription, i.created_at, i.updated_at,
        f.factory_name, f.thumbnail_url, f.unit_price,
        f.currency AS factory_currency,
        f.status   AS factory_status,
        f.total_slots, f.available_slots, f.investment_goal, f.investment_amount,
        ac.name    AS country_name,
        ac.currency_symbol
      FROM investments i
      LEFT JOIN factories f ON i.factory_id = f.id
      LEFT JOIN africa_countries ac ON f.country_id = ac.id
      WHERE i.member_id = $1::uuid
      ORDER BY i.created_at DESC
    `, [req.user.id]);

    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('getMemberInvestment error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch investment.' });
  }
};

// ── Admin: update member status ───────────────────────────────────
export const adminUpdateMemberStatus = async (req, res) => {
  try {
    const { id }     = req.params;
    const { status } = req.body;
    const allowed    = ['approved', 'pending', 'suspended', 'banned'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ status: 'error', message: 'Invalid status value.' });
    }
    // 🟢 FIXED: Added ::uuid cast to $2 (the member being updated)
    const { rows } = await query(
      `UPDATE members SET status = $1 WHERE id = $2::uuid RETURNING id, email, status`,
      [status, id]
    );
    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Member not found.' });

    // Audit log
    // 🟢 FIXED: Added ::uuid cast to $1 (the admin user id) and $3 (the entity id reference)
    await query(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity, entity_id, new_data)
       VALUES ($1::uuid, $2, 'update_member_status', 'members', $3::uuid, $4)`,
      [req.user.id, req.user.role, id, JSON.stringify({ status })]
    ).catch(() => {});

    res.json({ status: 'success', message: `Member ${status}.`, data: rows[0] });
  } catch (err) {
    console.error('adminUpdateMemberStatus error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update status.' });
  }
};

// ── Admin: list all members ───────────────────────────────────────
// export const adminListMembers = async (req, res) => {
//   try {
//     const { status, country, search, page = 1, limit = 20 } = req.query;
//     const offset = (parseInt(page) - 1) * parseInt(limit);
//     const vals   = [parseInt(limit), offset];
//     let   where  = 'WHERE 1=1';
//     let   idx    = 3;

//     if (status)  { where += ` AND m.status = $${idx++}`;     vals.push(status); }
//     if (country) { where += ` AND ac.code = $${idx++}`;      vals.push(country.toUpperCase()); }
//     if (search)  {
//       where += ` AND (m.firstname ILIKE $${idx} OR m.lastname ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx})`;
//       vals.push(`%${search}%`);
//       idx++;
//     }

//     const { rows } = await query(`
//       SELECT
//         m.id, m.firstname, m.lastname, m.email, m.phone,
//         m.status, m.role, m.created_at, m.transaction_code,
//         m.agent_id,
//         ac.name AS country_name, ac.code AS country_code,
//         i.balance, i.units, i.status AS inv_status
//       FROM members m
//       LEFT JOIN africa_countries ac ON m.country_id = ac.id
//       LEFT JOIN investments       i  ON i.member_id  = m.id
//       ${where}
//       ORDER BY m.created_at DESC
//       LIMIT $1 OFFSET $2
//     `, vals);

//     res.json({ status: 'success', data: rows });
//   } catch (err) {
//     console.error('adminListMembers error:', err);
//     res.status(500).json({ status: 'error', message: 'Failed to fetch members.' });
//   }
// };
// ── Admin: list all members ───────────────────────────────────────
// export const adminListMembers = async (req, res) => {
//   try {
//     const { status, country, search, page = 1, limit = 20 } = req.query;
    
//     // 1. Explicitly parse and normalize limit and offset as numbers
//     const parsedLimit = parseInt(limit, 10) || 20;
//     const parsedPage  = parseInt(page, 10) || 1;
//     const offset      = (parsedPage - 1) * parsedLimit;
    
//     // 2. Initialize variables array with type-guaranteed integers for $1 and $2
//     const vals = [parsedLimit, offset];
    
//     let where = 'WHERE 1=1';
//     let idx   = 3; // Dynamic params start at $3

//     if (status) { 
//       where += ` AND m.status = $${idx++}`; 
//       vals.push(status); 
//     }
//     if (country) { 
//       where += ` AND ac.code = $${idx++}`; 
//       vals.push(country.toUpperCase()); 
//     }
//     if (search) {
//       where += ` AND (m.firstname ILIKE $${idx} OR m.lastname ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx})`;
//       vals.push(`%${search}%`);
//       idx++;
//     }

//     // 3. Execute query with safely structured parameter array
//     const { rows } = await query(`
//       SELECT
//         m.id, m.firstname, m.lastname, m.email, m.phone,
//         m.status, m.role, m.created_at, m.transaction_code,
//         m.agent_id,
//         ac.name AS country_name, ac.code AS country_code,
//         i.balance, i.units, i.status AS inv_status
//       FROM members m
//       LEFT JOIN africa_countries ac ON m.country_id = ac.id
//       LEFT JOIN investments       i  ON i.member_id  = m.id
//       ${where}
//       ORDER BY m.created_at DESC
//       LIMIT $1 OFFSET $2
//     `, vals);

//     res.json({ status: 'success', data: rows });
//   } catch (err) {
//     console.error('adminListMembers error:', err);
//     res.status(500).json({ status: 'error', message: 'Failed to fetch members.' });
//   }
// };
// ── Admin: list all members ───────────────────────────────────────
// export const adminListMembers = async (req, res) => {
//   try {
//     const { status, country, search, page = 1, limit = 20 } = req.query;
    
//     // 1. Explicitly parse and normalize limit and offset as Base-10 numbers
//     const parsedLimit = parseInt(limit, 10) || 20;
//     const parsedPage  = parseInt(page, 10) || 1;
//     const offset      = (parsedPage - 1) * parsedLimit;
    
//     // 2. Build parameter array containing clean BigInt-compatible numbers for $1 and $2
//     const vals = [parsedLimit, offset];
    
//     let where = 'WHERE 1=1';
//     let idx   = 3; // Dynamic filter parameters begin at position $3

//     if (status) { 
//       where += ` AND m.status = $${idx++}`; 
//       vals.push(status); 
//     }
//     if (country) { 
//       where += ` AND ac.code = $${idx++}`; 
//       vals.push(country.toUpperCase()); 
//     }
//     if (search) {
//       where += ` AND (m.firstname ILIKE $${idx} OR m.lastname ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx})`;
//       vals.push(`%${search}%`);
//       idx++;
//     }

//     // 3. Execute with numeric integers bound to LIMIT and OFFSET
//     const { rows } = await query(`
//       SELECT
//         m.id, m.firstname, m.lastname, m.email, m.phone,
//         m.status, m.role, m.created_at, m.transaction_code,
//         m.agent_id,
//         ac.name AS country_name, ac.code AS country_code,
//         i.balance, i.units, i.status AS inv_status
//       FROM members m
//       LEFT JOIN africa_countries ac ON m.country_id = ac.id
//       LEFT JOIN investments       i  ON i.member_id  = m.id
//       ${where}
//       ORDER BY m.created_at DESC
//       LIMIT $1 OFFSET $2
//     `, vals);

//     res.json({ status: 'success', data: rows });
//   } catch (err) {
//     console.error('adminListMembers error:', err);
//     res.status(500).json({ status: 'error', message: 'Failed to fetch members.' });
//   }
// };
// ── Admin: list all members ───────────────────────────────────────
// export const adminListMembers = async (req, res) => {
//   try {
//     // 1. Extract raw query strings, but rename them so they don't conflict
//     const rawStatus = req.query.status;
//     const rawCountry = req.query.country;
//     const rawSearch = req.query.search;
    
//     // 2. FORCE clean numbers with entirely new variable names
//     const parsedLimit = parseInt(req.query.limit, 10) || 20;
//     const parsedPage  = parseInt(req.query.page, 10) || 1;
//     const computedOffset = (parsedPage - 1) * parsedLimit;
    
//     // 3. Bind the clean numbers directly to positions $1 and $2
//     const vals = [parsedLimit, computedOffset];
    
//     let where = 'WHERE 1=1';
//     let idx   = 3;

//     if (rawStatus)  { where += ` AND m.status = $${idx++}`;     vals.push(rawStatus); }
//     if (rawCountry) { where += ` AND ac.code = $${idx++}`;      vals.push(rawCountry.toUpperCase()); }
//     if (rawSearch)  {
//       where += ` AND (m.firstname ILIKE $${idx} OR m.lastname ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx})`;
//       vals.push(`%${rawSearch}%`);
//       idx++;
//     }

//     const { rows } = await query(`
//       SELECT
//         m.id, m.firstname, m.lastname, m.email, m.phone,
//         m.status, m.role, m.created_at, m.transaction_code,
//         m.agent_id,
//         ac.name AS country_name, ac.code AS country_code,
//         i.balance, i.units, i.status AS inv_status
//       FROM members m
//       LEFT JOIN africa_countries ac ON m.country_id = ac.id
//       LEFT JOIN investments       i  ON i.member_id  = m.id
//       ${where}
//       ORDER BY m.created_at DESC
//       LIMIT $1 OFFSET $2
//     `, vals);

//     res.json({ status: 'success', data: rows });
//   } catch (err) {
//     console.error('adminListMembers error:', err);
//     res.status(500).json({ status: 'error', message: 'Failed to fetch members.' });
//   }
// };

// ── Admin: list all members ───────────────────────────────────────
export const adminListMembers = async (req, res) => {
  try {
    const { status, country, search, page = 1, limit = 20 } = req.query;
    
    // 1. Initialize parameter tracking variables
    const vals = [];
    let idx = 1;
    let where = 'WHERE 1=1';

    // 2. Dynamic Text Filters Processed First ($1, $2, etc.)
    if (status) { 
      where += ` AND m.status = $${idx++}`; 
      vals.push(status); 
    }
    if (country) { 
      where += ` AND ac.code = $${idx++}`; 
      vals.push(country.toUpperCase()); 
    }
    if (search) {
      where += ` AND (m.firstname ILIKE $${idx} OR m.lastname ILIKE $${idx} OR m.email ILIKE $${idx} OR m.phone ILIKE $${idx})`;
      vals.push(`%${search}%`);
      idx++;
    }

    // 3. Force base-10 numerical calculations for limits
    const parsedLimit = parseInt(limit, 10) || 20;
    const parsedPage  = parseInt(page, 10) || 1;
    const computedOffset = (parsedPage - 1) * parsedLimit;

    const limitIdx = idx++;
const offsetIdx = idx++;

vals.push(parsedLimit);
vals.push(computedOffset);

// Update your SQL query text to use explicit type-casting:
const { rows } = await query(`
  SELECT
    m.id, m.firstname, m.lastname, m.email, m.phone,
    m.status, m.role, m.created_at, m.transaction_code,
    m.agent_id,
    ac.name AS country_name, ac.code AS country_code,
    i.balance, i.units, i.status AS inv_status
  FROM members m
  LEFT JOIN africa_countries ac ON m.country_id = ac.id
  LEFT JOIN investments       i  ON i.member_id  = m.id
  ${where}
  ORDER BY m.created_at DESC
  LIMIT $${limitIdx}::bigint OFFSET $${offsetIdx}::bigint
`, vals);
    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('adminListMembers error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch members.' });
  }
};
import { query, getClient } from '../config/database.js';
import { getRedis } from '../config/redis.js';

// ── List all active factories (public, paginated, filterable) ────
// export const listFactories = async (req, res) => {
//   try {
//     const { page = 1, limit = 12, country, sector, status = 'active', search } = req.query;
//     const offset  = (parseInt(page) - 1) * parseInt(limit);
//     const showAll = !status || status === 'all';

//     // Always put LIMIT and OFFSET last so their positions are predictable
//     // status (if filtering) = $1, then filters, then LIMIT, OFFSET at end
//     const filterValues = [];
//     let   filterSQL    = '';
//     let   paramIdx     = showAll ? 1 : 2; // $1 is status when filtering

//     if (country) { filterSQL += ` AND ac.code = $${paramIdx++}`;  filterValues.push(country.toUpperCase()); }
//     if (sector)  { filterSQL += ` AND f.sector_id::text = $${paramIdx++}`; filterValues.push(String(parseInt(sector))); }
//     if (search)  {
//       filterSQL += ` AND (f.factory_name ILIKE $${paramIdx} OR f.description ILIKE $${paramIdx})`;
//       filterValues.push(`%${search}%`);
//       paramIdx++;
//     }

//     // Build final values array
//     // Cast LIMIT and OFFSET using ::int in SQL so RPC text params are accepted
//     const limitIdx  = paramIdx;
//     const offsetIdx = paramIdx + 1;
//     const values = showAll
//       ? [...filterValues, String(parseInt(limit)), String(offset)]
//       : [status, ...filterValues, String(parseInt(limit)), String(offset)];

//     const whereClause = showAll
//       ? `WHERE 1=1${filterSQL}`
//       : `WHERE f.status::text = $1${filterSQL}`;

//     const sql = `
//       SELECT
//         f.id, f.factory_name, f.slug, f.description, f.thumbnail_url,
//         f.investment_goal, f.investment_amount, f.unit_price, f.currency,
//         f.total_slots, f.available_slots, f.factory_size, f.featured,
//         f.status, f.date_created,
//         ac.name  AS country_name, ac.code AS country_code, ac.currency_symbol,
//         s.name   AS sector_name,
//         i.name   AS industry_name,
//         ROUND((f.investment_amount / NULLIF(f.investment_goal,0)) * 100, 1) AS funded_pct,
//         (SELECT COUNT(*) FROM factory_members fm WHERE fm.factory_id = f.id AND fm.status='active') AS investor_count
//       FROM factories f
//       LEFT JOIN africa_countries ac ON f.country_id = ac.id
//       LEFT JOIN sectors           s  ON f.sector_id  = s.id
//       LEFT JOIN industries        i  ON f.industry_id = i.id
//       ${whereClause}
//       ORDER BY f.featured DESC, f.date_created DESC
//       LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int
//     `;

//     const countValues = showAll ? filterValues : [status, ...filterValues];
//     const countSQL = `
//       SELECT COUNT(*) AS total FROM factories f
//       LEFT JOIN africa_countries ac ON f.country_id = ac.id
//       ${whereClause.replace(`$${limitIdx}`, '').replace(`$${offsetIdx}`, '')}
//     `;

//     const [rows, countRow] = await Promise.all([
//       query(sql, values),
//       query(
//         showAll
//           ? `SELECT COUNT(*) AS total FROM factories f LEFT JOIN africa_countries ac ON f.country_id=ac.id WHERE 1=1${filterSQL}`
//           : `SELECT COUNT(*) AS total FROM factories f LEFT JOIN africa_countries ac ON f.country_id=ac.id WHERE f.status::text=$1${filterSQL}`,
//         countValues,
//       ),
//     ]);

//     res.json({
//       status: 'success',
//       data: {
//         factories: rows.rows,
//         pagination: {
//           page:  parseInt(page),
//           limit: parseInt(limit),
//           total: parseInt(countRow.rows[0]?.total || countRow.rows[0]?.count || 0),
//         },
//       },
//     });
//   } catch (err) {
//     console.error('listFactories error:', err);
//     res.status(500).json({ status: 'error', message: 'Failed to fetch factories.' });
//   }
// };
// ── List all active factories (public, paginated, filterable) ────
export const listFactories = async (req, res) => {
  try {
    const { page = 1, limit = 12, country, sector, status = 'active', search } = req.query;

    // 1. Create a dynamic cache key based on the user's specific query parameters
    const cacheKey = `factories:list:p${page}:l${limit}:c${country || 'all'}:s${sector || 'all'}:st${status}:q${search || 'none'}`;
    
    const redisClient = getRedis();
    
    // 2. Try to serve from Redis cache
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return res.json({
        status: 'success',
        source: 'cache', // Tells you it's running via Redis instantly
        data: JSON.parse(cachedData)
      });
    }

    // ── If Cache Misses, run your existing logic below ──
    const offset  = (parseInt(page) - 1) * parseInt(limit);
    const showAll = !status || status === 'all';

    const filterValues = [];
    let   filterSQL    = '';
    let   paramIdx     = showAll ? 1 : 2;

    if (country) { filterSQL += ` AND ac.code = $${paramIdx++}`;  filterValues.push(country.toUpperCase()); }
    if (sector)  { filterSQL += ` AND f.sector_id::text = $${paramIdx++}`; filterValues.push(String(parseInt(sector))); }
    if (search)  {
      filterSQL += ` AND (f.factory_name ILIKE $${paramIdx} OR f.description ILIKE $${paramIdx})`;
      filterValues.push(`%${search}%`);
      paramIdx++;
    }

    const limitIdx  = paramIdx;
    const offsetIdx = paramIdx + 1;
    const values = showAll
      ? [...filterValues, String(parseInt(limit)), String(offset)]
      : [status, ...filterValues, String(parseInt(limit)), String(offset)];

    const whereClause = showAll
      ? `WHERE 1=1${filterSQL}`
      : `WHERE f.status::text = $1${filterSQL}`;

    const sql = `
      SELECT
        f.id, f.factory_name, f.slug, f.description, f.thumbnail_url,
        f.investment_goal, f.investment_amount, f.unit_price, f.currency,
        f.total_slots, f.available_slots, f.factory_size, f.featured,
        f.status, f.date_created,
        ac.name   AS country_name, ac.code AS country_code, ac.currency_symbol,
        s.name    AS sector_name,
        i.name    AS industry_name,
        ROUND((f.investment_amount / NULLIF(f.investment_goal,0)) * 100, 1) AS funded_pct,
        (SELECT COUNT(*) FROM factory_members fm WHERE fm.factory_id = f.id AND fm.status='active') AS investor_count
      FROM factories f
      LEFT JOIN africa_countries ac ON f.country_id = ac.id
      LEFT JOIN sectors           s  ON f.sector_id  = s.id
      LEFT JOIN industries        i  ON f.industry_id = i.id
      ${whereClause}
      ORDER BY f.featured DESC, f.date_created DESC
      LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int
    `;

    const countValues = showAll ? filterValues : [status, ...filterValues];

    const [rows, countRow] = await Promise.all([
      query(sql, values),
      query(
        showAll
          ? `SELECT COUNT(*) AS total FROM factories f LEFT JOIN africa_countries ac ON f.country_id=ac.id WHERE 1=1${filterSQL}`
          : `SELECT COUNT(*) AS total FROM factories f LEFT JOIN africa_countries ac ON f.country_id=ac.id WHERE f.status::text=$1${filterSQL}`,
        countValues,
      ),
    ]);

    const responseData = {
      factories: rows.rows,
      pagination: {
        page:  parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countRow.rows[0]?.total || countRow.rows[0]?.count || 0),
      },
    };

    // 3. Save to Redis for 2 minutes (120 seconds) since public listings shift more frequently
    await redisClient.setEx(cacheKey, 120, JSON.stringify(responseData));

    res.json({
      status: 'success',
      source: 'database',
      data: responseData,
    });
  } catch (err) {
    console.error('listFactories error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch factories.' });
  }
};

// ── Single factory detail ────────────────────────────────────────
export const getFactory = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await query(`
      SELECT
        f.*,
        ac.name  AS country_name, ac.code AS country_code,
        ac.currency_symbol, ac.phone_code,
        s.name   AS state_name,
        l.name   AS lga_name,
        sec.name AS sector_name,
        ind.name AS industry_name,
        ROUND((f.investment_amount / NULLIF(f.investment_goal,0)) * 100, 1) AS funded_pct,
        (SELECT COUNT(*) FROM factory_members fm WHERE fm.factory_id=f.id AND fm.status='active') AS investor_count
      FROM factories f
      LEFT JOIN africa_countries ac ON f.country_id = ac.id
      LEFT JOIN states            s  ON f.state_id   = s.id
      LEFT JOIN lgas              l  ON f.lga_id     = l.id
      LEFT JOIN sectors           sec ON f.sector_id = sec.id
      LEFT JOIN industries        ind ON f.industry_id = ind.id
      WHERE f.id = $1
    `, [id]);

    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Factory not found.' });
    res.json({ status: 'success', data: rows[0] });
  } catch (err) {
    console.error('getFactory error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch factory.' });
  }
};

// ── Create factory (manager only) ───────────────────────────────
export const createFactory = async (req, res) => {
  try {
    const {
      factory_name, description, country_code, address, latitude, longitude,
      industry_id, sector_id, factory_size, investment_goal,
      unit_price, currency, total_slots,
    } = req.body;

    const countryRes = await query('SELECT id, currency_code FROM africa_countries WHERE code=$1', [country_code]);
    if (!countryRes.rows[0]) return res.status(400).json({ status: 'error', message: 'Invalid country code.' });

    const countryId    = countryRes.rows[0].id;
    const resolvedCurr = currency || countryRes.rows[0].currency_code;
    const slug = factory_name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') + '-' + Date.now();

    const { rows } = await query(`
      INSERT INTO factories
        (factory_name, slug, description, country_id, address, latitude, longitude,
         industry_id, sector_id, factory_size, investment_goal, unit_price, currency,
         total_slots, available_slots, status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,'active')
      RETURNING id, factory_name, slug, status
    `, [factory_name, slug, description||null, countryId, address||null,
        latitude||null, longitude||null, industry_id||null, sector_id||null,
        factory_size||null, investment_goal, unit_price, resolvedCurr, total_slots]);

    // Wipe stale dashboard statistics cache safely
   
   try {
      const redisClient = getRedis();
      
      // 1. Clear the admin panel metrics cache
      await redisClient.del('admin:dashboard:overview');
      
      // 2. Safely sweep out public lists without blocking the single-threaded Redis engine
      let cursor = '0';
      do {
        // pattern matching based on your client instance structure
        const reply = await redisClient.scan(cursor, { MATCH: 'factories:list:*', COUNT: 100 });
        
        // node-redis returns an object with 'cursor' and 'keys' properties
        cursor = reply.cursor;
        const keys = reply.keys;
        
        if (keys && keys.length > 0) {
          await redisClient.del(keys);
        }
      } while (cursor !== '0');
      
      console.log('🧹 Redis dashboard and listing caches wiped successfully.');
    } catch (cacheErr) {
      // We wrap this in a separate try/catch so if Redis ever blips, 
      // it won't crash the actual factory creation process for the user.
      console.error('Non-blocking Redis eviction error:', cacheErr);
    }

    res.status(201).json({ status: 'success', message: 'Factory created.', data: rows[0] });
  } catch (err) {
    console.error('createFactory error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to create factory.' });
  }
};

// ── Update factory ───────────────────────────────────────────────
// export const updateFactory = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const fields  = req.body;
//     const allowed = ['factory_name','description','address','factory_size',
//                      'investment_goal','unit_price','total_slots','available_slots',
//                      'status','featured','thumbnail_url'];
//     const sets    = [];
//     const vals    = [];
//     let   idx     = 1;

//     for (const key of allowed) {
//       if (fields[key] !== undefined) {
//         sets.push(`${key} = $${idx++}`);
//         vals.push(fields[key]);
//       }
//     }
//     if (!sets.length) return res.status(400).json({ status: 'error', message: 'No valid fields provided.' });

//     vals.push(id);
//     const { rows } = await query(
//       `UPDATE factories SET ${sets.join(',')} WHERE id = $${idx} RETURNING id, factory_name, status`,
//       vals
//     );
//     if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Factory not found.' });
//     res.json({ status: 'success', data: rows[0] });
//   } catch (err) {
//     console.error('updateFactory error:', err);
   
//    try {
//       const redisClient = getRedis();
      
//       // 1. Clear the admin panel metrics cache
//       await redisClient.del('admin:dashboard:overview');
      
//       // 2. Safely sweep out public lists without blocking the single-threaded Redis engine
//       // let cursor = '0';
//      // Paste this resilient structure into your factoryController eviction blocks
//       // Paste this resilient structure into your factoryController eviction blocks
//       let cursor = '0';
//       do {
//         const reply = await redisClient.scan(cursor, { MATCH: 'factories:list:*', COUNT: 100 });
        
//         // Handles both Object return formats and Array return formats safely
//         if (Array.isArray(reply)) {
//           cursor = reply[0];
//           const keys = reply[1];
//           if (keys && keys.length > 0) await redisClient.del(keys);
//         } else {
//           cursor = reply.cursor;
//           const keys = reply.keys;
//           if (keys && keys.length > 0) await redisClient.del(keys);
//         }
//       } while (cursor !== '0');
      
//       console.log('🧹 Redis dashboard and listing caches wiped successfully.');
//     } catch (cacheErr) {
//       // We wrap this in a separate try/catch so if Redis ever blips, 
//       // it won't crash the actual factory creation process for the user.
//       console.error('Non-blocking Redis eviction error:', cacheErr);
//     }

//     res.status(500).json({ status: 'error', message: 'Failed to update factory.' });
//   }
// };
// export const updateFactory = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const fields  = req.body;
//     const allowed = [
//       'factory_name', 'description', 'address', 'factory_size',
//       'investment_goal', 'unit_price', 'total_slots', 'available_slots',
//       'status', 'featured', 'thumbnail_url'
//     ];
//     const sets    = [];
//     const vals    = [];
//     let   idx     = 1;

//     for (const key of allowed) {
//       if (fields[key] !== undefined) {
//         // Explicitly cast 'status' to prevent Enum compatibility errors in Supabase
//         if (key === 'status') {
//           sets.push(`${key} = $${idx++}::text`);
//         } else {
//           // sets.push(`${key} = $${idx++}`);
//           sets.push('${key} = $${idx++}');
//         }
//         vals.push(fields[key]);
//       }
//     }
    
//     if (!sets.length) return res.status(400).json({ status: 'error', message: 'No valid fields provided.' });

//     vals.push(id);
//     const { rows } = await query(
//       `UPDATE factories SET ${sets.join(',')} WHERE id = $${idx} RETURNING id, factory_name, status`,
//       vals
//     );
    
//     if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Factory not found.' });

//     // 🟢 SUCCESS PATH: Run your non-blocking cache sweep right here!
//     try {
//       const redisClient = getRedis();
      
//       // 1. Clear the admin panel metrics cache
//       await redisClient.del('admin:dashboard:overview');
      
//       // 2. Safely sweep out public lists without blocking the single-threaded Redis engine
//       let cursor = '0';
//       do {
//         const reply = await redisClient.scan(cursor, { MATCH: 'factories:list:*', COUNT: 100 });
        
//         // Handles both Object return formats and Array return formats safely
//         if (Array.isArray(reply)) {
//           cursor = reply[0];
//           const keys = reply[1];
//           if (keys && keys.length > 0) await redisClient.del(keys);
//         } else {
//           cursor = reply.cursor;
//           const keys = reply.keys;
//           if (keys && keys.length > 0) await redisClient.del(keys);
//         }
//       } while (cursor !== '0');
      
//       console.log('🧹 Redis dashboard and listing caches wiped successfully.');
//     } catch (cacheErr) {
//       // Isolated catch: If Redis blips, it won't crash the server response for the client
//       console.error('Non-blocking Redis eviction error:', cacheErr);
//     }

//     // Return successful validation status payload
//     return res.json({ status: 'success', data: rows[0] });

//   } catch (err) {
//     console.error('updateFactory error:', err);
//     return res.status(500).json({ status: 'error', message: 'Failed to update factory.' });
//   }
// };
export const updateFactory = async (req, res) => {
  try {
    const { id } = req.params;
    const fields  = req.body;
    const allowed = [
      'factory_name', 'description', 'address', 'factory_size',
      'investment_goal', 'unit_price', 'total_slots', 'available_slots',
      'status', 'featured', 'thumbnail_url'
    ];
    const sets    = [];
    const vals    = [];
    let   idx     = 1;

    // 🟢 Clean loop generating standard parameters
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        sets.push(`${key} = $${idx++}`);
        vals.push(fields[key]);
      }
    }
    
    if (!sets.length) return res.status(400).json({ status: 'error', message: 'No valid fields provided.' });

    vals.push(id);
    const { rows } = await query(
      `UPDATE factories SET ${sets.join(', ')} WHERE id = $${idx}::integer RETURNING id, factory_name, status`,
      vals
    );
    
    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Factory not found.' });

    // Cache clearing execution blocks
    try {
      const redisClient = getRedis();
      await redisClient.del('admin:dashboard:overview');
      
      let cursor = '0';
      do {
        const reply = await redisClient.scan(cursor, { MATCH: 'factories:list:*', COUNT: 100 });
        if (Array.isArray(reply)) {
          cursor = reply[0];
          const keys = reply[1];
          if (keys && keys.length > 0) await redisClient.del(keys);
        } else {
          cursor = reply.cursor;
          const keys = reply.keys;
          if (keys && keys.length > 0) await redisClient.del(keys);
        }
      } while (cursor !== '0');
      
      console.log('🧹 Redis dashboard and listing caches wiped successfully.');
    } catch (cacheErr) {
      console.error('Non-blocking Redis eviction error:', cacheErr);
    }

    return res.json({ status: 'success', data: rows[0] });

  } catch (err) {
    console.error('updateFactory error:', err);
    return res.status(500).json({ status: 'error', message: 'Failed to update factory.' });
  }
};

// ── Dashboard stats (manager) ────────────────────────────────────
// export const factoryStats = async (req, res) => {
//   try {
//     const { rows } = await query(`
//       SELECT
//         COUNT(*)                                              AS total_factories,
//         COUNT(*) FILTER (WHERE status='active')              AS active_factories,
//         SUM(investment_amount)                               AS total_invested,
//         SUM(investment_goal)                                 AS total_goal,
//         ROUND(SUM(investment_amount)/NULLIF(SUM(investment_goal),0)*100,1) AS overall_funded_pct
//       FROM factories
//     `);
//     res.json({ status: 'success', data: rows[0] });
//   } catch (err) {
//     res.status(500).json({ status: 'error', message: 'Failed to fetch stats.' });
//   }
// };
// ── Dashboard stats (manager) ────────────────────────────────────
export const factoryStats = async (req, res) => {
  const CACHE_KEY = 'admin:dashboard:overview';

  try {
    // A. Check the Redis cache first
    const redisClient = getRedis();
    const cachedStats = await redisClient.get(CACHE_KEY);

    if (cachedStats) {
      // Cache Hit! Deliver the cached numbers instantly (~2ms)
      return res.json({ 
        status: 'success', 
        source: 'cache', 
        data: JSON.parse(cachedStats) 
      });
    }

    // B. Cache Miss: Run your heavy database calculations
    const { rows } = await query(`
      SELECT
        COUNT(*)::int                                                       AS total_factories,
        COUNT(*) FILTER (WHERE status='active')::int                        AS active_factories,
        COALESCE(SUM(investment_amount), 0)::numeric                        AS total_invested,
        COALESCE(SUM(investment_goal), 0)::numeric                          AS total_goal,
        ROUND(COALESCE(SUM(investment_amount), 0)/NULLIF(SUM(investment_goal),0)*100,1)::numeric AS overall_funded_pct
      FROM factories
    `);

    const dashboardMetrics = rows[0];

    // C. Store a copy inside your Docker Redis cache (expires in 5 minutes / 300 seconds)
    await redisClient.setEx(CACHE_KEY, 300, JSON.stringify(dashboardMetrics));

    // D. Respond with the fresh metrics data
    res.json({ 
      status: 'success', 
      source: 'database', 
      data: dashboardMetrics 
    });

  } catch (err) {
    console.error('factoryStats error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch stats.' });
  }
};
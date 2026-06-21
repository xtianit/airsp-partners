import { query, getClient } from '../config/database.js';

// ── Get chat messages (paginated, latest first) ───────────────────
export const getMessages = async (req, res) => {
  try {
    const { room = 'general', before, limit = 50 } = req.query;
    
    // 🟢 FIX: Keep room as string param, but pass numeric limit directly into SQL text string template
    const values = [room];
    let whereCursor = '';

    if (before) {
      whereCursor = ` AND m.created_at < $2`;
      values.push(before);
    }

    const parsedLimit = parseInt(limit, 10) || 50;

    const { rows } = await query(`
      SELECT
        m.id, m.room, m.content, m.created_at, m.edited_at,
        m.is_deleted, m.pinned, m.reply_to_id,
        m.sender_id, m.sender_role,
        CASE
          WHEN m.sender_role = 'member'
            THEN (SELECT firstname || ' ' || lastname FROM members WHERE id::text = m.sender_id::text)
          WHEN m.sender_role IN ('manager','super_admin')
            THEN (SELECT firstname || ' ' || lastname FROM managers WHERE id::text = m.sender_id::text)
          WHEN m.sender_role = 'agent'
            THEN (SELECT agency_name FROM agents WHERE id::text = m.sender_id::text)
          ELSE 'Unknown'
        END AS sender_name,
        CASE
          WHEN m.sender_role IN ('manager','super_admin') THEN 'AIRSP Admin'
          WHEN m.sender_role = 'agent' THEN 'Agent'
          ELSE 'Member'
        END AS sender_label,
        -- Reply-to preview
        (SELECT content FROM chat_messages WHERE id = m.reply_to_id) AS reply_preview
      FROM chat_messages m
      WHERE m.room = $1 ${whereCursor}
      ORDER BY m.created_at DESC
      LIMIT ${parsedLimit}
    `, values);

    res.json({ status: 'success', data: rows.reverse() });
  } catch (err) {
    console.error('getMessages error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch messages.' });
  }
};



// ── Send a message (Fully Updated & Working) ────────────────────────────────
export const sendMessage = async (req, res) => {
  try {
    const { room = 'general', content, reply_to_id } = req.body;

    // 1. Validation checks
    if (!content?.trim()) {
      return res.status(400).json({ status: 'error', message: 'Message content is required.' });
    }
    if (content.length > 2000) {
      return res.status(400).json({ status: 'error', message: 'Message too long (max 2000 characters).' });
    }

    // 2. Fetch room lock status safely
    const { rows: roomRows } = await query(
      `SELECT locked FROM chat_rooms WHERE name = $1`, [room]
    );
    const isLocked = roomRows[0]?.locked || false;

    // Check permissions if the room is locked by an admin
    if (isLocked && !['manager', 'super_admin'].includes(req.user.role)) {
      return res.status(403).json({ status: 'error', message: 'This room is currently locked by admin.' });
    }

    // 3. Format structural properties perfectly
    const sanitizedReplyToId = (reply_to_id && String(reply_to_id).trim() !== "") 
      ? String(reply_to_id) 
      : null;

    // 🟢 CRITICAL FIX: Pull identifiers directly from req.user (Auth Middleware)
    const sender_id = String(req.user.id);
    const sender_role = req.user.role;

    // 4. Execute Insertion ($3 maps straight to param_values[3]::bigint in Supabase)
    const { rows } = await query(`
      INSERT INTO chat_messages (
        room, 
        content, 
        reply_to_id, 
        sender_id, 
        sender_role
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, room, content, created_at, sender_id, sender_role, reply_to_id, pinned
    `, [
      room,                // $1
      content.trim(),      // $2
      sanitizedReplyToId,  // $3 -> Casts safely to BigInt inside the database layer
      sender_id,           // $4 -> Native text tracking value from req.user
      sender_role          // $5 -> User role from req.user
    ]);

    const msg = rows[0];

    // 5. Build dynamic contextual response names
    let senderName = 'Unknown';
    if (req.user.role === 'member') {
      const { rows: u } = await query('SELECT firstname, lastname FROM members WHERE id::text = $1::text', [sender_id]);
      senderName = u[0] ? `${u[0].firstname} ${u[0].lastname}` : 'Member';
    } else if (req.user.role === 'agent') {
      const { rows: u } = await query('SELECT agency_name FROM agents WHERE id::text = $1::text', [sender_id]);
      senderName = u[0]?.agency_name || 'Agent';
    } else {
      const { rows: u } = await query('SELECT firstname, lastname FROM managers WHERE id::text = $1::text', [sender_id]);
      senderName = u[0] ? `${u[0].firstname} ${u[0].lastname}` : 'Admin';
    }

    return res.status(201).json({
      status: 'success',
      data: { ...msg, sender_name: senderName },
    });

  } catch (err) {
    console.error('sendMessage error:', err);
    return res.status(500).json({ status: 'error', message: 'Failed to send message.' });
  }
};

// ── Delete a message (own message or admin) ───────────────────────
export const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = ['manager', 'super_admin'].includes(req.user.role);

    const { rows } = await query('SELECT sender_id, sender_role FROM chat_messages WHERE id = $1', [id]);
    if (!rows[0]) return res.status(404).json({ status: 'error', message: 'Message not found.' });

    const isOwner = String(rows[0].sender_id) === String(req.user.id);
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ status: 'error', message: 'Cannot delete this message.' });
    }

    // Soft delete
    await query(
      `UPDATE chat_messages SET is_deleted = TRUE, content = '[Message deleted]' WHERE id = $1`,
      [id]
    );

    res.json({ status: 'success', message: 'Message deleted.' });
  } catch (err) {
    console.error('deleteMessage error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to delete message.' });
  }
};

// ── Pin a message (admin only) ────────────────────────────────────
export const pinMessage = async (req, res) => {
  try {
    const { id }     = req.params;
    const { pinned } = req.body;

    // Unpin all first if pinning
    if (pinned) {
      const { rows: msgRows } = await query('SELECT room FROM chat_messages WHERE id = $1', [id]);
      if (msgRows[0]) {
        await query('UPDATE chat_messages SET pinned = FALSE WHERE room = $1', [msgRows[0].room]);
      }
    }

    await query('UPDATE chat_messages SET pinned = $1 WHERE id = $2', [!!pinned, id]);
    res.json({ status: 'success', message: pinned ? 'Message pinned.' : 'Message unpinned.' });
  } catch (err) {
    console.error('pinMessage error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to pin message.' });
  }
};

// ── Lock / unlock room (admin only) ──────────────────────────────
export const setRoomLock = async (req, res) => {
  try {
    const { room }   = req.params;
    const { locked, announcement } = req.body;

    await query(`
      INSERT INTO chat_rooms (name, locked, announcement, updated_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (name) DO UPDATE
        SET locked = EXCLUDED.locked,
            announcement = EXCLUDED.announcement,
            updated_at = NOW()
    `, [room, !!locked, announcement || null]);

    // Post a system message about the lock
    const action = locked ? 'locked this room' : 'unlocked this room';
    await query(`
      INSERT INTO chat_messages (room, sender_id, sender_role, content)
      VALUES ($1, $2, $3, $4)
    `, [room, String(req.user.id), req.user.role, `🔒 Admin has ${action}.`]);

    res.json({ status: 'success', message: locked ? 'Room locked.' : 'Room unlocked.' });
  } catch (err) {
    console.error('setRoomLock error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to update room.' });
  }
};

// ── Get room info (lock status, announcement, pinned message) ─────
// export const getRoomInfo = async (req, res) => {
//   try {
//     const { room = 'general' } = req.query;

//     const [roomRes, pinnedRes] = await Promise.all([
//       query('SELECT name, locked, announcement FROM chat_rooms WHERE name = $1', [room]),
//       query(`SELECT id, content, sender_name, created_at
//              FROM (
//                SELECT m.id, m.content, m.created_at,
//                  CASE WHEN m.sender_role IN ('manager','super_admin') THEN 'AIRSP Admin'
//                       WHEN m.sender_role = 'agent' THEN 'Agent'
//                       ELSE 'Member' END AS sender_name
//                FROM chat_messages m
//                WHERE m.room = $1 AND m.pinned = TRUE AND m.is_deleted = FALSE
//                LIMIT 1
//              ) t`, [room]),
//     ]);

//     res.json({
//       status: 'success',
//       data: {
//         room:         roomRes.rows[0] || { name: room, locked: false, announcement: null },
//         pinned:       pinnedRes.rows[0] || null,
//       },
//     });
//   } catch (err) {
//     console.error('getRoomInfo error:', err);
//     res.status(500).json({ status: 'error', message: 'Failed to get room info.' });
//   }
// };
// ── Get room info (lock status, announcement, pinned message) ─────
export const getRoomInfo = async (req, res) => {
  try {
    const { room = 'general' } = req.query;

    const [roomRes, pinnedRes] = await Promise.all([
      // Query 1: Clean flat structure
      query('SELECT name, locked, announcement FROM chat_rooms WHERE name = $1', [room]),
      
      // Query 2: 🟢 OPTIMIZED: Clean flat query without nesting or subquery alias wrappers
      query(`
        SELECT m.id, m.content, m.created_at,
          CASE 
            WHEN m.sender_role IN ('manager','super_admin') THEN 'AIRSP Admin'
            WHEN m.sender_role = 'agent' THEN 'Agent'
            ELSE 'Member' 
          END AS sender_name
        FROM chat_messages m
        WHERE m.room = $1 AND m.pinned = TRUE AND m.is_deleted = FALSE
        ORDER BY m.created_at DESC
        LIMIT 1
      `, [room]),
    ]);

    res.json({
      status: 'success',
      data: {
        room:         roomRes.rows[0] || { name: room, locked: false, announcement: null },
        pinned:       pinnedRes.rows[0] || null,
      },
    });
  } catch (err) {
    console.error('getRoomInfo error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to get room info.' });
  }
};

// ── Broadcast announcement (admin only) ──────────────────────────
export const broadcastAnnouncement = async (req, res) => {
  try {
    const { room = 'general', content } = req.body;
    if (!content?.trim()) {
      return res.status(400).json({ status: 'error', message: 'Announcement content required.' });
    }

    // Insert as pinned admin message
    await query(`
      UPDATE chat_messages SET pinned = FALSE WHERE room = $1 AND pinned = TRUE
    `, [room]);

    await query(`
      INSERT INTO chat_messages (room, sender_id, sender_role, content, pinned)
      VALUES ($1, $2, $3, $4, TRUE)
    `, [room, String(req.user.id), req.user.role, `📢 ${content.trim()}`]);

    await query(`
      INSERT INTO chat_rooms (name, announcement, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (name) DO UPDATE SET announcement = EXCLUDED.announcement, updated_at = NOW()
    `, [room, content.trim()]);

    res.json({ status: 'success', message: 'Announcement broadcast.' });
  } catch (err) {
    console.error('broadcastAnnouncement error:', err);
    res.status(500).json({ status: 'error', message: 'Failed to broadcast.' });
  }
};
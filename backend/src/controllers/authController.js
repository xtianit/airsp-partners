import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../config/database.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../services/email.js';
import { encryptData, decryptData } from '../utils/crypto.js';
import { getCountryIdByCode } from '../utils/geoUtils.js';
import supabase from '../config/database.js';

// ── Token helpers ────────────────────────────────────────────────
const generateAccessToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const generateRefreshToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' });

const generateCode = () => String(Math.floor(100000 + Math.random() * 900000));
const generateTxCode = () => `TX${Date.now()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

// ── MEMBER REGISTRATION ──────────────────────────────────────────
export const registerMember = async (req, res) => {
  try {
    const { firstname, lastname, email, phone, password, country_code,
            sex, dob, marital, occupation, nin, address, state,
            nok_name, nok_phone, agent_id, reg_type } = req.body;

    // 1. Check for duplicates using native Supabase SDK syntax
    const { data: existingUser, error: searchError } = await supabase
      .from('members')
      .select('id, email')
      .or(`email.eq.${email},phone.eq.${phone}`);

    if (searchError) throw searchError;
    if (existingUser && existingUser.length > 0) {
      return res.status(409).json({ status: 'error', message: 'Email or Phone number already registered.' });
    }

    // 2. Fetch country details
    const countryId = await getCountryIdByCode(country_code);
    const txCode    = generateTxCode();
    const pswHash   = await bcrypt.hash(password, 12);
    const ninEnc    = nin ? encryptData(nin) : null;

    // Sanitize optional agent identifier string
    const sanitizedAgentId = agent_id && agent_id.trim() !== '' ? agent_id.toUpperCase() : null;

    if (sanitizedAgentId) {
      const { data: agentData, error: agentError } = await supabase
        .from('agents')
        .select('id')
        .eq('agent_id', sanitizedAgentId)
        .eq('status', 'approved')
        .maybeSingle();

      if (agentError || !agentData) {
        return res.status(400).json({ status: 'error', message: 'The referral Agent ID provided is invalid or inactive.' });
      }
    }

    // 3. Fetch preferred currency from your africa_countries table
    const { data: countryData } = await supabase
      .from('africa_countries')
      .select('currency_code')
      .eq('id', countryId)
      .maybeSingle();

    const preferredCurrency = countryData?.currency_code || 'NGN';

    // 4. Perform the Insert via Supabase Client Data Mapping
    const { data: newMember, error: insertError } = await supabase
      .from('members')
      .insert([{
        transaction_code: txCode,
        reg_type: reg_type || 'individual',
        firstname,
        lastname,
        email,
        phone,
        psw_hash: pswHash,
        sex: sex || null,
        dob: dob || null,
        marital: marital || null,
        occupation: occupation || null,
        nin_encrypted: ninEnc,
        country_id: countryId,
        address: address || null,
        nok_name: nok_name || null,
        nok_phone: nok_phone || null,
        agent_id: sanitizedAgentId,
        status: 'pending',
        preferred_currency: preferredCurrency
      }])
      .select('id, email')
      .single();

    if (insertError) throw insertError;

    // 5. Generate and store verification code
    const code = generateCode();
    const { error: codeError } = await supabase
      .from('verification_codes')
      .insert([{
        owner_ref: email,
        role: 'member',
        code,
        purpose: 'email_verify',
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 mins from now
      }]);

    if (codeError) throw codeError;

    // Send email (non-blocking notification loop)
    sendVerificationEmail(email, firstname, code).catch(console.error);

    return res.status(201).json({
      status: 'success',
      message: 'Registration successful. Please verify your email.',
      data: { id: newMember.id, email: newMember.email },
    });

  } catch (err) {
    console.error('registerMember error details:', err.message);
    return res.status(500).json({ status: 'error', message: 'Registration failed. Please try again.' });
  }
};

// ── AGENT REGISTRATION ───────────────────────────────────────────
export const registerAgent = async (req, res) => {
  try {
    const { agent_id, agency_name, email, phone, password, country_code, referred_by } = req.body;

    // 1. Check if Agent ID is taken
    const { data: idCheck, error: idError } = await supabase
      .from('agents')
      .select('id')
      .eq('agent_id', agent_id)
      .maybeSingle();

    if (idError) throw idError;
    if (idCheck) return res.status(409).json({ status: 'error', message: 'Agent ID already taken.' });

    // 2. Check if Email is registered across members or agents
    const { data: memberEmail } = await supabase.from('members').select('id').eq('email', email).maybeSingle();
    const { data: agentEmail } = await supabase.from('agents').select('id').eq('email', email).maybeSingle();

    if (memberEmail || agentEmail) {
      return res.status(409).json({ status: 'error', message: 'Email already registered.' });
    }

    const countryId = await getCountryIdByCode(country_code);
    const txCode    = generateTxCode();
    const pswHash   = await bcrypt.hash(password, 12);

    // 3. Insert new Agent
    const { data: newAgent, error: insertError } = await supabase
      .from('agents')
      .insert([{
        agent_id,
        transaction_code: txCode,
        agency_name,
        email,
        phone: phone || null,
        psw_hash: pswHash,
        country_id: countryId,
        status: 'pending'
      }])
      .select('id, email')
      .single();

    if (insertError) throw insertError;

    // 4. Handle referral track if present
    if (referred_by) {
      await supabase
        .from('agent_referrals')
        .insert([{ referred_agent: agent_id, referred_by }])
        .maybeSingle();
    }

    // 5. Code distribution
    const code = generateCode();
    const { error: codeError } = await supabase
      .from('verification_codes')
      .insert([{
        owner_ref: email,
        role: 'agent',
        code,
        purpose: 'email_verify',
        expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString()
      }]);

    if (codeError) throw codeError;

    sendVerificationEmail(email, agency_name, code).catch(console.error);

    return res.status(201).json({
      status: 'success',
      message: 'Agent registered. Please verify your email.',
      data: { id: newAgent.id, email: newAgent.email },
    });
  } catch (err) {
    console.error('registerAgent error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Registration failed.' });
  }
};

// ── VERIFY EMAIL ─────────────────────────────────────────────────
export const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;
    const cleanCode = String(code).trim();

    // 1. Fetch valid verification records natively
    const { data: tokenRecord, error: fetchError } = await supabase
      .from('verification_codes')
      .select('id, role')
      .eq('owner_ref', email)
      .eq('code', cleanCode)
      .eq('purpose', 'email_verify')
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!tokenRecord) {
      return res.status(400).json({ status: 'error', message: 'Invalid or expired verification code.' });
    }

    const { role } = tokenRecord;

    // 2. Mark the verification token as used
    const { error: useError } = await supabase
      .from('verification_codes')
      .update({ used: true })
      .eq('id', tokenRecord.id);

    if (useError) throw useError;

    // 3. Mark the respective target user profile as active/approved
    const targetTable = role === 'agent' ? 'agents' : 'members';
    const { error: profileError } = await supabase
      .from(targetTable)
      .update({ status: 'approved', email_verified: true })
      .eq('email', email);

    if (profileError) throw profileError;

    // 4. Provision initial empty secure wallet/investment ledgers for members
    if (role === 'member') {
      const accNum = Math.floor(1000000000 + Math.random() * 9000000000);
      const txCode = generateTxCode();

      // Retrieve member's structural raw id reference securely
      const { data: memberData } = await supabase
        .from('members')
        .select('id')
        .eq('email', email)
        .single();

      if (memberData) {
        await supabase
          .from('investments')
          .insert([{
            member_id: memberData.id,
            transaction_code: txCode,
            acc_number: accNum,
            balance: 0,
            status: 'inactive'
          }]);
      }
    }

    return res.json({ status: 'success', message: 'Email verified successfully. You can now log in.' });
  } catch (err) {
    console.error('verifyEmail error details:', err.message);
    return res.status(500).json({ status: 'error', message: 'Verification failed.' });
  }
};

// ── LOGIN (all roles) ────────────────────────────────────────────
// export const login = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     let user = null;
//     let role = null;

//     // 1. Check across your custom user layout tables sequentially
//     const { data: memberData } = await supabase.from('members').select('id, email, psw_hash, status').eq('email', email).maybeSingle();
//     if (memberData) { user = memberData; role = 'member'; }

//     if (!user) {
//       const { data: agentData } = await supabase.from('agents').select('id, email, psw_hash, status').eq('email', email).maybeSingle();
//       if (agentData) { user = agentData; role = 'agent'; }
//     }

//     if (!user) {
//       const { data: mgrData } = await supabase.from('managers').select('id, email, psw_hash, status, role').eq('email', email).maybeSingle();
//       if (mgrData) { user = mgrData; role = mgrData.role; } 
//       console.log("This is the data");
//       // Sets 'manager' or 'super_admin' dynamically
//     }

//     // 2. Profile Verification Checks
//     if (!user) return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });
//     if (user.status === 'suspended') return res.status(403).json({ status: 'error', message: 'Account suspended.' });
//     if (user.status === 'pending')   return res.status(403).json({ status: 'error', message: 'Please verify your email first.' });

//     // 3. Cryptographic password comparison 
//     const valid = await bcrypt.compare(password, user.psw_hash);
//     if (!valid) return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });

//     // 4. Generate Auth Tokens Payload
//     const tokenPayload = { id: user.id, email: user.email, role };
//     const accessToken  = generateAccessToken(tokenPayload);
//     const refreshToken = generateRefreshToken(tokenPayload);

//     const tokenHash = await bcrypt.hash(refreshToken, 8);
    
//     // 5. Save the refresh tracking session state
//     const { error: refreshInsertError } = await supabase
//       .from('refresh_tokens')
//       .insert([{
//         owner_id: user.id, 
//         role,
//         token_hash: tokenHash,
//         expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
//       }]);

//     if (refreshInsertError) {
//       console.error('Refresh token database persistence error:', refreshInsertError.message);
//       throw refreshInsertError;
//     }

//     // 6. Complete Login Payload Return
//     return res.json({
//       status: 'success',
//       message: 'Login successful.',
//       data: {
//         access_token:  accessToken,
//         refresh_token: refreshToken,
//         user: { id: user.id, email: user.email, role },
//       },
//     });
//   } catch (err) {
//     console.error('login error:', err.message || err);
//     return res.status(500).json({ status: 'error', message: 'Login failed due to an internal server error.' });
//   }
// };
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Email and password are required.' });
    }

    let user = null;
    let role = null;

    // 1. Scan Members Table
    const { data: memberData, error: memErr } = await supabase
      .from('members')
      .select('id, email, psw_hash, status')
      .eq('email', email)
      .maybeSingle();
      
    if (memErr) console.error("Database read error [members]:", memErr.message);

    if (memberData) { 
      user = memberData; 
      role = 'member'; 
    }

    // 2. Scan Agents Table
    if (!user) {
      const { data: agentData, error: agtErr } = await supabase
        .from('agents')
        .select('id, email, psw_hash, status')
        .eq('email', email)
        .maybeSingle();
        
      if (agtErr) console.error("Database read error [agents]:", agtErr.message);
      
      if (agentData) { 
        user = agentData; 
        role = 'agent'; 
      }
    }

    // 3. Scan Managers Table
    if (!user) {
      const { data: mgrData, error: mgrErr } = await supabase
        .from('managers')
        .select('id, email, psw_hash, status, role')
        .eq('email', email)
        .maybeSingle();
        
      if (mgrErr) console.error("Database read error [managers]:", mgrErr.message);

      if (mgrData) { 
        user = mgrData; 
        role = mgrData.role || 'manager'; // Fallback to 'manager' string if column values are messy
      }
    }

    // Validation Safety Check
    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });
    }

    // Verify account status strings safely
    const currentStatus = String(user.status || '').toLowerCase().trim();
    if (currentStatus === 'suspended') {
      return res.status(403).json({ status: 'error', message: 'Account suspended.' });
    }
    if (currentStatus === 'pending') {
      return res.status(403).json({ status: 'error', message: 'Please verify your email first.' });
    }
    if (currentStatus !== 'approved') {
      return res.status(403).json({ status: 'error', message: 'Account is awaiting authorization approval.' });
    }

    // Verify cryptographic matching strings
    if (!user.psw_hash) {
      console.error(`Missing valid password string hash for user profile record ID: ${user.id}`);
      return res.status(500).json({ status: 'error', message: 'Account configuration error.' });
    }

    const valid = await bcrypt.compare(password, user.psw_hash);
    if (!valid) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });
    }

    // Generate Auth Tokens Payload
    const tokenPayload = { id: user.id, email: user.email, role: role };
    const accessToken  = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const tokenHash = await bcrypt.hash(refreshToken, 8);
    
    // Save Tracking Session inside safe catch blocks
    try {
      await supabase
        .from('refresh_tokens')
        .insert([{
          owner_id: user.id, 
          role: role,
          token_hash: tokenHash,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        }]);
    } catch (tokenSessionError) {
      console.warn("Session logging table write skipped safely:", tokenSessionError.message || tokenSessionError);
    }

    // Return complete execution block details successfully
    return res.json({
      status: 'success',
      message: 'Login successful.',
      data: {
        access_token:  accessToken,
        refresh_token: refreshToken,
        user: { id: user.id, email: user.email, role: role },
      },
    });

  } catch (err) {
    // 🟢 THIS WILL SHOW THE EXACT BREAKING PROPERTY IN YOUR BACKEND TERMINAL WINDOW
    console.error('CRITICAL LOGIN APPLICATION ERROR EXCEPTION:', err);
    return res.status(500).json({ status: 'error', message: 'Login failed due to a system layout exception.' });
  }
};

// ── FORGOT PASSWORD ──────────────────────────────────────────────
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const code = generateCode();

    const { data: memberCheck } = await supabase.from('members').select('email').eq('email', email).maybeSingle();
    const { data: agentCheck }  = await supabase.from('agents').select('email').eq('email', email).maybeSingle();
    const { data: mgrCheck }    = await supabase.from('managers').select('email').eq('email', email).maybeSingle();

    if (memberCheck || agentCheck || mgrCheck) {
      await supabase
        .from('verification_codes')
        .insert([{
          owner_ref: email,
          role: 'member',
          code,
          purpose: 'password_reset',
          expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
        }]);

      sendPasswordResetEmail(email, code).catch(console.error);
    }

    return res.json({ status: 'success', message: 'If that email exists, a reset code has been sent.' });
  } catch (err) {
    console.error('forgotPassword error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Request failed.' });
  }
};

// ── RESET PASSWORD ───────────────────────────────────────────────
export const resetPassword = async (req, res) => {
  try {
    const { token: code, password } = req.body;
    const cleanCode = String(code).trim();

    const { data: tokenRecord, error: tokenError } = await supabase
      .from('verification_codes')
      .select('owner_ref')
      .eq('code', cleanCode)
      .eq('purpose', 'password_reset')
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (tokenError || !tokenRecord) {
      return res.status(400).json({ status: 'error', message: 'Invalid or expired reset code.' });
    }

    const email   = tokenRecord.owner_ref;
    const pswHash = await bcrypt.hash(password, 12);

    await supabase.from('verification_codes').update({ used: true }).eq('owner_ref', email).eq('purpose', 'password_reset');
    await supabase.from('members').update({ psw_hash: pswHash }).eq('email', email);
    await supabase.from('agents').update({ psw_hash: pswHash }).eq('email', email);
    await supabase.from('managers').update({ psw_hash: pswHash }).eq('email', email);

    return res.json({ status: 'success', message: 'Password reset successfully.' });
  } catch (err) {
    console.error('resetPassword error:', err.message);
    return res.status(500).json({ status: 'error', message: 'Password reset failed.' });
  }
};

// ── 🟢 NEW: SESSION TOKEN REFRESH ENDPOINT ───────────────────────
export const refreshSessionToken = async (req, res) => {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token) {
      return res.status(400).json({ status: 'error', message: 'Refresh token is required.' });
    }

    // 1. Verify token structure signature
    const decoded = jwt.verify(refresh_token, process.env.JWT_SECRET);

    // 2. Query matching records from verification token logging storage table
    const { data: tokenRecords, error: dbError } = await supabase
      .from('refresh_tokens')
      .select('id, token_hash, expires_at')
      .eq('owner_id', decoded.id)
      .gt('expires_at', new Date().toISOString());

    if (dbError || !tokenRecords || tokenRecords.length === 0) {
      return res.status(401).json({ status: 'error', message: 'Invalid or expired refresh token session.' });
    }

    // 3. Find cryptographically verified token match sequence loop
    let validRecord = null;
    for (const record of tokenRecords) {
      const match = await bcrypt.compare(refresh_token, record.token_hash);
      if (match) {
        validRecord = record;
        break;
      }
    }

    if (!validRecord) {
      return res.status(401).json({ status: 'error', message: 'Invalid refresh token.' });
    }

    // 4. Verify account health status dynamically across roles before renewal
    let targetTable = 'members';
    if (decoded.role === 'agent') targetTable = 'agents';
    if (decoded.role === 'manager' || decoded.role === 'super_admin') targetTable = 'managers';

    const { data: userProfile, error: profileError } = await supabase
      .from(targetTable)
      .select('status, email')
      .eq('id', decoded.id)
      .maybeSingle();

    if (profileError || !userProfile || userProfile.status !== 'approved') {
      return res.status(403).json({ status: 'error', message: 'Access denied. Account is restricted or missing.' });
    }

    // 5. Build fresh authorization payloads
    const freshPayload = { id: decoded.id, email: userProfile.email, role: decoded.role };
    const newAccessToken = generateAccessToken(freshPayload);
    const newRefreshToken = generateRefreshToken(freshPayload);

    // 6. Replace old tracking row session with a fresh hash record
    const newHash = await bcrypt.hash(newRefreshToken, 8);
    await supabase.from('refresh_tokens').delete().eq('id', validRecord.id);
    await supabase.from('refresh_tokens').insert([{
      owner_id: decoded.id,
      role: decoded.role,
      token_hash: newHash,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    }]);

    return res.json({
      status: 'success',
      data: {
        access_token: newAccessToken,
        refresh_token: newRefreshToken
      }
    });

  } catch (err) {
    console.error('refreshSessionToken Error:', err.message || err);
    return res.status(401).json({ status: 'error', message: 'Session restoration process failed.' });
  }
};
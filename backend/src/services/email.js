import dotenv from 'dotenv';
dotenv.config();

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

// Helper to wrap your clean HTML templates
const baseTemplate = (title, content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <style>
    body { margin:0; font-family:'Segoe UI',Arial,sans-serif; background:#f4f6f9; }
    .wrap { max-width:600px; margin:40px auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,.08); }
    .header { background:linear-gradient(135deg,#0f2942 0%,#1a4a7a 100%); padding:32px 40px; text-align:center; }
    .header h1 { color:#f5c518; margin:12px 0 0; font-size:22px; letter-spacing:.5px; }
    .body { padding:40px; color:#2d3748; line-height:1.7; }
    .body h2 { color:#0f2942; margin-top:0; }
    .code-box { background:#f0f7ff; border:2px dashed #1a4a7a; border-radius:8px; padding:20px; text-align:center; margin:24px 0; }
    .code { font-size:36px; font-weight:700; letter-spacing:10px; color:#0f2942; }
    .btn { display:inline-block; background:#f5c518; color:#0f2942; padding:14px 32px; border-radius:8px; font-weight:700; text-decoration:none; margin:20px 0; }
    .footer { background:#f8fafc; padding:24px 40px; text-align:center; color:#718096; font-size:13px; border-top:1px solid #e2e8f0; }
    .divider { height:1px; background:#e2e8f0; margin:24px 0; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <h1>✦ AIRSP PARTNERS</h1>
      <p style="color:#cbd5e0;margin:4px 0 0;font-size:13px;">Pan-African Investment Platform</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} AIRSP Partners. All rights reserved.</p>
      <p>Empowering African Industry — One Investment at a Time.</p>
    </div>
  </div>
</body>
</html>
`;

// Core unified HTTP sender function using native fetch
const callBrevoAPI = async (payload) => {
  try {
    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'api-key': process.env.BREVO_API_KEY, // ⚠️ Ensure this is your Brevo API V3 key, NOT the SMTP password
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: { 
          name: process.env.EMAIL_FROM_NAME || 'AIRSP Partners', 
          email: process.env.EMAIL_FROM 
        },
        ...payload
      })
    });

    const resData = await response.json();
    if (!response.ok) {
      throw new Error(resData.message || 'Brevo HTTP Gateway submission rejected.');
    }
    return resData;
  } catch (error) {
    console.error('[Brevo HTTP Error]:', error.message);
  }
};

export const sendVerificationEmail = async (email, name, code) => {
  return callBrevoAPI({
    to: [{ email, name }],
    subject: 'Verify Your AIRSP Partners Account',
    htmlContent: baseTemplate('Email Verification', `
      <h2>Welcome, ${name}! 👋</h2>
      <p>Thank you for joining AIRSP Partners — Africa's premier industrial investment platform.</p>
      <p>Use the verification code below to activate your account:</p>
      <div class="code-box">
        <div class="code">${code}</div>
        <p style="color:#718096;margin:8px 0 0;font-size:13px;">Expires in 15 minutes</p>
      </div>
      <p>If you did not create an account, you can safely ignore this email.</p>
    `)
  });
};

export const sendPasswordResetEmail = async (email, code) => {
  return callBrevoAPI({
    to: [{ email }],
    subject: 'Reset Your AIRSP Partners Password',
    htmlContent: baseTemplate('Password Reset', `
      <h2>Password Reset Request</h2>
      <p>We received a request to reset your password. Use the code below:</p>
      <div class="code-box">
        <div class="code">${code}</div>
        <p style="color:#718096;margin:8px 0 0;font-size:13px;">Expires in 30 minutes</p>
      </div>
      <p>If you didn't request this, please secure your account immediately.</p>
    `)
  });
};

export const sendPaymentConfirmationEmail = async (email, name, data) => {
  const { factory_name, amount, currency, slots, transaction_code } = data;
  return callBrevoAPI({
    to: [{ email, name }],
    subject: `Investment Confirmed — ${factory_name}`,
    htmlContent: baseTemplate('Investment Confirmed', `
      <h2>Investment Confirmed! 🎉</h2>
      <p>Dear ${name},</p>
      <p>Your investment in <strong>${factory_name}</strong> has been confirmed.</p>
      <div class="divider"></div>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px 0;color:#718096;">Amount Paid</td><td style="padding:8px 0;font-weight:700;text-align:right;">${currency} ${parseFloat(amount).toLocaleString()}</td></tr>
        <tr><td style="padding:8px 0;color:#718096;">Slots Purchased</td><td style="padding:8px 0;font-weight:700;text-align:right;">${slots}</td></tr>
        <tr><td style="padding:8px 0;color:#718096;">Reference</td><td style="padding:8px 0;font-family:monospace;text-align:right;">${transaction_code}</td></tr>
      </table>
      <div class="divider"></div>
      <p>Your investment is now active. Log in to your dashboard to track your returns.</p>
      <a href="${process.env.FRONTEND_URL}/dashboard" class="btn">View Dashboard</a>
    `)
  });
};

export const sendWelcomeApprovalEmail = async (email, name) => {
  return callBrevoAPI({
    to: [{ email, name }],
    subject: 'Your AIRSP Account Has Been Approved',
    htmlContent: baseTemplate('Account Approved', `
      <h2>You're All Set, ${name}! ✅</h2>
      <p>Your AIRSP Partners account has been approved by our team.</p>
      <p>You can now browse factories across Africa and start investing.</p>
      <a href="${process.env.FRONTEND_URL}/login" class="btn">Log In Now</a>
    `)
  });
};
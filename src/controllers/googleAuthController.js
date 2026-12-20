const jwt  = require('jsonwebtoken');
const { pool } = require('../config/database');

const GOOGLE_CLIENT_ID     = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

function getBaseUrl(req) {
  // Di Vercel, x-forwarded-proto dan host selalu akurat
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const host  = req.headers['x-forwarded-host']  || req.get('host');
  return `${proto}://${host}`;
}

// STEP 1 — Redirect user ke halaman login Google
const googleRedirect = (req, res) => {
  const redirectUri = `${getBaseUrl(req)}/api/auth/google/callback`;
  console.log('[Google OAuth] redirectUri:', redirectUri);

  const params = new URLSearchParams({
    client_id:     GOOGLE_CLIENT_ID,
    redirect_uri:  redirectUri,
    response_type: 'code',
    scope:         'openid email profile',
    access_type:   'online',
    prompt:        'select_account',
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
};

// STEP 2 — Google redirect balik ke sini dengan code
const googleCallback = async (req, res) => {
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect('/admin?error=google_denied');
  }

  try {
    const redirectUri = `${getBaseUrl(req)}/api/auth/google/callback`;

    // Tukar code dengan access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id:     GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri:  redirectUri,
        grant_type:    'authorization_code',
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('Google token error:', tokenData);
      return res.redirect('/admin?error=google_token_failed');
    }

    // Ambil profil user dari Google
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();

    if (!profile.email) {
      return res.redirect('/admin?error=google_no_email');
    }

    // Cari atau buat user di database
    let user;
    const existing = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [profile.email]
    );

    if (existing.rows.length > 0) {
      user = existing.rows[0];
    } else {
      // Buat user baru — password kosong karena login via Google
      const inserted = await pool.query(
        `INSERT INTO users (name, email, password)
         VALUES ($1, $2, $3) RETURNING *`,
        [profile.name || profile.email.split('@')[0], profile.email, '']
      );
      user = inserted.rows[0];
    }

    // Buat JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Kirim token ke frontend lewat redirect dengan query param
    // Frontend akan simpan ke localStorage
    res.redirect(`/admin?google_token=${token}&user_name=${encodeURIComponent(user.name)}`);

  } catch (err) {
    console.error('Google OAuth error:', err);
    res.redirect('/admin?error=google_failed');
  }
};

module.exports = { googleRedirect, googleCallback };

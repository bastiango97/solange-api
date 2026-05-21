const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');
const {
  buildAuthResponse,
  clearRefreshTokenCookie,
  getRefreshTokenSecret,
  setRefreshTokenCookie,
  signAccessToken,
  signRefreshToken,
} = require('../lib/authTokens');

const generate6DigitCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const register = async (req, res) => {
  const { email, password } = req.body;

  try {
    const existing = await prisma.users.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email already in use' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const verificationCode = generate6DigitCode();
    const expiration = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.users.create({
      data: {
        email,
        password_hash: hashedPassword,
        role: 'user',
        is_verified: false,
        verification_token: verificationCode,
        verification_expires: expiration,
      },
    });

    res.status(201).json({ message: 'User registered. Check email for verification code.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.users.findUnique({ where: { email } });
    if (!user || user.is_active === false) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    setRefreshTokenCookie(res, refreshToken);
    res.status(200).json({
      message: 'Login successful',
      ...buildAuthResponse(user, accessToken),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const refreshAccessToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ error: 'No refresh token provided' });
  }

  try {
    const decoded = jwt.verify(refreshToken, getRefreshTokenSecret());

    if (decoded.token_type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const user = await prisma.users.findUnique({
      where: { user_id: decoded.user_id },
    });

    if (!user || user.is_active === false) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const accessToken = signAccessToken(user);
    const nextRefreshToken = signRefreshToken(user);

    setRefreshTokenCookie(res, nextRefreshToken);
    return res.status(200).json(buildAuthResponse(user, accessToken));
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
};

const logout = async (req, res) => {
  clearRefreshTokenCookie(res);
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });

  return res.status(200).json({ message: 'Logout successful' });
};

const verifyUser = async (req, res) => {
  const { email, code } = req.body;

  try {
    const user = await prisma.users.findUnique({ where: { email } });
    if (!user || user.verification_token !== code) {
      return res.status(400).json({ error: 'Invalid code or email' });
    }

    if (user.is_verified) {
      return res.status(400).json({ error: 'User already verified' });
    }

    if (user.verification_expires && user.verification_expires < new Date()) {
      return res.status(400).json({ error: 'Verification code expired' });
    }

    await prisma.users.update({
      where: { email },
      data: {
        is_verified: true,
        verification_token: null,
        verification_expires: null,
      },
    });

    res.status(200).json({ message: 'User successfully verified' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const requestPasswordReset = async (req, res) => {
  const { email } = req.body;

  try {
    const user = await prisma.users.findUnique({ where: { email } });
    if (!user) {
      return res.status(200).json({ message: 'If the account exists, an email will be sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.users.update({
      where: { email },
      data: {
        reset_token: resetToken,
        reset_expires: expires,
      },
    });

    res.status(200).json({ message: 'Password reset token generated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const resetPassword = async (req, res) => {
  const { token, newPassword } = req.body;

  try {
    const user = await prisma.users.findFirst({
      where: {
        reset_token: token,
        reset_expires: {
          gte: new Date(),
        },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    await prisma.users.update({
      where: { user_id: user.user_id },
      data: {
        password_hash: hashed,
        reset_token: null,
        reset_expires: null,
      },
    });

    res.status(200).json({ message: 'Password reset successful' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  verifyUser,
  requestPasswordReset,
  resetPassword,
};

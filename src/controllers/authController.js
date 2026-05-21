const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
    const prisma = require('../lib/prisma');
const crypto = require('crypto');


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
      const expiration = new Date(Date.now() + 15 * 60 * 1000); // 15 min
  
      const user = await prisma.users.create({
        data: {
          email,
          password_hash: hashedPassword,
          role: 'user',
          is_verified: false,
          verification_token: verificationCode,
          verification_expires: expiration,
        },
      });
  
      // Aquí iría el envío de correo con el código (más adelante)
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
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });
  
      const token = jwt.sign(
        {
          user_id: user.user_id,
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '365d' }
      );
  
      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // solo en HTTPS en producción
        sameSite: 'strict',
        maxAge: 365 * 24 * 60 * 60 * 1000, // 365 días en milisegundos
      });
  
      res.status(200).json({ message: 'Login successful' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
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
      const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
  
      await prisma.users.update({
        where: { email },
        data: {
          reset_token: resetToken,
          reset_expires: expires,
        },
      });
  
      // Aquí se enviaría el correo con el link incluyendo el token como parámetro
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
  
module.exports = { register, login, verifyUser, requestPasswordReset, resetPassword};

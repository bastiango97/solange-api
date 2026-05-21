const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../lib/prisma');

const adminLogin = async (req, res) => {
    const { email, password } = req.body;
  
    try {
      const user = await prisma.users.findUnique({ where: { email } });
  
      if (!user || user.role !== 'admin') {
        return res.status(401).json({ error: 'Unauthorized' });
      }
  
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) return res.status(401).json({ error: 'Unauthorized' });
  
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
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 365 * 24 * 60 * 60 * 1000, // 1 año
      });
  
      res.status(200).json({ message: 'Admin login successful' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  };
  
const adminRegister = async (req, res) => {
  const { email, password } = req.body;

  try {
    const existing = await prisma.users.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email already in use' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.users.create({
      data: {
        email,
        password_hash: hashedPassword,
        role: 'admin',
      },
    });

    res.status(201).json({ message: 'Admin registered', user_id: user.user_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { adminLogin, adminRegister };

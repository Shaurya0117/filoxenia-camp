const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const DEMO_ACCOUNTS = {
  parent: {
    name: 'Elena Papadopoulos',
    email: 'demo-parent@filoxenia.com',
    role: 'parent',
  },
  admin: {
    name: 'Nikos Nikolaidis',
    email: 'demo-admin@filoxenia.com',
    role: 'admin',
  },
  staff: {
    name: 'Maria Georgiou',
    email: 'demo-staff@filoxenia.com',
    role: 'staff',
  },
};

const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please provide all required fields' });
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password_hash,
        role: role || 'staff',
      },
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password' });
    }

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
};

const demoLogin = async (req, res) => {
  try {
    const requestedRole = String(req.body?.role || '').toLowerCase();
    const profile = DEMO_ACCOUNTS[requestedRole];

    if (!profile) {
      return res.status(400).json({ error: 'Invalid demo role. Choose parent, admin, or staff.' });
    }

    let user = await prisma.user.findUnique({ where: { email: profile.email } });
    if (!user) {
      const salt = await bcrypt.genSalt(10);
      const demoPassword = process.env.DEMO_USER_PASSWORD || 'FiloxeniaDemo2026!';
      const password_hash = await bcrypt.hash(demoPassword, salt);

      user = await prisma.user.create({
        data: {
          name: profile.name,
          email: profile.email,
          password_hash,
          role: profile.role,
          is_active: true,
        },
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Demo login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Demo login error:', error);
    res.status(500).json({ error: 'Server error during demo login' });
  }
};

module.exports = {
  register,
  login,
  demoLogin,
};

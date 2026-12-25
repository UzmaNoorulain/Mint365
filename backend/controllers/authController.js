const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const Savings = require('../models/Savings');
const { calculateStats } = require('../utils/challenge');
const { cookieOptions } = require('../middleware/authMiddleware');

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt };
}

function setSession(res, userId, rememberMe) {
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(userId),
    algorithm: 'HS256',
    expiresIn: Math.floor(maxAge / 1000)
  });
  res.cookie('save365_token', token, cookieOptions(maxAge));
}

async function register(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = body.password;
    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'Enter a valid name, email, and password (10–72 characters).' });
    }
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
    await Savings.create({ userId: user._id, completedDays: [] });
    setSession(res, user._id, true);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const user = await User.findOne({ email }).select('+password');
    if (!user || Buffer.byteLength(password, 'utf8') > 72 || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    setSession(res, user._id, body.rememberMe === true);
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  res.clearCookie('save365_token', cookieOptions());
  return res.json({ message: 'You have been signed out.' });
}

async function me(req, res, next) {
  try {
    const [user, savings] = await Promise.all([
      User.findById(req.userId),
      Savings.findOne({ userId: req.userId }).lean()
    ]);
    if (!user) return res.status(401).json({ message: 'Please sign in to continue.' });
    return res.json({
      user: publicUser(user),
      stats: calculateStats(savings?.completedDays || [])
    });
  } catch (error) {
    return next(error);
  }
}

async function forgotPassword(req, res, next) {
  try {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(503).json({ message: 'Password reset email is not configured. Please contact the site administrator.' });
    }
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const user = await User.findOne({ email });
    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.passwordResetExpires = Date.now() + 30 * 60 * 1000;
      await user.save();
      const origin = process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`;
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: 'Reset your Save365 password',
        text: `Reset your password within 30 minutes: ${origin}/reset-password.html?token=${resetToken}`,
        html: `<p>Reset your password within 30 minutes:</p><p><a href="${origin}/reset-password.html?token=${resetToken}">Reset password</a></p>`
      });
    }
    return res.json({ message: 'If an account matches that email, a password reset link has been sent.' });
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const token = typeof body.token === 'string' ? body.token : '';
    const password = body.password;
    if (!/^[a-f0-9]{64}$/.test(token) || typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
      return res.status(400).json({ message: 'This reset link is invalid or expired, or the password does not meet requirements.' });
    }
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    }).select('+passwordResetToken +passwordResetExpires');
    if (!user) return res.status(400).json({ message: 'This reset link is invalid or expired.' });
    user.password = await bcrypt.hash(password, 12);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.json({ message: 'Your password has been updated. You can now sign in.' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, logout, me, forgotPassword, resetPassword };

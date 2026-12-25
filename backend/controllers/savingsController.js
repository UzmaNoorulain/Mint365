const Savings = require('../models/Savings');
const { calculateStats } = require('../utils/challenge');

async function getSavings(req, res, next) {
  try {
    const record = await Savings.findOne({ userId: req.userId }).lean();
    const completedDays = record?.completedDays || [];
    return res.json({ completedDays, stats: calculateStats(completedDays) });
  } catch (error) {
    return next(error);
  }
}

async function completeDay(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { day } = body;
    if (!Number.isInteger(day) || day < 1 || day > 365) {
      return res.status(400).json({ message: 'Choose a whole-number day between 1 and 365.' });
    }
    try {
      await Savings.updateOne(
        { userId: req.userId },
        { $setOnInsert: { userId: req.userId, completedDays: [] } },
        { upsert: true, runValidators: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    const record = await Savings.findOneAndUpdate(
      { userId: req.userId, 'completedDays.day': { $ne: day } },
      { $push: { completedDays: { day, amount: day, completedAt: new Date() } } },
      { new: true, runValidators: true }
    ).lean();
    if (!record) return res.status(409).json({ message: `Day ${day} is already saved.` });
    return res.status(201).json({ completedDays: record.completedDays, stats: calculateStats(record.completedDays) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'This day is already saved.' });
    return next(error);
  }
}

async function undoDay(req, res, next) {
  try {
    const day = Number(req.params.day);
    if (!Number.isInteger(day) || day < 1 || day > 365) {
      return res.status(400).json({ message: 'Day must be a whole number between 1 and 365.' });
    }
    const record = await Savings.findOneAndUpdate(
      { userId: req.userId, 'completedDays.day': day },
      { $pull: { completedDays: { day } } },
      { new: true }
    ).lean();
    if (!record) return res.status(404).json({ message: `Day ${day} is not in your savings history.` });
    return res.json({ completedDays: record.completedDays, stats: calculateStats(record.completedDays) });
  } catch (error) {
    return next(error);
  }
}

async function resetChallenge(req, res, next) {
  try {
    const record = await Savings.findOneAndUpdate(
      { userId: req.userId },
      { $set: { completedDays: [] } },
      { new: true, upsert: true, runValidators: true }
    ).lean();
    return res.json({ completedDays: record.completedDays, stats: calculateStats(record.completedDays) });
  } catch (error) {
    return next(error);
  }
}

async function history(req, res, next) {
  try {
    const record = await Savings.findOne({ userId: req.userId }).lean();
    let completedDays = [...(record?.completedDays || [])]
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) completedDays = completedDays.filter(({ day }) => `day ${day}`.includes(search.toLowerCase()) || String(day) === search);
    return res.json({ completedDays, stats: calculateStats(record?.completedDays || []) });
  } catch (error) {
    return next(error);
  }
}

async function exportCsv(req, res, next) {
  try {
    const record = await Savings.findOne({ userId: req.userId }).lean();
    const completedDays = [...(record?.completedDays || [])]
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    const rows = [
      ['Day', 'Amount (INR)', 'Status', 'Saved at'],
      ...completedDays.map(({ day, amount, completedAt }) => [
        `Day ${day}`, amount, 'Saved', new Date(completedAt).toISOString()
      ])
    ];
    const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="save365-history.csv"',
      'Cache-Control': 'no-store'
    });
    return res.send(`\uFEFF${csv}`);
  } catch (error) {
    return next(error);
  }
}

module.exports = { getSavings, completeDay, undoDay, resetChallenge, history, exportCsv };

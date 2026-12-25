const mongoose = require('mongoose');

const completedDaySchema = new mongoose.Schema({
  day: { type: Number, required: true, min: 1, max: 365, validate: Number.isInteger },
  amount: { type: Number, required: true, min: 1, max: 365, validate: Number.isInteger },
  completedAt: { type: Date, required: true, default: Date.now }
}, { _id: false });

const savingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  completedDays: {
    type: [completedDaySchema],
    default: [],
    validate: {
      validator(days) {
        const uniqueDays = new Set(days.map(({ day }) => day));
        return uniqueDays.size === days.length && days.every(({ day, amount }) => day === amount);
      },
      message: 'Days must be unique and each amount must match its day.'
    }
  }
}, { timestamps: true });

module.exports = mongoose.model('Savings', savingsSchema);

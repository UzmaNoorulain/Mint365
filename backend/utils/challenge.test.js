const test = require('node:test');
const assert = require('node:assert/strict');
const { TARGET_AMOUNT, DAY_COUNT, calculateStats } = require('./challenge');

test('challenge target equals the sum of all day amounts', () => {
  assert.equal(DAY_COUNT, 365);
  assert.equal(TARGET_AMOUNT, 66795);
  assert.equal(calculateStats(Array.from({ length: 365 }, (_, index) => ({
    day: index + 1,
    amount: index + 1
  }))).totalSaved, TARGET_AMOUNT);
});

test('empty challenge starts at zero with all days and amount remaining', () => {
  assert.deepEqual(calculateStats([]), {
    totalSaved: 0,
    completedDaysCount: 0,
    remainingDays: 365,
    progressPercentage: 0,
    remainingAmount: 66795,
    targetAmount: 66795
  });
});

test('stats are derived from completed amounts, not client totals', () => {
  assert.deepEqual(calculateStats([{ day: 14, amount: 14 }, { day: 1, amount: 1 }]), {
    totalSaved: 15,
    completedDaysCount: 2,
    remainingDays: 363,
    progressPercentage: 0.5,
    remainingAmount: 66780,
    targetAmount: 66795
  });
});

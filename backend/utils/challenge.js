const TARGET_AMOUNT = 66795;
const DAY_COUNT = 365;

function calculateStats(completedDays = []) {
  const totalSaved = completedDays.reduce((total, item) => total + item.amount, 0);
  const completedDaysCount = completedDays.length;
  return {
    totalSaved,
    completedDaysCount,
    remainingDays: DAY_COUNT - completedDaysCount,
    progressPercentage: Number(((completedDaysCount / DAY_COUNT) * 100).toFixed(1)),
    remainingAmount: TARGET_AMOUNT - totalSaved,
    targetAmount: TARGET_AMOUNT
  };
}

module.exports = { TARGET_AMOUNT, DAY_COUNT, calculateStats };

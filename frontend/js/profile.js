(() => {
  const { api, toast, formatMoney, sessionReady } = window.Save365;
  sessionReady.then(async user => {
    if (!user) return;
    try {
      const result = await api('/api/savings');
      document.querySelectorAll('[data-stat="totalSaved"]').forEach(element => { element.textContent = formatMoney(result.stats.totalSaved); });
      document.querySelectorAll('[data-stat="completedDaysCount"]').forEach(element => { element.textContent = result.stats.completedDaysCount; });
    } catch (error) {
      toast(error.message, 'error');
    }
  });
})();

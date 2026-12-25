(() => {
  const { api, toast, formatMoney, sessionReady } = window.Save365;
  const rows = document.querySelector('#history-rows');
  const empty = document.querySelector('#history-empty');
  const search = document.querySelector('#history-search');
  const count = document.querySelector('#history-count');
  let timer;

  function render(items) {
    rows.replaceChildren();
    empty.hidden = items.length > 0;
    count.textContent = items.length ? `${items.length} ${items.length === 1 ? 'saved day' : 'saved days'}` : '';
    const emptyTitle = empty.querySelector('h3');
    const emptyMessage = empty.querySelector('p');
    const emptyLink = empty.querySelector('a');
    if (search.value.trim()) {
      emptyTitle.textContent = 'No saved days match';
      emptyMessage.textContent = 'Try another day number to find a saving.';
      emptyLink.hidden = true;
    } else {
      emptyTitle.textContent = 'Your story starts with day one';
      emptyMessage.textContent = 'When you complete a day, you’ll find it here.';
      emptyLink.hidden = false;
    }
    const fragment = document.createDocumentFragment();
    items.forEach(item => {
      const row = document.createElement('tr');
      const day = document.createElement('td');
      day.textContent = `Day ${item.day}`;
      const amount = document.createElement('td');
      amount.className = 'amount-cell';
      amount.textContent = formatMoney(item.amount);
      const status = document.createElement('td');
      const pill = document.createElement('span');
      pill.className = 'status-pill';
      pill.innerHTML = '<i class="fa-solid fa-check"></i> Saved';
      status.append(pill);
      const date = document.createElement('td');
      date.textContent = new Date(item.completedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      row.append(day, amount, status, date);
      fragment.append(row);
    });
    rows.append(fragment);
  }

  async function loadHistory() {
    const params = new URLSearchParams();
    if (search.value.trim()) params.set('search', search.value.trim());
    const result = await api(`/api/savings/history${params.size ? `?${params}` : ''}`);
    render(result.completedDays);
    document.querySelectorAll('[data-stat="totalSaved"]').forEach(element => { element.textContent = formatMoney(result.stats.totalSaved); });
    document.querySelectorAll('[data-stat="completedDaysCount"]').forEach(element => { element.textContent = result.stats.completedDaysCount; });
  }

  search.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => loadHistory().catch(error => toast(error.message, 'error')), 220);
  });
  document.querySelector('#export-csv').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const base = window.SAVE365_API_BASE.replace(/\/$/, '');
      const response = await fetch(`${base}/api/savings/export`, { credentials: 'include' });
      if (!response.ok) {
        let payload = {};
        try { payload = await response.json(); } catch { /* The API may return a non-JSON error. */ }
        throw new Error(payload.message || 'Could not export your history.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'save365-history.csv';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Your saving history is ready to download.');
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  sessionReady.then(user => { if (user) loadHistory().catch(error => toast(error.message, 'error')); });
})();

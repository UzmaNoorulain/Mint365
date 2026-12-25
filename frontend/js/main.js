(() => {
  const apiBase = window.SAVE365_API_BASE.replace(/\/$/, '');

  async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && typeof options.body !== 'string') {
      headers.set('Content-Type', 'application/json');
      options.body = JSON.stringify(options.body);
    }
    let response;
    try {
      response = await fetch(`${apiBase}${path}`, {
        ...options,
        headers,
        credentials: 'include'
      });
    } catch {
      throw Object.assign(new Error('Could not reach Save365. Check your connection and try again.'), { status: 0 });
    }
    let payload = {};
    try { payload = await response.json(); } catch { /* Non-JSON responses use the standard message below. */ }
    if (!response.ok) {
      throw Object.assign(new Error(payload.message || 'Something went wrong. Please try again.'), { status: response.status });
    }
    return payload;
  }

  function toast(message, type = 'success') {
    const region = document.querySelector('#toast-region');
    if (!region) return;
    const item = document.createElement('div');
    item.className = `toast${type === 'error' ? ' error' : ''}`;
    const icon = document.createElement('i');
    icon.className = `fa-solid ${type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'}`;
    const text = document.createElement('span');
    text.textContent = message;
    item.append(icon, text);
    region.append(item);
    window.setTimeout(() => item.remove(), 4200);
  }

  const formatMoney = amount => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
  function setUser(user) {
    document.querySelectorAll('[data-user-name]').forEach(element => { element.textContent = user.name; });
    document.querySelectorAll('[data-avatar]').forEach(element => {
      element.textContent = user.name.trim().charAt(0).toUpperCase() || '✿';
      element.setAttribute('aria-label', `${user.name}'s profile`);
    });
  }

  const page = document.body.dataset.page;
  const sessionReady = ['dashboard', 'history', 'profile'].includes(page)
    ? api('/api/auth/me').then(({ user }) => {
      setUser(user);
      if (page === 'profile') {
        document.querySelector('#profile-email').textContent = user.email;
        document.querySelector('#profile-created').textContent = new Date(user.createdAt).toLocaleDateString(undefined, {
          year: 'numeric', month: 'long', day: 'numeric'
        });
      }
      return user;
    }).catch(error => {
      if (error.status === 401) window.location.replace('login.html');
      else toast(error.message, 'error');
      return null;
    })
    : Promise.resolve(null);

  document.querySelectorAll('[data-logout]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.replace('login.html');
    } catch (error) {
      button.disabled = false;
      toast(error.message, 'error');
    }
  }));

  const sidebar = document.querySelector('#sidebar');
  const backdrop = document.querySelector('#sidebar-backdrop');
  const menuButton = document.querySelector('.menu-toggle');
  function closeSidebar() {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  }
  menuButton?.addEventListener('click', () => {
    const open = sidebar.classList.toggle('open');
    backdrop.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
  });
  backdrop?.addEventListener('click', closeSidebar);

  if (page !== 'dashboard') {
    const resetButton = document.querySelector('#reset-challenge');
    const resetModal = document.querySelector('#reset-modal');
    const confirmReset = document.querySelector('#confirm-reset');
    resetButton?.addEventListener('click', () => {
      resetModal.hidden = false;
      confirmReset.focus();
    });
    resetModal?.querySelectorAll('[data-reset-close]').forEach(button => button.addEventListener('click', () => {
      resetModal.hidden = true;
    }));
    resetModal?.addEventListener('click', event => {
      if (event.target === resetModal) resetModal.hidden = true;
    });
    confirmReset?.addEventListener('click', async () => {
      confirmReset.disabled = true;
      try {
        await api('/api/savings/reset', { method: 'DELETE' });
        resetModal.hidden = true;
        toast('Your challenge has been reset. Every journey can begin again.');
        window.setTimeout(() => window.location.replace('index.html'), 900);
      } catch (error) {
        toast(error.message, 'error');
      } finally {
        confirmReset.disabled = false;
      }
    });
  }

  window.Save365 = { api, toast, formatMoney, setUser, sessionReady };
})();

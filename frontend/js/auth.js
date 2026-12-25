(() => {
  const { api, toast } = window.Save365;
  const page = document.body.dataset.page;

  document.querySelectorAll('.password-toggle').forEach(button => button.addEventListener('click', () => {
    const input = button.parentElement.querySelector('input');
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
    button.innerHTML = `<i class="fa-regular ${visible ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
  }));

  if (['login', 'register'].includes(page)) {
    api('/api/auth/me').then(() => window.location.replace('index.html')).catch(error => {
      if (error.status !== 401 && error.status !== 0) toast(error.message, 'error');
    });
  }

  const loginForm = document.querySelector('#login-form');
  loginForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = loginForm.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const form = new FormData(loginForm);
      await api('/api/auth/login', {
        method: 'POST',
        body: { email: form.get('email'), password: form.get('password'), rememberMe: form.get('rememberMe') === 'on' }
      });
      window.location.replace('index.html');
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
    }
  });

  const registerForm = document.querySelector('#register-form');
  registerForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(registerForm);
    const password = form.get('password');
    if (password !== form.get('confirmPassword')) {
      toast('Those passwords do not match yet.', 'error');
      return;
    }
    const button = registerForm.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      await api('/api/auth/register', {
        method: 'POST',
        body: { name: form.get('name'), email: form.get('email'), password }
      });
      window.location.replace('index.html');
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
    }
  });

  const forgotForm = document.querySelector('#forgot-form');
  forgotForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = forgotForm.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const form = new FormData(forgotForm);
      const result = await api('/api/auth/forgot-password', { method: 'POST', body: { email: form.get('email') } });
      toast(result.message);
      forgotForm.reset();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  const resetForm = document.querySelector('#reset-form');
  resetForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(resetForm);
    if (form.get('password') !== form.get('confirmPassword')) {
      toast('Those passwords do not match yet.', 'error');
      return;
    }
    const token = new URLSearchParams(window.location.search).get('token');
    if (!token) {
      toast('This reset link is missing its token. Request a new link.', 'error');
      return;
    }
    const button = resetForm.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await api('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password: form.get('password') }
      });
      toast(result.message);
      window.history.replaceState({}, '', window.location.pathname);
      window.setTimeout(() => window.location.replace('login.html'), 1500);
    } catch (error) {
      toast(error.message, 'error');
      button.disabled = false;
    }
  });
})();

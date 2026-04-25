document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const data = await apiCall('/auth/login', 'POST', { email, password });
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        
        if (data.role === 'admin') window.location.href = '/admin-dashboard.html';
        else if (data.role === 'affiliate') window.location.href = '/affiliate-dashboard.html';
        else window.location.href = '/operator-dashboard.html';
      } catch (err) {
        alert(err.message);
      }
    });
  }

  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const role = document.getElementById('role').value;
      try {
        await apiCall('/auth/register', 'POST', { name, email, password, role });
        alert('Signup successful! Please login.');
        window.location.href = '/index.html';
      } catch (err) {
        alert(err.message);
      }
    });
  }
});

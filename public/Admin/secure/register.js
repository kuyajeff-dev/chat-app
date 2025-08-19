const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const registerBtn = document.getElementById('register-btn');
const msg = document.getElementById('msg');

registerBtn.addEventListener('click', async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!email || !password) {
    msg.textContent = 'Email and password required';
    return;
  }

  msg.textContent = 'Registering...';
  console.log('[Frontend] Register request:', { email });

  try {
    const res = await fetch('/admin/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    console.log('[Frontend] Register response:', data);

    if (!res.ok) {
      msg.textContent = data.message || 'Registration failed';
      return;
    }

    msg.style.color = 'green';
    msg.textContent = data.message;
    setTimeout(() => {
      window.location.href = '/admin/index.html'; // back to login
    }, 1500);

  } catch (err) {
    console.error('[Frontend] Register error:', err);
    msg.textContent = 'Server error. Check console.';
  }
});

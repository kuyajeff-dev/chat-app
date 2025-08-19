const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const loginBtn = document.getElementById('login-btn');
const msg = document.getElementById('msg');

const otpSection = document.getElementById('otp-section');
const otpInput = document.getElementById('otp');
const verifyBtn = document.getElementById('verify-btn');

let currentEmail = '';

// Step 1: login and request OTP
loginBtn.addEventListener('click', async () => {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();
  currentEmail = email;

  if (!email || !password) {
    msg.textContent = 'Email and password required';
    return;
  }

  msg.style.color = 'black';
  msg.textContent = 'Logging in...';
  console.log('[Frontend] Login request:', { email });

  try {
    const res = await fetch('/admin/index', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    console.log('[Frontend] Login response:', data);

    if (!res.ok) {
      msg.style.color = 'red';
      msg.textContent = data.message || 'Login failed';
      return;
    }

    // Show OTP input section
    msg.style.color = 'green';
    msg.textContent = 'OTP sent to your email. Enter OTP below:';
    otpSection.style.display = 'block';

  } catch (err) {
    console.error('[Frontend] Login error:', err);
    msg.style.color = 'red';
    msg.textContent = 'Server error. Check console.';
  }
});

// Step 2: verify OTP
verifyBtn.addEventListener('click', async () => {
  const otp = otpInput.value.trim();
  if (!otp || !currentEmail) {
    msg.textContent = 'Enter OTP';
    return;
  }

  msg.textContent = 'Verifying OTP...';
  console.log('[Frontend] Verify OTP request:', { email: currentEmail, otp });

  try {
    const res = await fetch('/admin/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentEmail, otp })
    });

    const data = await res.json();
    console.log('[Frontend] Verify OTP response:', data);

    if (!res.ok) {
      msg.style.color = 'red';
      msg.textContent = data.message || 'OTP verification failed';
      return;
    }

    msg.style.color = 'green';
    msg.textContent = 'OTP verified! Redirecting to Dashboard...';
    setTimeout(() => {
      window.location.href = '/admin/Dashboard.html';
    }, 1500);

  } catch (err) {
    console.error('[Frontend] OTP verify error:', err);
    msg.style.color = 'red';
    msg.textContent = 'Server error. Check console.';
  }
});

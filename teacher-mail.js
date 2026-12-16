// teacher-mail.js
const TEACHER_EMAIL = 'info@roboventors.in';

function copyTeacherEmail() {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(TEACHER_EMAIL).catch(() => { });
  }
  const statusEl = document.getElementById('mailStatusMsg');
  if (statusEl) {
    statusEl.textContent = `Copied ${TEACHER_EMAIL}`;
  }
  if (typeof showToast === 'function') {
    showToast(`Copied ${TEACHER_EMAIL}`);
  }
}

function openTeacherMailApp() {
  const name = document.getElementById('mailSenderName')?.value.trim() || '';
  const email = document.getElementById('mailSenderEmail')?.value.trim() || '';
  const subject = document.getElementById('mailSubject')?.value.trim() || 'Roboventors Inquiry';
  const message = document.getElementById('mailMessage')?.value.trim() || '';

  const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
  const mailtoUrl = `mailto:${encodeURIComponent(TEACHER_EMAIL)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const statusEl = document.getElementById('mailStatusMsg');
  if (statusEl) {
    statusEl.textContent = 'Opening your default email app...';
  }
  window.location.href = mailtoUrl;
}

async function sendTeacherEmailDirect(event) {
  event.preventDefault();

  const form = event.target;
  const name = document.getElementById('mailSenderName')?.value.trim();
  const email = document.getElementById('mailSenderEmail')?.value.trim();
  const subject = document.getElementById('mailSubject')?.value.trim();
  const message = document.getElementById('mailMessage')?.value.trim();
  const statusEl = document.getElementById('mailStatusMsg');
  const btn = document.getElementById('sendMailBtn');

  if (!name || !email || !subject || !message) return;

  if (btn) btn.disabled = true;
  if (statusEl) statusEl.textContent = 'Sending mail...';

  const contactUrl =
    window.location.port === '3000'
      ? '/api/contact'
      : 'http://localhost:3000/api/contact';

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(contactUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ name, email, subject, message })
    });

    const data = await res.json();

    if (res.ok && data.ok) {
      if (statusEl) statusEl.textContent = 'Mail sent to Roboventor.';
      if (typeof showToast === 'function') showToast('Mail sent to Roboventor.');
      form.reset();
    } else {
      if (statusEl) {
        statusEl.textContent = data.error || 'Could not send mail.';
      }
    }
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `Server mail failed. <button type="button" class="btn btn-outline btn-sm" onclick="openTeacherMailApp()">Open in Email App</button>`;
    }
  } finally {
    clearTimeout(timeoutId);
    if (btn) btn.disabled = false;
  }
}
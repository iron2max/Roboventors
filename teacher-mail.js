// teacher-mail.js
const TEACHER_EMAIL = 'info@roboventors.in';
const MAIL_REMOTE_ORIGIN = 'http://192.168.0.103:3000';

function getContactApiUrl() {
  const { hostname, port, protocol } = window.location;
  if (
    port === '3000' ||
    hostname === 'www.roboventors.in' ||
    hostname === 'roboventors.in'
  ) {
    return '/api/contact';
  }
  if (protocol === 'http:' || protocol === 'https:') {
    return `${MAIL_REMOTE_ORIGIN}/api/contact`;
  }
  return 'https://www.roboventors.in/api/contact';
}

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
  event?.preventDefault?.();

  const form = event?.target?.closest?.('form') || event?.currentTarget || null;
  const name = document.getElementById('mailSenderName')?.value.trim();
  const email = document.getElementById('mailSenderEmail')?.value.trim();
  const subject = document.getElementById('mailSubject')?.value.trim();
  const message = document.getElementById('mailMessage')?.value.trim();
  const statusEl = document.getElementById('mailStatusMsg');
  const btn = document.getElementById('sendMailBtn');

  if (!name || !email || !subject || !message) {
    if (statusEl) statusEl.textContent = 'Please fill in all fields.';
    return false;
  }

  if (btn) btn.disabled = true;
  if (statusEl) statusEl.textContent = 'Sending mail...';

  const contactUrl = getContactApiUrl();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(contactUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ name, email, subject, message })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok && data.ok) {
      if (statusEl) statusEl.textContent = 'Mail sent to Roboventor.';
      if (typeof showToast === 'function') showToast('Mail sent to Roboventor.');
      form?.reset?.();
    } else {
      const errMsg = data.error || `Could not send mail (${res.status}).`;
      if (statusEl) {
        statusEl.textContent = `${errMsg} You can also email ${TEACHER_EMAIL} directly.`;
      }
      if (typeof showToast === 'function') showToast(errMsg);
    }
  } catch (err) {
    const msg =
      err?.name === 'AbortError'
        ? 'Request timed out while sending mail.'
        : `Unable to reach mail server. You can email ${TEACHER_EMAIL} directly.`;
    if (statusEl) {
      statusEl.textContent = msg;
    }
    if (typeof showToast === 'function') showToast(msg);
  } finally {
    clearTimeout(timeoutId);
    if (btn) btn.disabled = false;
  }

  return false;
}
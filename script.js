const API_BASE =
  window.location.port === '3000' ||
    window.location.hostname === 'www.roboventors.in' ||
    window.location.hostname === 'roboventors.in'
    ? ''
    : 'http://localhost:3000';
const AUTH_TOKEN_KEY = 'roboventors_token';
const ADMIN_TOKEN_KEY = 'roboventors_admin_token';
const GAME_DISCOUNT_KEY = 'roboventors_game_discounts';

const PROMPTS = [
  'Build real bots and bright ideas with Robo — turn screen time into build time!',
  'Quest 1 challenge: Place your hand in front of the eye sensor and make your bot stop cleanly.',
  'Switch between our 3 robot games with ◀ / ▶ and score 150 pts for 5% off per game!',
  'Avishkar 3× Gold team tip: Test sensors under real lighting before every run.'
];

const DEFAULT_QUESTS = [
  { id: 1, title: 'Object Avoider Bot', prompt: 'Put your hand in front of the eye sensor and record the robot stopping.' },
  { id: 2, title: 'Stop, Reverse & Turn', prompt: 'Show your robot stopping at an obstacle, reversing, and turning toward a clear path.' },
  { id: 3, title: 'Line Follower Track', prompt: 'Record your robot following a line around a curve.' },
  { id: 4, title: 'Edge-Safe Table Rover', prompt: 'Show your robot stopping before falling off a table edge.' },
  { id: 5, title: 'Autonomous Maze Solver', prompt: 'Record a full autonomous run through a multi-turn maze.' }
];

const LAB_LIFE_SLIDES = [
  {
    pill: '1 / 3 • Project Problems',
    pillClass: 'pill pill-orange',
    animClass: 'story-anim-slide',
    title: 'Real Bugs & Fixes',
    body: 'During projects, things rarely work on the first try: loose jumper wires, low batteries, sensors reading the wrong distance, or code typos stall a build—and kids love hunting down the bug and watching the fix click!',
    nextHint: 'Click to switch to "Work Together" →',
    svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="14" y="18" width="192" height="114" rx="16" fill="#03254C"/>
      <rect x="34" y="42" width="66" height="46" rx="8" fill="#0A3A70" stroke="#FFB84D" stroke-width="3"/>
      <circle cx="52" cy="65" r="7" fill="#38BDF8"/><circle cx="82" cy="65" r="7" fill="#38BDF8"/>
      <path d="M100 65 C125 65, 120 45, 145 45" stroke="#F58220" stroke-width="4" stroke-dasharray="6 4"/>
      <circle cx="152" cy="45" r="9" fill="#EF4444"/><path d="M148 41 L156 49 M156 41 L148 49" stroke="#FFF" stroke-width="2.5"/>
      <rect x="122" y="82" width="62" height="28" rx="8" fill="#22C55E"/>
      <path d="M138 96 L148 104 L168 88" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  },
  {
    pill: '2 / 3 • Teamwork',
    pillClass: 'pill pill-navy',
    animClass: 'story-anim-flip',
    title: 'Work Together',
    body: 'One student wires the board while another checks the code or tests the frame. Teammates share spare parts, back each other up when things get tricky, and celebrate together when a tough build finally moves.',
    nextHint: 'Click to switch to "Screen Time to Build Time" →',
    svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="14" y="18" width="192" height="114" rx="16" fill="#0A3A70"/>
      <circle cx="66" cy="56" r="18" fill="#FFB84D"/><rect x="44" y="80" width="44" height="36" rx="12" fill="#F58220"/>
      <circle cx="154" cy="56" r="18" fill="#38BDF8"/><rect x="132" y="80" width="44" height="36" rx="12" fill="#22C55E"/>
      <rect x="92" y="64" width="36" height="28" rx="6" fill="#FFFFFF"/>
      <circle cx="110" cy="78" r="7" fill="#03254C"/>
      <path d="M84 74 L92 74 M128 74 L136 74" stroke="#FFB84D" stroke-width="4" stroke-linecap="round"/>
    </svg>`
  },
  {
    pill: '3 / 3 • Lab Fun',
    pillClass: 'pill pill-gold',
    animClass: 'story-anim-zoom',
    title: 'Screen Time to Build Time',
    body: 'Students trade passive screen scrolling for hands-on building—connecting real sensors, testing physical movement, and creating working robots they can proudly show off.',
    nextHint: 'Click to switch back to "Real Bugs & Fixes" →',
    svg: `<svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="14" y="18" width="192" height="114" rx="16" fill="#03254C"/>
      <rect x="34" y="44" width="52" height="62" rx="8" fill="#1E293B" stroke="#94A3B8" stroke-width="2"/>
      <path d="M52 67 L68 75 L52 83 Z" fill="#94A3B8"/>
      <path d="M96 75 L122 75 M114 67 L122 75 L114 83" stroke="#FFB84D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="132" y="46" width="56" height="48" rx="12" fill="#FFB84D"/>
      <rect x="142" y="58" width="36" height="14" rx="7" fill="#03254C"/>
      <circle cx="151" cy="65" r="3.5" fill="#38BDF8"/><circle cx="169" cy="65" r="3.5" fill="#38BDF8"/>
      <circle cx="145" cy="104" r="9" fill="#F58220"/><circle cx="175" cy="104" r="9" fill="#F58220"/>
    </svg>`
  }
];

let storeComponents = [
  { id: 'nano', name: 'Arduino Nano', price: 320, desc: 'Compact controller board.', imgUrl: 'arduino nano.jpeg' },
  { id: 'uno', name: 'Arduino Uno R3', price: 480, desc: 'Classic prototyping board.', imgUrl: 'arduino uno.jpeg' },
  { id: 'esp32', name: 'ESP32 Dev Board', price: 450, desc: 'Wi-Fi & Bluetooth board.', imgUrl: 'ESP 32.jpeg' },
  { id: 'ultrasonic', name: 'HC-SR04 Ultrasonic Sensor', price: 95, desc: 'Distance & obstacle sensor.', imgUrl: 'Ultrasonic.jpeg' },
  { id: 'servo', name: 'SG90 Micro Servo', price: 110, desc: 'Compact joint actuator.', imgUrl: 'Servo motor.jpeg' },
  { id: 'l298n', name: 'L298N Motor Driver', price: 160, desc: 'Dual DC motor driver.', imgUrl: 'lab-shelves.jpeg' },
  { id: 'ir', name: 'IR Sensor Module', price: 65, desc: 'Line & edge sensor.', imgUrl: 'lab-shelves.jpeg' },
  { id: 'breadboard', name: 'Breadboard & Jumpers', price: 180, desc: 'Solderless wiring kit.', imgUrl: 'lab-banner.jpeg' }
];
const componentQuantities = {};

let promptIdx = 0;
let currentUser = null;
let quests = [...DEFAULT_QUESTS];
let activeQuestId = 1;
let authTabMode = 'login';
let currentProjectSlide = 0;
let labLifeIdx = 0;
const gameDiscounts = new Set(JSON.parse(localStorage.getItem(GAME_DISCOUNT_KEY) || '[]'));

function showToast(msg) {
  const el = document.getElementById('toastBanner');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), 2800);
}

/* Live Clock */
function updateLiveClock() {
  const now = new Date();
  const clockEl = document.getElementById('liveClock');
  const dateEl = document.getElementById('liveDate');
  const statusEl = document.getElementById('nextClassStatus');
  if (clockEl) clockEl.textContent = now.toLocaleTimeString([], { hour12: false });
  if (dateEl) dateEl.textContent = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  if (statusEl) {
    statusEl.textContent = 'Weekday (Mon/Wed/Fri) & Weekend (Sat/Sun) Batches Open';
  }
}

/* Rotating Prompts */
function cyclePromptManually() {
  promptIdx = (promptIdx + 1) % PROMPTS.length;
  const el = document.getElementById('rotatingPromptText');
  if (el) el.textContent = PROMPTS[promptIdx];
}

function generateAiBuildIdea() {
  const ideas = [
    'Build a hand-stop eye bot that flashes a light when your hand is 15 cm away.',
    'Make a line-following bot that pauses for 1 second at every intersection.',
    'Design a 2-servo gripper that picks up a foam cup and sets it down.'
  ];
  const el = document.getElementById('rotatingPromptText');
  if (el) el.textContent = ideas[Math.floor(Math.random() * ideas.length)];
}

function askAIWithCurrentPrompt() {
  const text = document.getElementById('rotatingPromptText')?.textContent || 'Help me with a robotics project';
  if (typeof toggleChat === 'function') toggleChat(true);
  const input = document.getElementById('chatInput');
  if (input) {
    input.value = text;
    input.focus();
  }
}

/* Key Projects Carousel */
function moveProjectCarousel(direction) {
  const viewport = document.getElementById('projectCarouselViewport');
  const slides = document.querySelectorAll('.project-carousel-slide');
  const counter = document.getElementById('projectCounterPill');
  if (!viewport || slides.length === 0) return;

  currentProjectSlide = (currentProjectSlide + direction + slides.length) % slides.length;
  const targetSlide = slides[currentProjectSlide];
  viewport.scrollTo({
    left: targetSlide.offsetLeft - viewport.offsetLeft,
    behavior: 'smooth'
  });

  if (counter) {
    counter.textContent = `${currentProjectSlide + 1} / ${slides.length}`;
  }
}

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  /* Secret keyboard shortcut to open Admin Panel: Ctrl+Shift+A or Cmd+Shift+A */
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    openAdminModal();
    showToast('Admin Panel opened (Ctrl+Shift+A)');
    return;
  }

  if (isTyping) return;
  if (typeof gameRunning !== 'undefined' && gameRunning) return;

  const projSection = document.getElementById('key-projects');
  if (!projSection) return;
  const rect = projSection.getBoundingClientRect();
  const inView = rect.top < window.innerHeight && rect.bottom > 0;
  if (!inView) return;

  if (e.key === 'ArrowRight') moveProjectCarousel(1);
  else if (e.key === 'ArrowLeft') moveProjectCarousel(-1);
});

/* Single Click-to-Switch Card with Distinct Visuals & Transitions */
function advanceLabLifeCard() {
  labLifeIdx = (labLifeIdx + 1) % LAB_LIFE_SLIDES.length;
  const item = LAB_LIFE_SLIDES[labLifeIdx];

  const cardEl = document.getElementById('labLifeSingleCard');
  const pillEl = document.getElementById('labLifePill');
  const titleEl = document.getElementById('labLifeTitle');
  const bodyEl = document.getElementById('labLifeBody');
  const visualEl = document.getElementById('labLifeVisualBox');
  const hintEl = document.querySelector('#labLifeSingleCard .click-next-hint');
  const indicatorEl = document.getElementById('labLifeStepIndicator');

  if (cardEl) {
    cardEl.classList.remove('story-anim-slide', 'story-anim-flip', 'story-anim-zoom');
    void cardEl.offsetWidth;
    cardEl.classList.add(item.animClass);
  }
  if (pillEl) {
    pillEl.className = item.pillClass;
    pillEl.textContent = item.pill;
  }
  if (titleEl) titleEl.textContent = item.title;
  if (bodyEl) bodyEl.textContent = item.body;
  if (visualEl) visualEl.innerHTML = item.svg;
  if (hintEl) hintEl.textContent = item.nextHint;
  if (indicatorEl) indicatorEl.textContent = `${labLifeIdx + 1} of 3 • Click card to switch`;
}

/* Free Trial Class Form Modal (Offline or Online selectable inside form) */
function openBookingModal(sessionType = 'Free Trial Class') {
  const modal = document.getElementById('bookingModal');
  const title = document.getElementById('bookingModalTitle');
  const typeInput = document.getElementById('bookSessionType');
  const modeSelect = document.getElementById('bookClassMode');
  const statusEl = document.getElementById('bookingStatusMsg');
  if (title) title.textContent = sessionType;
  if (typeInput) typeInput.value = sessionType;
  if (modeSelect) modeSelect.value = 'Offline Lab';
  if (statusEl) statusEl.textContent = '';
  if (modal) modal.classList.add('open');
}

async function submitBookingForm(event) {
  event.preventDefault();
  const sessionType = document.getElementById('bookSessionType')?.value.trim() || 'Free Trial Class';
  const classMode = document.getElementById('bookClassMode')?.value || 'Offline Lab';
  const preferredBatch = document.getElementById('bookPreferredBatch')?.value || 'Weekday Batch (Mon / Wed / Fri)';
  const studentName = document.getElementById('bookStudentName')?.value.trim();
  const studentAge = document.getElementById('bookStudentAge')?.value.trim();
  const parentPhone = document.getElementById('bookParentPhone')?.value.trim();
  const parentEmail = document.getElementById('bookParentEmail')?.value.trim();
  const notes = document.getElementById('bookNotes')?.value.trim();
  const statusEl = document.getElementById('bookingStatusMsg');
  const btn = document.getElementById('bookSubmitBtn');

  if (btn) btn.disabled = true;
  if (statusEl) statusEl.textContent = 'Submitting booking...';

  const messageBody = [
    `Session: ${sessionType}`,
    `Mode: ${classMode}`,
    `Preferred Batch: ${preferredBatch}`,
    `Student Name: ${studentName}`,
    `Student Age/Grade: ${studentAge}`,
    `Parent Phone: ${parentPhone}`,
    `Parent Email: ${parentEmail}`,
    `Notes: ${notes || 'None'}`
  ].join('\n');

  try {
    const res = await fetch(`${API_BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: studentName,
        email: parentEmail,
        subject: `${sessionType} (${classMode}) — ${studentName}`,
        message: messageBody
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      if (statusEl) statusEl.textContent = 'Free trial request sent! We will contact you shortly.';
      showToast('Free trial booked!');
      event.target.reset();
      setTimeout(() => closeModal('bookingModal'), 1200);
    } else {
      if (statusEl) statusEl.textContent = 'Booking saved locally (server offline). Call 9100147430 to confirm.';
      showToast('Booking noted!');
    }
  } catch {
    if (statusEl) statusEl.textContent = 'Server is offline—request noted locally. Call 9100147430 to confirm.';
    showToast('Booking noted!');
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* Electronic Components Store & Order (5 Featured + Search + Picture Up, Desc Below, Price Below) */
function renderComponentsStore() {
  const container = document.getElementById('componentsListContainer');
  if (!container) return;

  const query = (document.getElementById('componentSearchInput')?.value || '').trim().toLowerCase();
  const filtered = query
    ? storeComponents.filter((c) =>
      c.name.toLowerCase().includes(query) || c.desc.toLowerCase().includes(query)
    )
    : storeComponents.slice(0, 5);

  if (filtered.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted);">No matching electronic components found.</p>';
    updateComponentsTotal();
    return;
  }

  container.innerHTML = filtered.map((c) => {
    const qty = componentQuantities[c.id] || 0;
    const imgSrc = c.imgUrl || 'lab-banner.jpeg';
    return `
      <div class="component-row-card">
        <img src="${imgSrc}" alt="${c.name}" class="component-part-img" />
        <div class="component-part-meta">
          <strong>${c.name}</strong>
          <p>${c.desc}</p>
        </div>
        <div class="component-qty-controls">
          <span class="price" style="font-size:1.15rem;">₹${c.price}</span>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="ctrl-btn" style="width:34px;height:34px;" onclick="changeComponentQty('${c.id}', -1)">-</button>
            <strong style="min-width:22px; text-align:center;">${qty}</strong>
            <button type="button" class="ctrl-btn" style="width:34px;height:34px;" onclick="changeComponentQty('${c.id}', 1)">+</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
  updateComponentsTotal();
}

function changeComponentQty(id, delta) {
  componentQuantities[id] = Math.max(0, (componentQuantities[id] || 0) + delta);
  renderComponentsStore();
}

function updateComponentsTotal() {
  let total = 0;
  storeComponents.forEach((c) => {
    total += (componentQuantities[c.id] || 0) * c.price;
  });
  const el = document.getElementById('componentsOrderTotal');
  if (el) el.textContent = `₹${total}`;
}

async function submitComponentOrder(event) {
  event.preventDefault();
  const name = document.getElementById('orderCustName')?.value.trim();
  const phone = document.getElementById('orderCustPhone')?.value.trim();
  const email = document.getElementById('orderCustEmail')?.value.trim();
  const notes = document.getElementById('orderCustNotes')?.value.trim();
  const statusEl = document.getElementById('componentOrderStatus');
  const btn = document.getElementById('placeOrderBtn');

  const selectedItems = storeComponents
    .filter((c) => (componentQuantities[c.id] || 0) > 0)
    .map((c) => ({
      name: c.name,
      price: c.price,
      qty: componentQuantities[c.id],
      subtotal: c.price * componentQuantities[c.id]
    }));

  if (selectedItems.length === 0) {
    if (statusEl) statusEl.textContent = 'Please select at least 1 electronic component quantity above.';
    showToast('Select at least 1 component first.');
    return;
  }

  const grandTotal = selectedItems.reduce((sum, item) => sum + item.subtotal, 0);
  if (btn) btn.disabled = true;
  if (statusEl) statusEl.textContent = 'Sending order to Roboventors...';

  try {
    const res = await fetch(`${API_BASE}/api/store/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        notes,
        items: selectedItems,
        total: grandTotal
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      if (statusEl) statusEl.textContent = 'Order sent to Roboventors! We will confirm availability & delivery soon.';
      showToast('Component order sent!');
      Object.keys(componentQuantities).forEach((k) => { componentQuantities[k] = 0; });
      renderComponentsStore();
      event.target.reset();
    } else {
      if (statusEl) statusEl.textContent = `Server offline—order summary ready (Total: ₹${grandTotal}). Contact info@roboventors.in to confirm.`;
    }
  } catch {
    if (statusEl) statusEl.textContent = `Server offline—order summary ready (Total: ₹${grandTotal}). Contact info@roboventors.in to confirm.`;
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* Public Testimonials with Photo Upload & Verification */
function openTestimonialModal() {
  document.getElementById('testimonialModal')?.classList.add('open');
}

async function loadPublicSiteContent() {
  try {
    const res = await fetch(`${API_BASE}/api/site-content`);
    const data = await res.json();
    if (!res.ok || !data.ok) return;

    if (Array.isArray(data.testimonials) && data.testimonials.length > 0) {
      const grid = document.getElementById('testimonialsGrid');
      if (grid) {
        data.testimonials.forEach((t) => {
          const card = document.createElement('div');
          card.className = 'card interactive-card';
          card.innerHTML = `
            ${t.photoUrl ? `<img src="${t.photoUrl}" alt="${t.author}" style="width:100%;height:170px;object-fit:cover;border-radius:12px;margin-bottom:12px;" />` : ''}
            <p>“${t.text}”</p>
            <strong style="display: block; margin-top: 10px; color: var(--navy);">${t.author} (${t.role})</strong>
          `;
          grid.appendChild(card);
        });
      }
    }

    if (Array.isArray(data.gallery) && data.gallery.length > 0) {
      const gGrid = document.getElementById('galleryGrid');
      if (gGrid) {
        data.gallery.forEach((g) => {
          const card = document.createElement('div');
          card.className = 'gallery-card interactive-card';
          card.innerHTML = `<img src="${g.imageUrl}" alt="${g.title}" /><div class="gallery-info"><span class="pill pill-orange">${g.tag}</span><h4>${g.title}</h4><p>${g.desc}</p></div>`;
          gGrid.prepend(card);
        });
      }
    }

    if (Array.isArray(data.components) && data.components.length > 0) {
      const normalized = data.components.map((c) => ({
        ...c,
        imgUrl: c.imgUrl || 'lab-banner.jpeg'
      }));
      storeComponents = [...storeComponents, ...normalized];
      renderComponentsStore();
    }
  } catch {
    // Fallback to static content if backend offline
  }
}

async function submitTestimonial(event) {
  event.preventDefault();
  const author = document.getElementById('testiAuthor')?.value.trim();
  const role = document.getElementById('testiRole')?.value;
  const text = document.getElementById('testiText')?.value.trim();
  const photoFile = document.getElementById('testiPhoto')?.files?.[0];
  const statusEl = document.getElementById('testiStatusMsg');

  const fd = new FormData();
  fd.append('author', author);
  fd.append('role', role);
  fd.append('text', text);
  if (photoFile) fd.append('photo', photoFile);

  if (statusEl) statusEl.textContent = 'Submitting testimonial...';
  try {
    const res = await fetch(`${API_BASE}/api/testimonials`, {
      method: 'POST',
      body: fd
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      if (statusEl) statusEl.textContent = 'Submitted! Your testimonial will appear once verified by Roboventors.';
      showToast('Testimonial sent for verification!');
      event.target.reset();
      setTimeout(() => closeModal('testimonialModal'), 1400);
    } else {
      if (statusEl) statusEl.textContent = 'Server offline—cannot save new submissions until server starts.';
    }
  } catch {
    if (statusEl) statusEl.textContent = 'Server offline—cannot save new submissions until server starts.';
  }
}

/* Admin Console */
function openAdminModal() {
  document.getElementById('adminModal')?.classList.add('open');
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) {
    document.getElementById('adminLoginBox').style.display = 'none';
    document.getElementById('adminDashboardBox').style.display = 'block';
    loadAdminData();
  }
}

async function loginAdmin(event) {
  event.preventDefault();
  const password = document.getElementById('adminPassInput')?.value || '';
  const statusEl = document.getElementById('adminLoginStatus');
  try {
    const res = await fetch(`${API_BASE}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (statusEl) statusEl.textContent = data.error || 'Invalid admin password.';
      return;
    }
    localStorage.setItem(ADMIN_TOKEN_KEY, data.adminToken);
    document.getElementById('adminLoginBox').style.display = 'none';
    document.getElementById('adminDashboardBox').style.display = 'block';
    loadAdminData();
  } catch {
    if (statusEl) statusEl.textContent = 'Start the Node server first to log into Admin.';
  }
}

function logoutAdmin() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  document.getElementById('adminLoginBox').style.display = 'block';
  document.getElementById('adminDashboardBox').style.display = 'none';
}

async function loadAdminData() {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (!token) return;
  try {
    const res = await fetch(`${API_BASE}/api/admin/overview`, {
      headers: { 'x-admin-token': token }
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      logoutAdmin();
      return;
    }

    const qEl = document.getElementById('adminPendingQuests');
    if (qEl) {
      qEl.innerHTML = data.pendingQuests.length === 0
        ? '<p>No pending quest videos.</p>'
        : data.pendingQuests.map((item) => `
            <div class="schedule-row" style="margin-bottom:8px;">
              <div>
                <strong>${item.userName} (${item.userEmail}) — Quest ${item.questId}</strong>
                <span>${item.videoUrl ? `<a href="${item.videoUrl}" target="_blank">Watch Video ↗</a>` : 'Video uploaded'}</span>
              </div>
              <button type="button" class="btn btn-primary btn-sm" onclick="approveQuestVideo('${item.userId}', ${item.questId})">✓ Verify &amp; Grant 5% Off</button>
            </div>
          `).join('');
    }

    const tEl = document.getElementById('adminPendingTestimonials');
    if (tEl) {
      tEl.innerHTML = data.pendingTestimonials.length === 0
        ? '<p>No pending testimonials.</p>'
        : data.pendingTestimonials.map((t) => `
            <div class="schedule-row" style="margin-bottom:8px;">
              <div>
                <strong>${t.author} (${t.role})</strong>
                <span>${t.text}</span>
                ${t.photoUrl ? `<br/><a href="${t.photoUrl}" target="_blank">View Attached Photo ↗</a>` : ''}
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-primary btn-sm" onclick="verifyTestimonial('${t.id}', true)">✓ Publish</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="verifyTestimonial('${t.id}', false)">✕ Reject</button>
              </div>
            </div>
          `).join('');
    }
  } catch {
    showToast('Failed to load admin items.');
  }
}

async function approveQuestVideo(userId, questId) {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  await fetch(`${API_BASE}/api/admin/quests/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
    body: JSON.stringify({ userId, questId })
  });
  showToast(`Verified Quest ${questId}!`);
  loadAdminData();
}

async function verifyTestimonial(id, approve) {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  await fetch(`${API_BASE}/api/admin/testimonials/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
    body: JSON.stringify({ id, approve })
  });
  showToast(approve ? 'Testimonial published!' : 'Testimonial removed.');
  loadAdminData();
}

async function adminAddGalleryItem(event) {
  event.preventDefault();
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const fd = new FormData();
  fd.append('title', document.getElementById('admProjTitle').value.trim());
  fd.append('tag', document.getElementById('admProjTag').value.trim());
  fd.append('desc', document.getElementById('admProjDesc').value.trim());
  fd.append('image', document.getElementById('admProjImg').files[0]);

  const res = await fetch(`${API_BASE}/api/admin/gallery`, {
    method: 'POST',
    headers: { 'x-admin-token': token },
    body: fd
  });
  if (res.ok) {
    showToast('Published project to gallery!');
    event.target.reset();
  }
}

async function adminAddStoreItem(event) {
  event.preventDefault();
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const res = await fetch(`${API_BASE}/api/admin/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
    body: JSON.stringify({
      name: document.getElementById('admStoreName').value.trim(),
      price: Number(document.getElementById('admStorePrice').value),
      imgUrl: document.getElementById('admStoreImg')?.value.trim() || 'lab-banner.jpeg',
      desc: document.getElementById('admStoreDesc').value.trim()
    })
  });
  if (res.ok) {
    showToast('Added component to store!');
    event.target.reset();
  }
}

/* Discounts & Account Sign In / Register / Log Out */
function refreshTotalSavings() {
  const verifiedQuests = currentUser?.completedQuests?.length || 0;
  const gCount = gameDiscounts.size;
  const total = verifiedQuests * 5 + gCount * 5;
  const el = document.getElementById('totalSavingsBadge');
  if (el) {
    el.textContent = `Total Savings: ${total}% OFF (${gCount * 5}% Games · ${verifiedQuests * 5}% Verified Quests)`;
  }
}

function openAccountModal(mode = 'login') {
  authTabMode = mode;
  const modal = document.getElementById('accountModal');
  const nameGroup = document.getElementById('authNameGroup');
  const title = document.getElementById('accountModalTitle');
  const submitBtn = document.getElementById('authSubmitBtn');
  if (nameGroup) nameGroup.style.display = mode === 'register' ? 'block' : 'none';
  if (title) title.textContent = mode === 'register' ? 'Register Student Account' : 'Sign In to Student Account';
  if (submitBtn) submitBtn.textContent = mode === 'register' ? 'Register & Stay Signed In' : 'Sign In';
  if (modal) modal.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

function applyUserSession(user) {
  currentUser = user;
  const btn = document.getElementById('accountBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  if (btn) {
    btn.textContent = user ? `${user.name} (${user.completedQuests.length}/5 Quests)` : 'Sign In / Register';
  }
  if (logoutBtn) {
    logoutBtn.style.display = user ? 'inline-flex' : 'none';
  }
  activeQuestId = Math.min(5, (user?.completedQuests?.length || 0) + 1);
  renderQuestsList();
  refreshTotalSavings();
}

function logoutUser() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  applyUserSession(null);
  showToast('Logged out successfully.');
}

async function restoreUserSession() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) {
    applyUserSession(null);
    return;
  }
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      if (Array.isArray(data.quests) && data.quests.length === 5) quests = data.quests;
      applyUserSession(data.user);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      applyUserSession(null);
    }
  } catch {
    applyUserSession(null);
  }
}

async function saveAccount(event) {
  event.preventDefault();
  const rawName = document.getElementById('accName')?.value.trim() || '';
  const email = document.getElementById('accEmail')?.value.trim() || '';
  const password = document.getElementById('accPassword')?.value || 'roboventors123';
  const endpoint = authTabMode === 'register' ? '/api/auth/register' : '/api/auth/login';
  const body = authTabMode === 'register'
    ? { name: rawName, email, password }
    : { email, password, ...(rawName && !rawName.includes('@') ? { name: rawName } : {}) };

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast(data.error || 'Sign in failed.');
      return;
    }
    localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    applyUserSession(data.user);
    closeModal('accountModal');
    showToast(`Signed in as ${data.user.name}`);
  } catch {
    showToast('Server offline—start server for account saving.');
  }
}

/* 5-Quest Progression */
function renderQuestsList() {
  const container = document.getElementById('questListContainer');
  if (!container) return;
  const done = new Set(currentUser?.completedQuests || []);
  const unlockedMax = done.size + 1;

  container.innerHTML = quests.map((q) => {
    const isDone = done.has(q.id);
    const isLocked = q.id > unlockedMax;
    const isSelected = q.id === activeQuestId;
    return `
      <div class="quest-row ${isDone ? 'quest-done' : ''} ${isLocked ? 'quest-locked' : ''} ${isSelected ? 'quest-active' : ''}"
           onclick="${isLocked ? '' : `selectQuestStep(${q.id})`}">
        <div>
          <strong>Quest ${q.id}: ${q.title}</strong>
          <p>${q.prompt}</p>
        </div>
        <span class="pill ${isDone ? 'pill-gold' : isLocked ? 'pill-navy' : 'pill-orange'}">
          ${isDone ? '✓ 5% Off' : isLocked ? 'Locked' : 'Active'}
        </span>
      </div>
    `;
  }).join('');

  const cur = quests.find((q) => q.id === activeQuestId) || quests[0];
  const titleEl = document.getElementById('activeQuestHeading');
  const promptEl = document.getElementById('activeQuestDesc');
  if (titleEl) titleEl.textContent = `Quest ${cur.id}: ${cur.title} (+5% Off)`;
  if (promptEl) promptEl.textContent = cur.prompt;
}

function selectQuestStep(id) {
  const maxUnlocked = (currentUser?.completedQuests?.length || 0) + 1;
  if (id > maxUnlocked) return;
  activeQuestId = id;
  renderQuestsList();
}

async function handleQuestVideoSubmit(event) {
  event.preventDefault();
  const statusEl = document.getElementById('questStatusMsg');
  const input = document.getElementById('questVideoFile');
  const file = input?.files?.[0];
  const token = localStorage.getItem(AUTH_TOKEN_KEY);

  if (!token || !currentUser) {
    openAccountModal('login');
    if (statusEl) statusEl.textContent = 'Sign in first to submit your quest recording.';
    return;
  }
  if (!file) {
    if (statusEl) statusEl.textContent = 'Please select a project recording first.';
    return;
  }

  const fd = new FormData();
  fd.append('questId', String(activeQuestId));
  fd.append('video', file);

  if (statusEl) statusEl.textContent = 'Uploading project recording...';
  try {
    const res = await fetch(`${API_BASE}/api/quests/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (statusEl) statusEl.textContent = data.error || 'Upload rejected.';
      return;
    }
    input.value = '';
    refreshTotalSavings();
    if (statusEl) statusEl.textContent = data.message;
  } catch {
    if (statusEl) statusEl.textContent = 'Server offline—start server to upload videos.';
  }
}

/* 3 Robot Games */
const canvas = document.getElementById('roboCanvas');
const ctx = canvas?.getContext('2d');
const keysPressed = {};
let gameRunning = false;
let gameMode = 0;
let score = 0;
let level = 1;
let highScore = Number(localStorage.getItem('robo_high_score') || 0);
let turbo = 100;
let tick = 0;
let lasers = [];
let enemies = [];
let gears = [];

const bot = { x: 110, y: 210, w: 54, h: 36, speed: 4.5 };

function setKey(code, down) {
  keysPressed[code] = down;
}

window.addEventListener('keydown', (e) => {
  keysPressed[e.code] = true;
  if (e.code === 'ArrowRight' && !gameRunning) {
    gameMode = (gameMode + 1) % 3;
    updateGameOverlayText();
  } else if (e.code === 'ArrowLeft' && !gameRunning) {
    gameMode = (gameMode + 2) % 3;
    updateGameOverlayText();
  } else if (e.code === 'Space' && gameRunning && gameMode === 0 && turbo >= 15) {
    e.preventDefault();
    turbo = Math.max(0, turbo - 15);
    lasers.push({ x: bot.x + 30, y: bot.y, vx: 9 });
  }
});

window.addEventListener('keyup', (e) => {
  keysPressed[e.code] = false;
});

function updateGameOverlayText() {
  const names = ['Bot Arena (Enemy Drones)', 'Sensor Maze (Seeker Bots)', 'Gear & Spark Rush'];
  const title = document.getElementById('overlayTitle');
  const sub = document.getElementById('overlaySubtitle');
  if (title) title.textContent = `🤖 ${names[gameMode]} — 5% Off Reward`;
  if (sub) sub.innerHTML = 'Use <strong>◀ / ▶</strong> before starting to switch games • <strong>WASD / Arrows</strong> to drive • <strong>SPACE</strong> to fire/boost • Reach <strong>150 pts</strong> for <strong>5% OFF</strong>';
}

function drawRobotBot(x, y, w, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#03254C';
  ctx.fillRect(-w / 2, -h / 2, w, 8);
  ctx.fillRect(-w / 2, h / 2 - 8, w, 8);
  ctx.fillStyle = '#FFB84D';
  ctx.strokeStyle = '#03254C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w - 8, h - 12, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#03254C';
  ctx.fillRect(w / 2 - 14, -6, 9, 12);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(w / 2 - 12, -3, 5, 6);
  ctx.strokeStyle = '#F58220';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-6, -h / 2 + 6);
  ctx.lineTo(-12, -h / 2 - 9);
  ctx.stroke();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(-12, -h / 2 - 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemyBot(x, y, r = 17, isSeeker = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = isSeeker ? '#F58220' : '#DC2626';
  ctx.strokeStyle = '#03254C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#03254C';
  ctx.fillRect(-9, -5, 18, 9);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-6, -2, 4, 4);
  ctx.fillRect(2, -2, 4, 4);
  ctx.restore();
}

function startGame() {
  score = 0;
  level = 1;
  turbo = 100;
  tick = 0;
  lasers = [];
  enemies = [];
  gears = [];
  bot.x = gameMode === 2 ? canvas.width / 2 : 100;
  bot.y = gameMode === 2 ? canvas.height - 46 : canvas.height / 2;
  if (gameMode === 1) {
    enemies = [
      { x: 340, y: 90, vx: 0, vy: 2.5, r: 16, seeker: true },
      { x: 560, y: 310, vx: 0, vy: -2.6, r: 16, seeker: true }
    ];
  }
  gameRunning = true;
  document.getElementById('gameOverlay')?.classList.add('hidden');
  updateHud();
}

function unlockGameCouponIfReady() {
  const modeKey = `game_${gameMode}`;
  if (score >= 150 && !gameDiscounts.has(modeKey)) {
    gameDiscounts.add(modeKey);
    localStorage.setItem(GAME_DISCOUNT_KEY, JSON.stringify([...gameDiscounts]));
    refreshTotalSavings();
  }
  const badge = document.getElementById('unlockedCouponCode');
  const status = document.getElementById('couponStatusText');
  const copyBtn = document.getElementById('copyCouponBtn');
  if (gameDiscounts.has(modeKey) && badge) {
    badge.textContent = `ROBO5-${gameMode + 1}`;
    badge.classList.remove('coupon-locked');
    badge.classList.add('coupon-unlocked');
    if (copyBtn) copyBtn.disabled = false;
    if (status) status.innerHTML = `<strong>5% OFF unlocked</strong> for this game! Total savings: <strong>${gameDiscounts.size * 5}%</strong> from games.`;
  }
}

function copyUnlockedCoupon() {
  const code = document.getElementById('unlockedCouponCode')?.textContent;
  if (code && code !== 'LOCKED' && navigator.clipboard) {
    navigator.clipboard.writeText(code).catch(() => { });
    showToast(`Copied coupon ${code} (5% OFF)`);
  }
}

function updateHud() {
  level = Math.floor(score / 150) + 1;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('robo_high_score', String(highScore));
  }
  const sEl = document.getElementById('gameScore');
  const lEl = document.getElementById('gameLevel');
  const hEl = document.getElementById('gameHighScore');
  const tEl = document.getElementById('turboBar');
  if (sEl) sEl.textContent = String(score);
  if (lEl) lEl.textContent = String(level);
  if (hEl) hEl.textContent = String(highScore);
  if (tEl) tEl.style.width = `${turbo}%`;
  unlockGameCouponIfReady();
}

function gameStep() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#DCE8F7';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  if (!gameRunning) {
    drawRobotBot(bot.x, bot.y, bot.w, bot.h);
    requestAnimationFrame(gameStep);
    return;
  }

  tick++;
  turbo = Math.min(100, turbo + 0.12);
  const spd = (keysPressed['Space'] && gameMode !== 0 && turbo > 2) ? ((turbo = Math.max(0, turbo - 1.2)), bot.speed * 1.6) : bot.speed;

  if (gameMode === 0) {
    if (keysPressed['ArrowUp'] || keysPressed['KeyW']) bot.y = Math.max(26, bot.y - spd);
    if (keysPressed['ArrowDown'] || keysPressed['KeyS']) bot.y = Math.min(canvas.height - 26, bot.y + spd);
    if (keysPressed['ArrowLeft'] || keysPressed['KeyA']) bot.x = Math.max(32, bot.x - spd);
    if (keysPressed['ArrowRight'] || keysPressed['KeyD']) bot.x = Math.min(canvas.width - 140, bot.x + spd);

    if (tick % 60 === 0) {
      enemies.push({ x: canvas.width - 20, y: 35 + Math.random() * (canvas.height - 70), vx: -2.8, r: 17, seeker: false });
    }
    lasers.forEach((l) => { l.x += l.vx; });
    lasers = lasers.filter((l) => l.x < canvas.width + 20);

    enemies.forEach((en) => {
      en.x += en.vx;
      drawEnemyBot(en.x, en.y, en.r, en.seeker);
      if (Math.hypot(en.x - bot.x, en.y - bot.y) < en.r + 20) {
        gameRunning = false;
        document.getElementById('gameOverlay')?.classList.remove('hidden');
      }
    });

    for (let i = enemies.length - 1; i >= 0; i--) {
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (Math.hypot(enemies[i].x - lasers[j].x, enemies[i].y - lasers[j].y) < enemies[i].r + 8) {
          enemies.splice(i, 1);
          lasers.splice(j, 1);
          score += 25;
          updateHud();
          break;
        }
      }
    }
    enemies = enemies.filter((e) => e.x > -30);

    ctx.fillStyle = '#F58220';
    lasers.forEach((l) => ctx.fillRect(l.x - 7, l.y - 3, 14, 6));
    drawRobotBot(bot.x, bot.y, bot.w, bot.h);
  } else if (gameMode === 1) {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
    ctx.fillRect(canvas.width - 75, 20, 55, canvas.height - 40);
    ctx.strokeStyle = '#16A34A';
    ctx.strokeRect(canvas.width - 75, 20, 55, canvas.height - 40);

    if (keysPressed['ArrowUp'] || keysPressed['KeyW']) bot.y = Math.max(26, bot.y - spd);
    if (keysPressed['ArrowDown'] || keysPressed['KeyS']) bot.y = Math.min(canvas.height - 26, bot.y + spd);
    if (keysPressed['ArrowLeft'] || keysPressed['KeyA']) bot.x = Math.max(32, bot.x - spd);
    if (keysPressed['ArrowRight'] || keysPressed['KeyD']) bot.x = Math.min(canvas.width - 32, bot.x + spd);

    enemies.forEach((en) => {
      en.y += en.vy;
      if (en.y < 30 || en.y > canvas.height - 30) en.vy *= -1;
      drawEnemyBot(en.x, en.y, en.r, true);
      if (Math.hypot(en.x - bot.x, en.y - bot.y) < en.r + 18) {
        gameRunning = false;
        document.getElementById('gameOverlay')?.classList.remove('hidden');
      }
    });

    if (bot.x >= canvas.width - 80) {
      score += 50;
      bot.x = 70;
      updateHud();
    }
    drawRobotBot(bot.x, bot.y, bot.w, bot.h);
  } else {
    if (keysPressed['ArrowLeft'] || keysPressed['KeyA']) bot.x = Math.max(36, bot.x - spd * 1.15);
    if (keysPressed['ArrowRight'] || keysPressed['KeyD']) bot.x = Math.min(canvas.width - 36, bot.x + spd * 1.15);

    if (tick % 34 === 0) {
      gears.push({ x: 40 + Math.random() * (canvas.width - 80), y: -15, vy: 3.3, hazard: Math.random() < 0.4 });
    }
    for (let i = gears.length - 1; i >= 0; i--) {
      const g = gears[i];
      g.y += g.vy;
      if (g.hazard) {
        drawEnemyBot(g.x, g.y, 13, false);
      } else {
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(g.x, g.y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Math.hypot(g.x - bot.x, g.y - bot.y) < 28) {
        if (g.hazard) {
          gameRunning = false;
          document.getElementById('gameOverlay')?.classList.remove('hidden');
        } else {
          score += 20;
          updateHud();
        }
        gears.splice(i, 1);
      } else if (g.y > canvas.height + 20) {
        gears.splice(i, 1);
      }
    }
    drawRobotBot(bot.x, bot.y, bot.w, bot.h);
  }

  requestAnimationFrame(gameStep);
}

/* Gallery helpers */
function openUploadModal() { document.getElementById('uploadModal')?.classList.add('open'); }
function prefillSchoolInquiry() {
  const subj = document.getElementById('mailSubject');
  if (subj) subj.value = 'School Partnership / Workshop Inquiry';
}

function addProjectPhoto(event) {
  event.preventDefault();
  const file = document.getElementById('projImageInput')?.files?.[0];
  const title = document.getElementById('projTitle')?.value.trim();
  const tag = document.getElementById('projTag')?.value.trim();
  const desc = document.getElementById('projDesc')?.value.trim();
  if (!file || !title || !tag || !desc) return;
  const reader = new FileReader();
  reader.onload = () => {
    const grid = document.getElementById('galleryGrid');
    if (grid) {
      const card = document.createElement('div');
      card.className = 'gallery-card interactive-card';
      card.innerHTML = `<img src="${reader.result}" alt="${title}" /><div class="gallery-info"><span class="pill pill-orange">${tag}</span><h4>${title}</h4><p>${desc}</p></div>`;
      grid.prepend(card);
    }
    closeModal('uploadModal');
    showToast('Added project photo!');
  };
  reader.readAsDataURL(file);
}

/* 3D Stacked Card Carousel with Depth Transition */
const SOCIAL_DECK_VIDEOS = [
  {
    id: 'pvNGwYkPP3s',
    title: 'Roboventors Featured Build',
    tag: 'Featured Build',
    desc: 'See how Roboventors students wire sensors, test prototypes, and turn screen time into real hands-on build time.',
    embedUrl: 'https://www.youtube.com/embed/pvNGwYkPP3s?si=CPSKrYQculPLU-zj&autoplay=1'
  },
  {
    id: 'IK_ope2Crjs',
    title: 'RC Plane Demo Class',
    tag: 'Aeromodelling',
    desc: 'Students assemble lightweight airframes, check balance and control surfaces, and test RC flight sessions.',
    embedUrl: 'https://www.youtube.com/embed/IK_ope2Crjs?si=ZXKPJuNy_Jp3apXq&autoplay=1'
  },
  {
    id: 'Z0hUkyYq3fQ',
    title: 'RV Workshop Highlights',
    tag: 'Creation Lab',
    desc: 'Highlights from workshop sessions using 3D printing, laser cutting, electronics, and team troubleshooting.',
    embedUrl: 'https://www.youtube.com/embed/Z0hUkyYq3fQ?si=VkWtS88s6Ka6KPxa&autoplay=1'
  },
  {
    id: 'pTkRgdft1qU',
    title: 'Roboventors Classes',
    tag: 'Inside Lab',
    desc: 'A look inside offline and online batches where students build, debug, and test real robotics projects.',
    embedUrl: 'https://www.youtube.com/embed/pTkRgdft1qU?si=7AnmyGu25AnN5c9J&autoplay=1'
  }
];

let activeSocialIndex = 0;
let isSocialTransitioning = false;

function playSocialCard(btn, embedUrl) {
  const pane = btn?.closest('.social-media-pane');
  if (!pane) return;
  pane.classList.add('is-playing');
  pane.innerHTML = `<iframe src="${embedUrl}" title="Roboventors Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
}

function buildActiveCardHtml(vid, idAttr = 'socialActiveCard') {
  return `
    <div class="social-active-card" id="${idAttr}">
      <div class="social-media-pane">
        <img src="https://img.youtube.com/vi/${vid.id}/hqdefault.jpg" alt="${vid.title}" />
        <button type="button" class="social-play-btn" onclick="playSocialCard(this, '${vid.embedUrl}')" aria-label="Play video">▶</button>
      </div>
      <div class="social-info-pane">
        <span class="pill pill-orange">${vid.tag}</span>
        <h4>${vid.title}</h4>
        <p>${vid.desc}</p>
      </div>
    </div>
  `;
}

function renderSocialSwipeDeck() {
  const deck = document.getElementById('socialSwipeDeck');
  const counter = document.getElementById('socialStackCounter');
  if (!deck) return;

  const total = SOCIAL_DECK_VIDEOS.length;
  const prevIdx = (activeSocialIndex - 1 + total) % total;
  const nextIdx = (activeSocialIndex + 1) % total;
  const cur = SOCIAL_DECK_VIDEOS[activeSocialIndex];
  const prev = SOCIAL_DECK_VIDEOS[prevIdx];
  const next = SOCIAL_DECK_VIDEOS[nextIdx];

  deck.innerHTML = `
    <div class="social-peek-card peek-prev" onclick="swipeSocialDeck(-1)" title="Previous: ${prev.title}">
      <img src="https://img.youtube.com/vi/${prev.id}/hqdefault.jpg" alt="${prev.title}" />
    </div>
    <div class="social-track" id="socialCardTrack">
      ${buildActiveCardHtml(cur, 'socialActiveCard')}
    </div>
    <div class="social-peek-card peek-next" onclick="swipeSocialDeck(1)" title="Next: ${next.title}">
      <img src="https://img.youtube.com/vi/${next.id}/hqdefault.jpg" alt="${next.title}" />
    </div>
  `;

  if (counter) {
    counter.textContent = `${activeSocialIndex + 1} / ${total}`;
  }

  const activeCard = document.getElementById('socialActiveCard');
  if (activeCard) attachDeckSwipeHandlers(activeCard);
}

function swipeSocialDeck(direction = 1) {
  const total = SOCIAL_DECK_VIDEOS.length;
  const track = document.getElementById('socialCardTrack');
  const currentCard = document.getElementById('socialActiveCard');
  if (total <= 1 || isSocialTransitioning || !track || !currentCard) return;

  isSocialTransitioning = true;
  const dir = direction >= 0 ? 1 : -1;
  const nextIndex = (activeSocialIndex + dir + total) % total;
  const incomingVid = SOCIAL_DECK_VIDEOS[nextIndex];

  track.insertAdjacentHTML('beforeend', buildActiveCardHtml(incomingVid, 'socialIncomingCard'));
  const incomingCard = document.getElementById('socialIncomingCard');

  currentCard.style.zIndex = '15';
  if (incomingCard) {
    incomingCard.style.zIndex = '25';
    incomingCard.style.transition = 'none';
    incomingCard.style.opacity = '0.35';
    incomingCard.style.transform = `translate3d(${dir > 0 ? '68%' : '-68%'}, 0, -140px) scale(0.86)`;
    void incomingCard.offsetWidth;
  }

  requestAnimationFrame(() => {
    currentCard.style.opacity = '0.25';
    currentCard.style.transform = `translate3d(${dir > 0 ? '-68%' : '68%'}, 0, -140px) scale(0.86)`;

    if (incomingCard) {
      incomingCard.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease';
      incomingCard.style.opacity = '1';
      incomingCard.style.transform = 'translate3d(0, 0, 0) scale(1)';
    }
  });

  setTimeout(() => {
    activeSocialIndex = nextIndex;
    renderSocialSwipeDeck();
    isSocialTransitioning = false;
  }, 500);
}

function attachDeckSwipeHandlers(topCard) {
  let startX = 0;
  let startY = 0;
  let currentX = 0;
  let dragging = false;

  const onStart = (e) => {
    if (isSocialTransitioning || e.target.closest('button') || e.target.closest('iframe')) return;
    const pt = e.touches ? e.touches[0] : e;
    startX = pt.clientX;
    startY = pt.clientY;
    currentX = 0;
    dragging = true;
    topCard.classList.add('dragging');
  };

  const onMove = (e) => {
    if (!dragging) return;
    const pt = e.touches ? e.touches[0] : e;
    const dx = pt.clientX - startX;
    const dy = pt.clientY - startY;
    if (Math.abs(dx) > Math.abs(dy) && e.cancelable) {
      e.preventDefault();
    }
    currentX = dx;
    const progress = Math.min(1, Math.abs(dx) / 280);
    const zDepth = -progress * 110;
    const scaleVal = 1 - progress * 0.1;
    topCard.style.transform = `translate3d(${dx}px, 0, ${zDepth}px) scale(${scaleVal})`;
  };

  const onEnd = () => {
    if (!dragging) return;
    dragging = false;
    topCard.classList.remove('dragging');
    topCard.style.transform = '';
    if (Math.abs(currentX) > 75) {
      const nextDir = currentX < 0 ? 1 : -1;
      swipeSocialDeck(nextDir);
    }
  };

  topCard.addEventListener('mousedown', onStart);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onEnd);
  topCard.addEventListener('touchstart', onStart, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onEnd);
}

function initSocialSwipeDeck() {
  renderSocialSwipeDeck();
}
/* Init */
updateLiveClock();
setInterval(updateLiveClock, 1000);
updateGameOverlayText();
updateHud();
renderQuestsList();
renderComponentsStore();
refreshTotalSavings();
restoreUserSession();
loadPublicSiteContent();
initSocialSwipeDeck();
gameStep();
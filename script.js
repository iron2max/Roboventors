const API_BASE = window.location.port === '3000' ? '' : 'http://localhost:3000';
const AUTH_TOKEN_KEY = 'roboventors_token';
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
  { id: 5, title: 'Light-Seeking Bot', prompt: 'Guide your robot toward a bright light source.' },
  { id: 6, title: 'Clap / Sound Trigger', prompt: 'Show your robot starting or changing behavior on a sound cue.' },
  { id: 7, title: 'Servo Gripper Pick & Place', prompt: 'Record a servo gripper/arm picking up and moving an object.' },
  { id: 8, title: 'Wireless Remote Control', prompt: 'Demonstrate remote steering and speed control.' },
  { id: 9, title: 'Proximity Alert Guard', prompt: 'Show an alert trigger when someone approaches the sensor.' },
  { id: 10, title: 'Autonomous Maze Solver', prompt: 'Record a full autonomous maze run.' }
];

const LAB_LIFE_SLIDES = [
  {
    pill: '1 / 3 • Project Problems',
    pillClass: 'pill pill-orange',
    title: 'Real Bugs & Fixes',
    body: 'During projects, things rarely work on the first try: loose jumper wires, low batteries, sensors reading the wrong distance, or code typos stall a build—and kids love hunting down the bug and watching the fix click!',
    nextHint: 'Click to switch to "Work Together" →'
  },
  {
    pill: '2 / 3 • Teamwork',
    pillClass: 'pill pill-navy',
    title: 'Work Together',
    body: 'One student wires the board while another checks the code or tests the frame. Teammates share spare parts, back each other up when things get tricky, and celebrate together when a tough build finally moves.',
    nextHint: 'Click to switch to "Screen Time to Build Time" →'
  },
  {
    pill: '3 / 3 • Lab Fun',
    pillClass: 'pill pill-gold',
    title: 'Screen Time to Build Time',
    body: 'Students trade passive screen scrolling for hands-on building—connecting real sensors, testing physical movement, and creating working robots they can proudly show off.',
    nextHint: 'Click to switch back to "Real Bugs & Fixes" →'
  }
];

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
  showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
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
    const day = now.getDay();
    statusEl.textContent = (day === 0 || day === 6)
      ? 'Weekend Batch Active • Sat/Sun 11 AM–1 PM & 3 PM–5 PM'
      : 'Weekday Batches (Mon/Wed/Fri) & Weekend Sat/Sun Open';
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

/* Key Projects Carousel (Arrow Buttons + Left/Right Arrow Keys) */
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
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (typeof gameRunning !== 'undefined' && gameRunning) return;

  const projSection = document.getElementById('key-projects');
  if (!projSection) return;
  const rect = projSection.getBoundingClientRect();
  const inView = rect.top < window.innerHeight && rect.bottom > 0;
  if (!inView) return;

  if (e.key === 'ArrowRight') {
    moveProjectCarousel(1);
  } else if (e.key === 'ArrowLeft') {
    moveProjectCarousel(-1);
  }
});

/* Single Click-to-Switch Card (Real Bugs & Fixes -> Work Together -> Screen Time to Build Time) */
function advanceLabLifeCard() {
  labLifeIdx = (labLifeIdx + 1) % LAB_LIFE_SLIDES.length;
  const item = LAB_LIFE_SLIDES[labLifeIdx];

  const pillEl = document.getElementById('labLifePill');
  const titleEl = document.getElementById('labLifeTitle');
  const bodyEl = document.getElementById('labLifeBody');
  const hintEl = document.querySelector('#labLifeSingleCard .click-next-hint');
  const indicatorEl = document.getElementById('labLifeStepIndicator');

  if (pillEl) {
    pillEl.className = item.pillClass;
    pillEl.textContent = item.pill;
  }
  if (titleEl) titleEl.textContent = item.title;
  if (bodyEl) bodyEl.textContent = item.body;
  if (hintEl) hintEl.textContent = item.nextHint;
  if (indicatorEl) indicatorEl.textContent = `${labLifeIdx + 1} of 3 • Click card to switch`;
}

/* Discounts (5% per game + 5% per completed quest) */
function refreshTotalSavings() {
  const verifiedQuests = currentUser?.completedQuests?.length || 0;
  const gCount = gameDiscounts.size;
  const total = verifiedQuests * 5 + gCount * 5;
  const el = document.getElementById('totalSavingsBadge');
  if (el) {
    el.textContent = `Total Savings: ${total}% OFF (${gCount * 5}% Games · ${verifiedQuests * 5}% Verified Quests)`;
  }
}

/* Persistent Account Sign In / Register */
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
  if (btn) {
    btn.textContent = user ? `${user.name} (${user.completedQuests.length}/10 Quests)` : 'Sign In / Register';
  }
  activeQuestId = Math.min(10, (user?.completedQuests?.length || 0) + 1);
  renderQuestsList();
  refreshTotalSavings();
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
      if (Array.isArray(data.quests) && data.quests.length === 10) quests = data.quests;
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
    showToast('Could not connect to server.');
  }
}

/* 10-Quest Progression */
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
    if (statusEl) statusEl.textContent = 'Upload failed.';
  }
}

/* 3 Robot Games with Real Robot & Enemy Sprites + 5% Off Each */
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

/* Gallery & Store helpers */
function openUploadModal() { document.getElementById('uploadModal')?.classList.add('open'); }
function openProductModal() { document.getElementById('productModal')?.classList.add('open'); }
function bookClass(label) { showToast(`Selected: ${label}`); }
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

function addStoreProduct(event) {
  event.preventDefault();
  const name = document.getElementById('prodName')?.value.trim();
  const badge = document.getElementById('prodBadge')?.value.trim();
  const price = document.getElementById('prodPrice')?.value.trim();
  const link = document.getElementById('prodLink')?.value.trim();
  const desc = document.getElementById('prodDesc')?.value.trim();
  if (!name || !badge || !price || !link || !desc) return;
  const grid = document.getElementById('storeGrid');
  if (grid) {
    const card = document.createElement('div');
    card.className = 'card interactive-card store-card';
    card.innerHTML = `<div><div class="product-badge">${badge}</div><h3>${name}</h3><p>${desc}</p></div><div class="product-footer"><span class="price">${price}</span><a href="${link}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Buy Now ↗</a></div>`;
    grid.appendChild(card);
  }
  closeModal('productModal');
  showToast('Added product!');
}

/* Init */
updateLiveClock();
setInterval(updateLiveClock, 1000);
updateGameOverlayText();
updateHud();
renderQuestsList();
refreshTotalSavings();
restoreUserSession();
gameStep();
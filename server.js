require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = (process.env.HOST || '0.0.0.0').trim();

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const BASE_WRITABLE_DIR = process.env.VERCEL ? path.join('/tmp', 'roboventors') : __dirname;
const DATA_DIR = path.join(BASE_WRITABLE_DIR, 'data');
const UPLOAD_DIR = path.join(BASE_WRITABLE_DIR, 'uploads', 'quests');
const PUBLIC_UPLOAD_DIR = path.join(BASE_WRITABLE_DIR, 'uploads', 'public');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(path.join(BASE_WRITABLE_DIR, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const USERS_FILE = path.join(DATA_DIR, 'users.json');
const CONTENT_FILE = path.join(DATA_DIR, 'site-content.json');

if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
}
if (!fs.existsSync(CONTENT_FILE)) {
  fs.writeFileSync(
    CONTENT_FILE,
    JSON.stringify(
      {
        testimonials: [],
        gallery: [],
        components: []
      },
      null,
      2
    )
  );
}

function readUsers() {
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.users)) return parsed.users;
    return [];
  } catch {
    return [];
  }
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(Array.isArray(users) ? users : [], null, 2));
}

function readSiteContent() {
  try {
    return JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
  } catch {
    return { testimonials: [], gallery: [], components: [] };
  }
}

function writeSiteContent(content) {
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(content, null, 2));
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return key === hash;
}

function formatDisplayName(rawName, email) {
  const cleaned = (rawName || '').trim();
  if (cleaned && !cleaned.includes('@')) return cleaned;
  const localPart = (email || cleaned || 'Student').split('@')[0];
  const words = localPart
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'Student';
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

const QUEST_LIST = [
  { id: 1, title: 'Object Avoider Bot', prompt: 'Put your hand in front of the eye sensor and record the robot stopping automatically.' },
  { id: 2, title: 'Stop, Reverse & Turn', prompt: 'Show your robot detecting an obstacle, stopping, reversing, and turning into a clear path.' },
  { id: 3, title: 'Line Follower Track', prompt: 'Record your robot following a line around a turn without going off-track.' },
  { id: 4, title: 'Edge-Safe Table Rover', prompt: 'Show your robot stopping before falling off a table edge.' },
  { id: 5, title: 'Autonomous Maze Solver', prompt: 'Record a full autonomous run through a multi-turn maze.' }
];

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Please upload a real video recording (.mp4, .webm, .mov).'));
  }
});

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: PUBLIC_UPLOAD_DIR,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '.jpg');
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 }
});

/* AUTH ROUTES */
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!user.name || user.name.includes('@')) {
    user.name = formatDisplayName(name || user.name, user.email);
  }
  const users = readUsers();
  const normEmail = email.trim().toLowerCase();
  if (users.some((u) => u.email === normEmail)) {
    return res.status(409).json({ error: 'Account already exists. Please sign in.' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  const displayName = formatDisplayName(name, normEmail);
  const user = {
    id: crypto.randomUUID(),
    name: displayName,
    email: normEmail,
    passwordHash: hashPassword(password),
    token,
    completedQuests: [],
    pendingQuests: [],
    questVideos: {},
    usedVideoHashes: []
  };
  users.push(user);
  writeUsers(users);
  res.json({
    ok: true,
    token,
    user: { name: user.name, email: user.email, completedQuests: user.completedQuests }
  });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const users = readUsers();
  const normEmail = email.trim().toLowerCase();
  if (users.some((u) => u.email === normEmail)) {
    return res.status(409).json({ error: 'Account already exists. Please sign in.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const displayName = formatDisplayName(name, normEmail);
  const newUser = {
    id: crypto.randomUUID(),
    name: displayName,
    email: normEmail,
    passwordHash: hashPassword(password),
    token,
    completedQuests: [],
    pendingQuests: [],
    questVideos: {},
    usedVideoHashes: []
  };

  users.push(newUser);
  writeUsers(users);

  res.json({
    ok: true,
    token,
    user: { name: newUser.name, email: newUser.email, completedQuests: newUser.completedQuests }
  });
});

app.get('/api/auth/me', (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return res.status(401).json({ error: 'Not signed in.' });
  const users = readUsers();
  const user = users.find((u) => u.token === token);
  if (!user) return res.status(401).json({ error: 'Session not found.' });
  res.json({
    ok: true,
    quests: QUEST_LIST,
    user: { name: user.name, email: user.email, completedQuests: user.completedQuests }
  });
});

app.post('/api/quests/submit', upload.single('video'), (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const questId = Number(req.body?.questId);
  const users = readUsers();
  const user = users.find((u) => u.token === token);

  if (!user) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    return res.status(401).json({ error: 'Sign in first so your quest submission is saved.' });
  }
  if (!req.file) return res.status(400).json({ error: 'Please attach a project video recording.' });
  if (req.file.size < 300 * 1024) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Recording is too short/small. Upload a real robot test video.' });
  }

  const buf = fs.readFileSync(req.file.path);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');

  user.usedVideoHashes = Array.isArray(user.usedVideoHashes) ? user.usedVideoHashes : [];
  user.pendingQuests = Array.isArray(user.pendingQuests) ? user.pendingQuests : [];
  user.completedQuests = Array.isArray(user.completedQuests) ? user.completedQuests : [];
  user.questVideos = user.questVideos || {};

  if (user.usedVideoHashes.includes(hash)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'This video was already submitted. Record a new quest video.' });
  }
  if (user.completedQuests.includes(questId)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: `Quest ${questId} is already verified and completed.` });
  }

  if (!user.pendingQuests.includes(questId)) user.pendingQuests.push(questId);
  user.questVideos[questId] = `/uploads/quests/${path.basename(req.file.path)}`;
  user.usedVideoHashes.push(hash);
  writeUsers(users);

  res.json({
    ok: true,
    message: `Quest ${questId} recording uploaded for verification. Discount unlocks once verified in Admin.`,
    completedQuests: user.completedQuests,
    pendingQuests: user.pendingQuests
  });
});

/* TESTIMONIALS & SITE CONTENT */
app.get('/api/site-content', (req, res) => {
  const content = readSiteContent();
  res.json({
    ok: true,
    testimonials: (content.testimonials || []).filter((t) => t.approved),
    gallery: content.gallery || [],
    components: content.components || []
  });
});

app.post('/api/testimonials', imageUpload.single('photo'), (req, res) => {
  const { author, role, text } = req.body || {};
  if (!author || !text) {
    return res.status(400).json({ error: 'Name and testimonial text are required.' });
  }
  const content = readSiteContent();
  content.testimonials = content.testimonials || [];
  content.testimonials.push({
    id: crypto.randomUUID(),
    author: author.trim(),
    role: (role || 'Parent').trim(),
    text: text.trim(),
    photoUrl: req.file ? `/uploads/public/${req.file.filename}` : '',
    approved: false,
    createdAt: new Date().toISOString()
  });
  writeSiteContent(content);
  res.json({ ok: true });
});

/* ADMIN CONSOLE ROUTES */
const ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || 'roboventors-admin').trim();
const activeAdminTokens = new Set();

function requireAdmin(req, res, next) {
  const token = (req.headers['x-admin-token'] || '').trim();
  if (!token || !activeAdminTokens.has(token)) {
    return res.status(401).json({ error: 'Unauthorized admin session.' });
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Incorrect admin password.' });
  }
  const adminToken = crypto.randomBytes(24).toString('hex');
  activeAdminTokens.add(adminToken);
  res.json({ ok: true, adminToken });
});

app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const users = readUsers();
  const pendingQuests = [];
  users.forEach((u) => {
    (u.pendingQuests || []).forEach((qId) => {
      pendingQuests.push({
        userId: u.id,
        userName: u.name,
        userEmail: u.email,
        questId: qId,
        videoUrl: u.questVideos?.[qId] || ''
      });
    });
  });
  const content = readSiteContent();
  const pendingTestimonials = (content.testimonials || []).filter((t) => !t.approved);
  res.json({ ok: true, pendingQuests, pendingTestimonials });
});

app.post('/api/admin/quests/verify', requireAdmin, (req, res) => {
  const { userId, questId } = req.body || {};
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const qNum = Number(questId);
  user.pendingQuests = (user.pendingQuests || []).filter((id) => id !== qNum);
  user.completedQuests = user.completedQuests || [];
  if (!user.completedQuests.includes(qNum)) user.completedQuests.push(qNum);
  writeUsers(users);
  res.json({ ok: true });
});

app.post('/api/admin/testimonials/verify', requireAdmin, (req, res) => {
  const { id, approve } = req.body || {};
  const content = readSiteContent();
  if (approve) {
    const item = (content.testimonials || []).find((t) => t.id === id);
    if (item) item.approved = true;
  } else {
    content.testimonials = (content.testimonials || []).filter((t) => t.id !== id);
  }
  writeSiteContent(content);
  res.json({ ok: true });
});

app.post('/api/admin/gallery', requireAdmin, imageUpload.single('image'), (req, res) => {
  const { title, tag, desc } = req.body || {};
  if (!title || !req.file) return res.status(400).json({ error: 'Title and image required.' });
  const content = readSiteContent();
  content.gallery = content.gallery || [];
  content.gallery.push({
    id: crypto.randomUUID(),
    title: title.trim(),
    tag: (tag || 'Project').trim(),
    desc: (desc || '').trim(),
    imageUrl: `/uploads/public/${req.file.filename}`
  });
  writeSiteContent(content);
  res.json({ ok: true });
});

app.post('/api/admin/components', requireAdmin, (req, res) => {
  const { name, price, desc } = req.body || {};
  if (!name || !price) return res.status(400).json({ error: 'Name and price required.' });
  const content = readSiteContent();
  content.components = content.components || [];
  content.components.push({
    id: `custom_${Date.now()}`,
    name: name.trim(),
    price: Number(price),
    desc: (desc || '').trim()
  });
  writeSiteContent(content);
  res.json({ ok: true });
});

/* EMAIL & COMPONENT ORDERS */
const gmailUser = (process.env.GMAIL_USER || '').trim();
const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
const teacherEmail = (process.env.TEACHER_EMAIL || 'info@roboventors.in').trim();
const groqModel = (process.env.GROQ_MODEL || 'openai/gpt-oss-20b').trim();

function getMailTransporter() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: gmailUser, pass: gmailAppPassword }
  });
}

app.post('/api/store/order', async (req, res) => {
  const { customerName, customerPhone, customerEmail, notes, items, total } = req.body || {};
  if (!customerName || !customerPhone || !customerEmail || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer details and at least 1 component are required.' });
  }
  if (!gmailUser || !gmailAppPassword) {
    return res.status(500).json({ error: 'Missing GMAIL_USER or GMAIL_APP_PASSWORD in .env.' });
  }

  const itemLines = items.map((i) => `- ${i.name} × ${i.qty} @ ₹${i.price} = ₹${i.subtotal}`).join('\n');
  const orderText = [
    'New Electronic Components Order from Roboventors Store',
    '-----------------------------------------------------',
    `Customer Name: ${customerName}`,
    `Contact Number: ${customerPhone}`,
    `Customer Email: ${customerEmail}`,
    `Notes: ${notes || 'None'}`,
    '',
    'Ordered Components:',
    itemLines,
    '',
    `Grand Total: ₹${total}`
  ].join('\n');

  try {
    const mailTransporter = getMailTransporter();
    await mailTransporter.sendMail({
      from: `"Roboventors Store" <${gmailUser}>`,
      to: teacherEmail,
      cc: teacherEmail !== 'roboventors@roboventors.in' ? 'roboventors@roboventors.in' : undefined,
      replyTo: customerEmail,
      subject: `[Roboventors Store Order] ${customerName} — ₹${total}`,
      text: orderText
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to email order.' });
  }
});

app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  if (!gmailUser || !gmailAppPassword) {
    return res.status(500).json({ error: 'Missing GMAIL_USER or GMAIL_APP_PASSWORD in .env.' });
  }
  try {
    const mailTransporter = getMailTransporter();
    await mailTransporter.sendMail({
      from: `"Roboventors Site" <${gmailUser}>`,
      to: teacherEmail,
      replyTo: email,
      subject: `[Roboventors] ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`
    });
    res.json({ ok: true, message: 'Mail sent to Roboventor.' });
  } catch (err) {
    console.error('Mail error:', err.message || err);
    res.status(500).json({ error: err.message || 'Failed to send mail from server.' });
  }
});

app.post('/api/chat', async (req, res) => {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GROQ_API_KEY in .env.' });
  }

  const { message, messages } = req.body || {};
  const rawMessages =
    Array.isArray(messages) && messages.length > 0
      ? messages
      : typeof message === 'string' && message.trim()
        ? [{ role: 'user', content: message.trim() }]
        : null;

  if (!rawMessages) return res.status(400).json({ error: 'Message is required.' });

  const cleanedMessages = rawMessages
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .slice(-8)
    .map((m) => ({
      role: ['system', 'user', 'assistant'].includes(m.role) ? m.role : 'user',
      content: m.content.trim()
    }));

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          {
            role: 'system',
            content:
              'Give short, direct, and clear answers about Roboventors (offline/online classes, free trial class, 5 quests, 3 robot games, Avishkar 3x gold wins, and robotics kits). Use 2-4 brief sentences.'
          },
          ...cleanedMessages
        ],
        max_completion_tokens: 220,
        temperature: 0.4
      }),
      signal: AbortSignal.timeout(15000)
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message || 'Groq API request failed.' });
    }

    const reply = data?.choices?.[0]?.message?.content?.trim() || '';
    res.json({ ok: true, reply });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to connect to chat service.' });
  }
});

app.use((err, req, res, next) => {
  if (!err) return next();
  res.status(400).json({ error: err.message || 'Request failed.' });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Roboventors server running on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
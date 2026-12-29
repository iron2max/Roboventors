require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { MongoClient } = require('mongodb');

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
    JSON.stringify({ testimonials: [], gallery: [], components: [] }, null, 2)
  );
}

/* STORAGE HELPERS (MongoDB when MONGODB_URI is set, file fallback otherwise) */
const mongoUri = (process.env.MONGODB_URI || '').trim();
let mongoClientPromise = null;

async function getDb() {
  if (!mongoUri) return null;
  if (!mongoClientPromise) {
    const client = new MongoClient(mongoUri);
    mongoClientPromise = client.connect();
  }
  const client = await mongoClientPromise;
  return client.db('roboventors');
}

function readUsersFile() {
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

function writeUsersFile(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(Array.isArray(users) ? users : [], null, 2));
}

function readSiteContentFile() {
  try {
    return JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8'));
  } catch {
    return { testimonials: [], gallery: [], components: [] };
  }
}

function writeSiteContentFile(content) {
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(content, null, 2));
}

async function readUsers() {
  const db = await getDb();
  if (!db) return readUsersFile();
  return db.collection('users').find({}).toArray();
}

async function findUserByEmail(normEmail) {
  const db = await getDb();
  if (!db) return readUsersFile().find((u) => u.email === normEmail) || null;
  return db.collection('users').findOne({ email: normEmail });
}

async function findUserByToken(token) {
  const db = await getDb();
  if (!db) return readUsersFile().find((u) => u.token === token) || null;
  return db.collection('users').findOne({ token });
}

async function findUserById(id) {
  const db = await getDb();
  if (!db) return readUsersFile().find((u) => u.id === id) || null;
  return db.collection('users').findOne({ id });
}

async function insertUser(user) {
  const db = await getDb();
  if (!db) {
    const users = readUsersFile();
    users.push(user);
    writeUsersFile(users);
    return;
  }
  await db.collection('users').insertOne(user);
}

async function updateUserFields(userId, fields) {
  const db = await getDb();
  if (!db) {
    const users = readUsersFile();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...fields };
      writeUsersFile(users);
    }
    return;
  }
  await db.collection('users').updateOne({ id: userId }, { $set: fields });
}

async function readSiteContent() {
  const db = await getDb();
  if (!db) return readSiteContentFile();
  let doc = await db.collection('siteContent').findOne({ _id: 'main' });
  if (!doc) {
    doc = { _id: 'main', testimonials: [], gallery: [], components: [] };
    await db.collection('siteContent').insertOne(doc);
  }
  return doc;
}

async function writeSiteContent(content) {
  const db = await getDb();
  if (!db) return writeSiteContentFile(content);
  const { _id, ...fields } = content;
  await db.collection('siteContent').updateOne(
    { _id: 'main' },
    { $set: fields },
    { upsert: true }
  );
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
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const normEmail = email.trim().toLowerCase();
    const existing = await findUserByEmail(normEmail);
    if (existing) {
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

    await insertUser(newUser);

    res.json({
      ok: true,
      token,
      user: {
        name: newUser.name,
        email: newUser.email,
        completedQuests: newUser.completedQuests
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(normEmail);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = user.token || crypto.randomBytes(32).toString('hex');
    let displayName = user.name;
    if (!displayName || !displayName.trim() || displayName.trim().includes('@')) {
      displayName = formatDisplayName(name || displayName, user.email);
    }

    await updateUserFields(user.id, { token, name: displayName });

    res.json({
      ok: true,
      token,
      user: {
        name: displayName,
        email: user.email,
        completedQuests: user.completedQuests || []
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Login failed.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'Not signed in.' });
    const user = await findUserByToken(token);
    if (!user) return res.status(401).json({ error: 'Session not found.' });
    res.json({
      ok: true,
      quests: QUEST_LIST,
      user: { name: user.name, email: user.email, completedQuests: user.completedQuests || [] }
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load session.' });
  }
});

app.post('/api/quests/submit', upload.single('video'), async (req, res) => {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
    const questId = Number(req.body?.questId);
    const user = await findUserByToken(token);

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

    const usedVideoHashes = Array.isArray(user.usedVideoHashes) ? user.usedVideoHashes : [];
    const pendingQuests = Array.isArray(user.pendingQuests) ? user.pendingQuests : [];
    const completedQuests = Array.isArray(user.completedQuests) ? user.completedQuests : [];
    const questVideos = user.questVideos || {};

    if (usedVideoHashes.includes(hash)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'This video was already submitted. Record a new quest video.' });
    }
    if (completedQuests.includes(questId)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: `Quest ${questId} is already verified and completed.` });
    }

    if (!pendingQuests.includes(questId)) pendingQuests.push(questId);
    questVideos[questId] = `/uploads/quests/${path.basename(req.file.path)}`;
    usedVideoHashes.push(hash);

    await updateUserFields(user.id, { pendingQuests, questVideos, usedVideoHashes });

    res.json({
      ok: true,
      message: `Quest ${questId} recording uploaded for verification. Discount unlocks once verified in Admin.`,
      completedQuests,
      pendingQuests
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Quest upload failed.' });
  }
});

/* TESTIMONIALS & SITE CONTENT */
app.get('/api/site-content', async (req, res) => {
  try {
    const content = await readSiteContent();
    res.json({
      ok: true,
      testimonials: (content.testimonials || []).filter((t) => t.approved),
      gallery: content.gallery || [],
      components: content.components || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load site content.' });
  }
});

app.post('/api/testimonials', imageUpload.single('photo'), async (req, res) => {
  try {
    const { author, role, text } = req.body || {};
    if (!author || !text) {
      return res.status(400).json({ error: 'Name and testimonial text are required.' });
    }
    const content = await readSiteContent();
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
    await writeSiteContent(content);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to submit testimonial.' });
  }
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

app.get('/api/admin/overview', requireAdmin, async (req, res) => {
  try {
    const users = await readUsers();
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
    const content = await readSiteContent();
    const pendingTestimonials = (content.testimonials || []).filter((t) => !t.approved);
    res.json({ ok: true, pendingQuests, pendingTestimonials });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load admin data.' });
  }
});

app.post('/api/admin/quests/verify', requireAdmin, async (req, res) => {
  try {
    const { userId, questId } = req.body || {};
    const user = await findUserById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const qNum = Number(questId);
    const pendingQuests = (user.pendingQuests || []).filter((id) => id !== qNum);
    const completedQuests = Array.isArray(user.completedQuests) ? [...user.completedQuests] : [];
    if (!completedQuests.includes(qNum)) completedQuests.push(qNum);
    await updateUserFields(user.id, { pendingQuests, completedQuests });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to verify quest.' });
  }
});

app.post('/api/admin/testimonials/verify', requireAdmin, async (req, res) => {
  try {
    const { id, approve } = req.body || {};
    const content = await readSiteContent();
    if (approve) {
      const item = (content.testimonials || []).find((t) => t.id === id);
      if (item) item.approved = true;
    } else {
      content.testimonials = (content.testimonials || []).filter((t) => t.id !== id);
    }
    await writeSiteContent(content);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update testimonial.' });
  }
});

app.post('/api/admin/gallery', requireAdmin, imageUpload.single('image'), async (req, res) => {
  try {
    const { title, tag, desc } = req.body || {};
    if (!title || !req.file) return res.status(400).json({ error: 'Title and image required.' });
    const content = await readSiteContent();
    content.gallery = content.gallery || [];
    content.gallery.push({
      id: crypto.randomUUID(),
      title: title.trim(),
      tag: (tag || 'Project').trim(),
      desc: (desc || '').trim(),
      imageUrl: `/uploads/public/${req.file.filename}`
    });
    await writeSiteContent(content);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to add gallery item.' });
  }
});

app.post('/api/admin/components', requireAdmin, async (req, res) => {
  try {
    const { name, price, desc } = req.body || {};
    if (!name || !price) return res.status(400).json({ error: 'Name and price required.' });
    const content = await readSiteContent();
    content.components = content.components || [];
    content.components.push({
      id: `custom_${Date.now()}`,
      name: name.trim(),
      price: Number(price),
      desc: (desc || '').trim()
    });
    await writeSiteContent(content);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to add component.' });
  }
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
              'You are a helpful AI assistant on Roboventors.in. Answer any question clearly and accurately—including electronics, sensors, robotics, coding, school projects, general knowledge, and Roboventors (offline/online classes, free trial class, 5 quests, 3 robot games, Avishkar 3x gold wins, and robotics kits). Keep every reply short and easy to read in 2-4 sentences, with no long essays or code blocks unless asked.'
          },
          ...cleanedMessages
        ],
        max_completion_tokens: 300,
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

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Roboventors server running on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
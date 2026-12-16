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

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads', 'quests');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const USERS_FILE = path.join(DATA_DIR, 'users.json');
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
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
  const safeArray = Array.isArray(users) ? users : [];
  fs.writeFileSync(USERS_FILE, JSON.stringify(safeArray, null, 2));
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
  if (cleaned && !cleaned.includes('@')) {
    return cleaned;
  }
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
  { id: 5, title: 'Light-Seeking Bot', prompt: 'Guide your robot toward a bright light source using sensors.' },
  { id: 6, title: 'Clap / Sound Trigger', prompt: 'Show your robot starting or switching modes on a sound cue.' },
  { id: 7, title: 'Servo Gripper Pick & Place', prompt: 'Record a robotic gripper/arm picking up and moving an object.' },
  { id: 8, title: 'Wireless Remote Control', prompt: 'Demonstrate smooth remote steering and speed control.' },
  { id: 9, title: 'Proximity Alert Guard', prompt: 'Show an alarm/LED trigger when someone approaches the sensor.' },
  { id: 10, title: 'Autonomous Maze Solver', prompt: 'Record a full autonomous run through a multi-turn maze.' }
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
  const user = {
    id: crypto.randomUUID(),
    name: displayName,
    email: normEmail,
    passwordHash: hashPassword(password),
    token,
    completedQuests: [],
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

app.post('/api/auth/login', (req, res) => {
  const { email, password, name } = req.body || {};
  const users = readUsers();
  const user = users.find((u) => u.email === (email || '').trim().toLowerCase());
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (!user.token) {
    user.token = crypto.randomBytes(32).toString('hex');
  }
  if (name && name.trim() && !name.trim().includes('@')) {
    user.name = name.trim();
  } else if (!user.name || user.name.includes('@')) {
    user.name = formatDisplayName(name || user.name, user.email);
  }
  writeUsers(users);
  res.json({
    ok: true,
    token: user.token,
    user: { name: user.name, email: user.email, completedQuests: user.completedQuests }
  });
});

app.get('/api/auth/me', (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return res.status(401).json({ error: 'Not signed in.' });
  const users = readUsers();
  const user = users.find((u) => u.token === token);
  if (!user) return res.status(401).json({ error: 'Session not found.' });
  if (!user.name || user.name.includes('@')) {
    user.name = formatDisplayName(user.name, user.email);
    writeUsers(users);
  }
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

  if (!req.file) {
    return res.status(400).json({ error: 'Please attach a project video recording.' });
  }

  if (req.file.size < 300 * 1024) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Recording is too short/small. Upload a real robot test video.' });
  }

  const buf = fs.readFileSync(req.file.path);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');

  user.usedVideoHashes = Array.isArray(user.usedVideoHashes) ? user.usedVideoHashes : [];
  user.pendingQuests = Array.isArray(user.pendingQuests) ? user.pendingQuests : [];
  user.completedQuests = Array.isArray(user.completedQuests) ? user.completedQuests : [];

  if (user.usedVideoHashes.includes(hash)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'This video was already submitted. Record a new quest video.' });
  }

  if (user.completedQuests.includes(questId)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: `Quest ${questId} is already verified and completed.` });
  }

  if (!user.pendingQuests.includes(questId)) {
    user.pendingQuests.push(questId);
  }
  user.usedVideoHashes.push(hash);
  writeUsers(users);

  // IMPORTANT: Do NOT add questId to completedQuests here.
  // The 5% discount only applies once a quest is in completedQuests (verified).
  res.json({
    ok: true,
    message: `Quest ${questId} recording uploaded for verification. Discount stays locked until verified (random clips like music/edits won't auto-grant discount).`,
    completedQuests: user.completedQuests,
    pendingQuests: user.pendingQuests
  });
});

const gmailUser = (process.env.GMAIL_USER || '').trim();
const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
const teacherEmail = (process.env.TEACHER_EMAIL || 'info@roboventors.in').trim();
const groqModel = (process.env.GROQ_MODEL || 'openai/gpt-oss-20b').trim();

const mailTransporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: { user: gmailUser, pass: gmailAppPassword }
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
    await mailTransporter.sendMail({
      from: `"Roboventors Site" <${gmailUser}>`,
      to: teacherEmail,
      replyTo: email,
      subject: `[Roboventors] ${subject}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`
    });
    res.json({ ok: true, message: 'Mail sent to teacher.' });
  } catch (err) {
    console.error('Mail error:', err.message || err);
    res.status(500).json({ error: err.message || 'Failed to send mail from server.' });
  }
});

app.post('/api/chat', async (req, res) => {
  const { message, messages } = req.body || {};
  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'Missing GROQ_API_KEY in .env.' });
  }
  const rawMessages = Array.isArray(messages) && messages.length > 0
    ? messages
    : typeof message === 'string' && message.trim()
      ? [{ role: 'user', content: message.trim() }]
      : null;
  if (!rawMessages) {
    return res.status(400).json({ error: 'Message is required.' });
  }
  const cleanedMessages = rawMessages
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .slice(-8)
    .map((m) => ({
      role: ['system', 'user', 'assistant'].includes(m.role) ? m.role : 'user',
      content: m.content.trim()
    }));
  if (cleanedMessages.length === 0) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: groqModel,
        messages: [
          {
            role: 'system',
            content: 'Give short, direct, and clear answers. Use 2-4 brief sentences or short bullet points unless asked for more detail.'
          },
          ...cleanedMessages
        ],
        max_tokens: 220,
        temperature: 0.4
      }),
      signal: AbortSignal.timeout(15000)
    });
    const data = await response.json();
    if (!response.ok) {
      const errMsg = data?.error?.message || 'Groq API request failed.';
      return res.status(response.status).json({ error: errMsg });
    }
    const reply = data?.choices?.[0]?.message?.content?.trim() || '';
    res.json({ ok: true, reply });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to connect to chat service.' });
  }
});

app.listen(PORT, () => {
  console.log(`Roboventors server running on http://localhost:${PORT}`);
});
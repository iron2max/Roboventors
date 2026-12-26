// chat.js
const chatHistory = [];
const MAX_CHAT_HISTORY = 8;

function getChatApiUrl() {
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    return '/api/chat';
  }
  return 'https://www.roboventors.in/api/chat';
}

function toggleChat(forceState) {
  const win = document.getElementById('chatWindow');
  if (!win) return;
  if (typeof forceState === 'boolean') {
    win.classList.toggle('open', forceState);
  } else {
    win.classList.toggle('open');
  }
}

function appendChatMessage(text, sender) {
  const container = document.getElementById('chatMessages');
  if (!container) return null;

  const bubble = document.createElement('div');
  bubble.className = `msg ${sender === 'user' ? 'user-msg' : 'bot-msg'}`;
  bubble.textContent = text;
  container.appendChild(bubble);
  container.scrollTop = container.scrollHeight;
  return bubble;
}

function trimChatHistory() {
  if (chatHistory.length > MAX_CHAT_HISTORY) {
    chatHistory.splice(0, chatHistory.length - MAX_CHAT_HISTORY);
  }
}

function getOfflineAssistantReply(userText, reason = '') {
  const q = userText.trim().toLowerCase();

  if (/^(hi|hello|hey|yo|sup)\b/.test(q)) {
    return 'Hey! Ask me about Roboventors classes, free trials, Tech Innovation Lab tools, Key Lab Projects, Quests, Robot Arcade, social channels, Avishkar, or components.';
  }
  if (q.includes('time') || q.includes('clock') || q.includes('batch')) {
    return `Current local time: ${new Date().toLocaleTimeString()}. Roboventors offers Weekday (Mon/Wed/Fri) and Weekend (Sat/Sun) batches in Offline Lab and Live Online modes.`;
  }
  if (q.includes('ir') || q.includes('sensor') || q.includes('ultrasonic')) {
    return 'IR and ultrasonic sensors help robots detect obstacles, follow lines, and avoid table edges—key parts of our builds and Quests 1–5.';
  }
  if (q.includes('trial') || q.includes('class') || q.includes('online') || q.includes('offline')) {
    return 'Roboventors offers Weekday (Mon/Wed/Fri) and Weekend (Sat/Sun) batches at our lab or live online. Click "Book Free Trial Class" to pick your mode and batch.';
  }
  if (q.includes('lab') || q.includes('3d') || q.includes('controller') || q.includes('arduino') || q.includes('esp32') || q.includes('rc') || q.includes('rover')) {
    return 'The Tech Innovation Lab covers 3D Printing, Microcontrollers (Arduino Nano, Uno, ESP32), Sensors & Servos, and RC & Rovers.';
  }
  if (q.includes('project') || q.includes('arm') || q.includes('humanoid') || q.includes('plane') || q.includes('maze') || q.includes('line')) {
    return 'Key Lab Projects include Robotic Hand & Arm, Rovers & Humanoids, RC Plane & Glider Builds, and Obstacle & Line Bots.';
  }
  if (q.includes('quest') || q.includes('game') || q.includes('discount') || q.includes('25%') || q.includes('avishkar') || q.includes('youtube') || q.includes('instagram')) {
    return 'Score 150+ points in Robot Arcade games (5% off each) and verify 5 video Quests (5% off each) for up to 25% total savings, plus explore our YouTube, Instagram, and 3× Avishkar Gold wins.';
  }
  if (q.includes('store') || q.includes('component') || q.includes('part') || q.includes('otto') || q.includes('servo')) {
    return 'Check the Store section for kits like Otto DIY Robot, DIY Table Fan Kit, and Smart Rover Kit, plus individual electronic components.';
  }

  const note = reason ? ` (${reason})` : '';
  return `Couldn't reach live AI right now${note}. Ask me about classes, free trials, lab tools, projects, Quests, robot games, Avishkar, or components!`;
}

async function sendChatMessage(event) {
  event?.preventDefault?.();

  const input = document.getElementById('chatInput');
  if (!input) return;

  const userText = input.value.trim();
  if (!userText) return;

  input.value = '';
  input.disabled = true;

  appendChatMessage(userText, 'user');
  chatHistory.push({ role: 'user', content: userText });
  trimChatHistory();

  const thinkingBubble = appendChatMessage('Thinking...', 'bot');
  const apiUrl = getChatApiUrl();

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: chatHistory })
    });

    const data = await res.json().catch(() => ({}));
    let replyText = '';

    if (res.ok && data.ok && data.reply) {
      replyText = data.reply;
    } else {
      replyText = getOfflineAssistantReply(
        userText,
        data.error || (!res.ok ? `status ${res.status}` : '')
      );
    }

    if (thinkingBubble) {
      thinkingBubble.textContent = replyText;
    }

    chatHistory.push({ role: 'assistant', content: replyText });
    trimChatHistory();
  } catch (err) {
    const fallbackReply = getOfflineAssistantReply(
      userText,
      err?.message || 'network unavailable'
    );
    if (thinkingBubble) {
      thinkingBubble.textContent = fallbackReply;
    }
    chatHistory.push({ role: 'assistant', content: fallbackReply });
    trimChatHistory();
  } finally {
    input.disabled = false;
    input.focus();
  }
}
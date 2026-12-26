// chat.js
const chatHistory = [];
const MAX_CHAT_HISTORY = 8;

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

function getOfflineAssistantReply(userText) {
  const q = userText.toLowerCase();
  if (q.includes('trial') || q.includes('class') || q.includes('batch')) {
    return 'Roboventors offers Weekday (Mon/Wed/Fri) and Weekend (Sat/Sun) batches in both Offline Lab and Live Online modes. Click "Book Free Trial Class" to submit your request.';
  }
  if (q.includes('creation lab') || q.includes('3d') || q.includes('laser') || q.includes('vinyl') || q.includes('weld')) {
    return 'Our Creation Lab features 1) 3D Printer, 2) Laser Cutter, 3) Vinyl Cutter / Sticker Printer, and 4) Welding for hands-on prototyping.';
  }
  if (q.includes('project') || q.includes('arm') || q.includes('humanoid') || q.includes('plane') || q.includes('cubesat') || q.includes('smart home')) {
    return 'Key Lab Projects include Robotic Arm, Humanoid, RC Plane, CubeSat, and Smart Home Automation.';
  }
  if (q.includes('quest') || q.includes('game') || q.includes('avishkar') || q.includes('social') || q.includes('rv-social')) {
    return 'In RV-Social, you can complete video Quests (5% off each), score 150+ points in Robot Games (5% off each), watch YouTube/Instagram updates, and see our 3× Avishkar Gold wins.';
  }
  if (q.includes('component') || q.includes('store') || q.includes('part')) {
    return 'Scroll to the Store section to browse featured electronic components, search for parts, adjust quantities, and place your order.';
  }
  return 'Roboventors helps students turn screen time into build time through classes, Creation Lab tools, Key Projects, and RV-Social. Start the Node server for live AI replies, or ask about classes, projects, or components here!';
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
  const apiUrl =
    window.location.port === '3000'
      ? '/api/chat'
      : 'http://localhost:3000/api/chat';

  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: chatHistory })
    });

    const data = await res.json().catch(() => ({}));
    const replyText = res.ok && data.ok
      ? data.reply || 'No response received.'
      : getOfflineAssistantReply(userText);

    if (thinkingBubble) {
      thinkingBubble.textContent = replyText;
    }

    if (replyText) {
      chatHistory.push({ role: 'assistant', content: replyText });
      trimChatHistory();
    }
  } catch (err) {
    const fallbackReply = getOfflineAssistantReply(userText);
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
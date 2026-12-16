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
      : `Error: ${data.error || `Request failed (HTTP ${res.status}).`}`;

    if (thinkingBubble) {
      thinkingBubble.textContent = replyText;
    }

    if (res.ok && data.ok && data.reply) {
      chatHistory.push({ role: 'assistant', content: data.reply });
      trimChatHistory();
    } else {
      chatHistory.pop();
    }
  } catch (err) {
    chatHistory.pop();
    if (thinkingBubble) {
      thinkingBubble.textContent = 'Network error connecting to /api/chat.';
    }
  } finally {
    input.disabled = false;
    input.focus();
  }
}
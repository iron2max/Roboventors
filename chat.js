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

    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }

    const replyText = (data.reply || '').trim() || 'No response received.';
    if (thinkingBubble) {
      thinkingBubble.textContent = replyText;
    }

    chatHistory.push({ role: 'assistant', content: replyText });
    trimChatHistory();
  } catch (err) {
    // Remove the failed user message from history so it isn't replayed on the next turn
    chatHistory.pop();

    const errorMessage = `Unable to reach Roboventors AI: ${err?.message || 'network error'}.`;
    if (thinkingBubble) {
      thinkingBubble.textContent = errorMessage;
    }
  } finally {
    input.disabled = false;
    input.focus();
  }
}
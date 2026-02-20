/**
 * Simple Chat - Client
 * Entry validation, Socket.io, message list with 30-min expiry, auto-scroll.
 */

const MESSAGE_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes

// ----- DOM elements -----
const entryScreen = document.getElementById('entry-screen');
const chatScreen = document.getElementById('chat-screen');
const entryForm = document.getElementById('entry-form');
const nameInput = document.getElementById('name');
const otpInput = document.getElementById('otp');
const otpError = document.getElementById('otp-error');
const generateOtpBtn = document.getElementById('generate-otp');
const joinBtn = document.getElementById('join-btn');

const roomOtpDisplay = document.getElementById('room-otp-display');
const userNameDisplay = document.getElementById('user-name-display');
const logoutBtn = document.getElementById('logout-btn');
const messagesList = document.getElementById('messages');
const messagesContainer = document.getElementById('messages-container');
const chatForm = document.getElementById('chat-form');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');

// ----- State -----
let socket = null;
let currentUserName = '';
let currentRoomId = '';
// Local copy for filtering expired messages in UI
let messages = [];

// ----- Helpers -----

/** True if OTP is exactly 4 digits */
function isValidOtp(value) {
  return /^\d{4}$/.test((value || '').trim());
}

/** Generate a random 4-digit OTP */
function generateOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

/** Format timestamp for display */
function formatTime(timestamp) {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Check if a message is still valid (not expired) */
function isMessageValid(msg) {
  return Date.now() - msg.timestamp < MESSAGE_EXPIRY_MS;
}

/** Render the current messages list (only non-expired) */
function renderMessages() {
  const valid = messages.filter(isMessageValid);
  messagesList.innerHTML = valid
    .map((msg) => {
      const isOwn = msg.senderName === currentUserName;
      return `
        <li class="message-item ${isOwn ? 'own' : 'other'}" data-id="${msg.id}">
          <span class="message-sender">${escapeHtml(msg.senderName)}</span>
          <div class="message-bubble">
            <p class="message-text">${escapeHtml(msg.text)}</p>
            <span class="message-time">${formatTime(msg.timestamp)}</span>
          </div>
        </li>
      `;
    })
    .join('');
  scrollToBottom();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function scrollToBottom() {
  if (messagesContainer) {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
}

// ----- Generate OTP -----
generateOtpBtn.addEventListener('click', () => {
  otpInput.value = generateOtp();
  otpError.textContent = '';
});

// ----- Entry form: validation and join -----
entryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  otpError.textContent = '';

  const name = (nameInput.value || '').trim();
  const otp = (otpInput.value || '').trim();

  if (!name) {
    nameInput.focus();
    otpError.textContent = 'Please enter your name.';
    return;
  }

  if (!isValidOtp(otp)) {
    otpInput.focus();
    otpError.textContent = 'OTP must be exactly 4 digits (e.g. 1234).';
    return;
  }

  joinChat(name, otp);
});

function joinChat(name, roomId) {
  currentUserName = name;
  currentRoomId = roomId;
  messages = [];

  if (!socket) {
    socket = io();
    setupSocketListeners();
  }

  socket.emit('join', { name, roomId });

  roomOtpDisplay.textContent = 'Room: ' + roomId;
  userNameDisplay.textContent = name;
  entryScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');
  messageInput.focus();
}

function setupSocketListeners() {
  socket.on('message history', (history) => {
    messages = Array.isArray(history) ? history.filter(isMessageValid) : [];
    renderMessages();
  });

  socket.on('chat message', (msg) => {
    if (msg.roomId && msg.roomId !== currentRoomId) return;
    messages.push(msg);
    renderMessages();
  });

  socket.on('messages pruned', (data) => {
    if (data.roomId !== currentRoomId) return;
    messages = Array.isArray(data.messages) ? data.messages : [];
    renderMessages();
  });

  socket.on('user joined', (data) => {
    // Optional: show "X joined" in UI. Omitted for minimal UI.
  });

  socket.on('user left', (data) => {
    // Optional: show "X left"
  });
}

// ----- Logout -----
logoutBtn.addEventListener('click', () => {
  currentUserName = '';
  currentRoomId = '';
  messages = [];
  if (socket) {
    socket.emit('leave'); // server doesn't need to handle; disconnect clears room on next join
  }
  chatScreen.classList.add('hidden');
  entryScreen.classList.remove('hidden');
  nameInput.value = '';
  otpInput.value = '';
  otpError.textContent = '';
  nameInput.focus();
});

// ----- Send message -----
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = (messageInput.value || '').trim();
  if (!text || !currentRoomId || !currentUserName) return;

  socket.emit('chat message', {
    text,
    senderName: currentUserName,
    roomId: currentRoomId,
  });

  messageInput.value = '';
  messageInput.focus();
});

// ----- Enter to send (already handled by form submit; ensure no newline in input)
messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

// ----- Client-side expiry check: periodically remove expired messages from UI -----
setInterval(() => {
  if (messages.length === 0) return;
  const before = messages.length;
  messages = messages.filter(isMessageValid);
  if (messages.length !== before) renderMessages();
}, 60 * 1000); // every 1 minute

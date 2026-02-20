# Simple Real-Time Chat

A minimal real-time chat web app. Join with your **name** and a **4-digit OTP** (room code). Same OTP = same room. No registration or database.

## Features

- **Entry**: Name + OTP only. "Generate OTP" creates a 4-digit code to share.
- **Rooms**: Each 4-digit OTP is a separate room.
- **Real-time**: Node.js + Socket.io. Messages appear instantly.
- **Message expiry**: Messages are removed after 30 minutes (from UI and server).
- **UI**: WhatsApp-like bubbles, timestamps, room OTP and your name in the header, logout, Enter to send.

## Setup & Run

### Prerequisites

- [Node.js](https://nodejs.org/) (v14 or newer)

### Steps

1. **Install dependencies**

   ```bash
   cd /Users/apple/Desktop/chat
   npm install
   ```

2. **Start the server**

   ```bash
   npm start
   ```

   You should see: `Chat server running at http://localhost:3000`

3. **Open the app**

   In your browser go to: **http://localhost:3000**

4. **Use the chat**

   - Enter your name.
   - Enter a 4-digit OTP (e.g. `1234`) or click **Generate OTP** and share that code.
   - Click **Join Chat**.
   - Type messages and press **Enter** or click **Send**.
   - Use **Logout** to leave and re-enter with a different name/OTP.

### Optional: custom port

```bash
PORT=4000 npm start
```

Then open http://localhost:4000

## Project structure

```
chat/
├── index.html    # Entry form + chat UI
├── style.css     # Layout and styles
├── script.js     # Client logic (validation, socket, UI)
├── server.js     # Express + Socket.io server, rooms, message expiry
├── package.json
└── README.md
```

## Validation

- **Name**: Must not be empty.
- **OTP**: Must be exactly 4 digits (e.g. `1234`). Wrong format shows an error.

## Tech stack

- **Frontend**: HTML, CSS, Vanilla JavaScript (no frameworks).
- **Backend**: Node.js, Express, Socket.io.
- **No database**: Rooms and messages are in memory; messages expire after 30 minutes.

# Multiplayer Game Template

A real-time multiplayer game template using **Colyseus** (networking) and **Three.js** (3D graphics). Features first-person controls with bean-shaped player characters.

![First Person Multiplayer](https://img.shields.io/badge/Multiplayer-Real--time-green) ![Three.js](https://img.shields.io/badge/Three.js-3D-blue) ![Colyseus](https://img.shields.io/badge/Colyseus-Networking-purple)

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start

# Open in browser
# http://localhost:2567/game
```

Open multiple browser tabs to test multiplayer!

---

## 🎮 Controls

| Key | Action |
|-----|--------|
| **Click** | Lock mouse for looking |
| **WASD** | Move |
| **Mouse** | Look around |
| **Esc** | Unlock mouse |

---

## 📁 Project Structure

```
web-multiplayer-template/
├── src/
│   ├── server/
│   │   └── index.js          # Server entry point
│   ├── rooms/
│   │   └── MyRoom.js         # Game room logic (message-based sync)
│   ├── client/
│   │   ├── index.html        # Client HTML page
│   │   └── game.js           # Three.js game + Colyseus client
│   └── app.config.js         # Colyseus server configuration
├── package.json
└── README.md
```

---

## 📄 File Descriptions

### Server

| File | Purpose |
|------|---------|
| `src/server/index.js` | Starts the Colyseus server on port 2567 |
| `src/app.config.js` | Configures rooms, Express routes, and static file serving |
| `src/rooms/MyRoom.js` | Handles player join/leave/move via messages |

### Client

| File | Purpose |
|------|---------|
| `src/client/index.html` | Loads Three.js and Colyseus from CDN |
| `src/client/game.js` | 3D rendering, first-person camera, input handling, network sync |

---

## 🔧 How It Works

### Networking (Message-Based)

```
┌─────────────────────────────────────────────────────────────┐
│                         SERVER                               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ MyRoom                                               │    │
│  │   └── players: Map<sessionId, {x, y, z, rotation}>   │    │
│  └─────────────────────────────────────────────────────┘    │
│         │                                                    │
│         │ onMessage("move") → broadcast("playerMoved")       │
│         ▼                                                    │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
   ┌─────────┐         ┌─────────┐         ┌─────────┐
   │ Client 1│         │ Client 2│         │ Client 3│
   └─────────┘         └─────────┘         └─────────┘
```

**Message Flow:**

1. Client sends `move` message with `{x, y, z, rotation}`
2. Server stores position and broadcasts `playerMoved` to other clients
3. On join: server sends `playerJoined` to all, existing players sent to new client
4. On leave: server broadcasts `playerLeft`

---

## 🏗️ Building Upon This

### Add a New Player Property

```javascript
// Server (MyRoom.js) - store it
this.onMessage("move", (client, data) => {
  this.players.set(client.sessionId, {
    x: data.x, y: data.y, z: data.z,
    rotation: data.rotation,
    health: data.health  // NEW
  });
  this.broadcast("playerMoved", { sessionId: client.sessionId, ...data }, { except: client });
});

// Client (game.js) - send it
room.send('move', { x, y, z, rotation, health });
```

### Add Chat

```javascript
// Server
this.onMessage("chat", (client, message) => {
  this.broadcast("chat", { sender: client.sessionId, message });
});

// Client
room.send("chat", "Hello!");
room.onMessage("chat", (data) => console.log(`${data.sender}: ${data.message}`));
```

### Add Physics (cannon-es)

```bash
npm install cannon-es
```

```javascript
import * as CANNON from 'cannon-es';

const world = new CANNON.World();
world.gravity.set(0, -9.82, 0);
```

### Third-Person Camera

```javascript
// In handleInput(), change camera position:
const cameraOffset = new THREE.Vector3(0, 3, 5);
cameraOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), myRotation);
camera.position.set(
  myPosition.x + cameraOffset.x,
  myPosition.y + cameraOffset.y,
  myPosition.z + cameraOffset.z
);
camera.lookAt(myPosition.x, 1, myPosition.z);
```

---

## ⚡ Performance Notes

- **Send rate**: 20 updates/second (configurable via `SEND_RATE`)
- **Message-based sync**: Simple and reliable, good for < 50 players
- **For larger scale**: Consider Colyseus state sync with bundled client schema

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start production server |
| `npm run loadtest` | Run load test with bots |

---

## 🚀 Deployment

Ready for [Colyseus Cloud](https://cloud.colyseus.io/):

```bash
npm install -g @colyseus/cloud
colyseus-cloud deploy
```

---

## 📚 Resources

- [Colyseus Docs](https://docs.colyseus.io/)
- [Three.js Docs](https://threejs.org/docs/)
- [Colyseus Discord](https://discord.gg/RY8rRS7)
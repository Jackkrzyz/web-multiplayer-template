import { Room } from "@colyseus/core";

export class MyRoom extends Room {
  maxClients = 4;
  players = new Map();

  onCreate(options) {
    console.log("Room created!");

    this.onMessage("move", (client, data) => {
      this.players.set(client.sessionId, data);
      
      // Broadcast to all OTHER clients (not sender)
      this.broadcast("playerMoved", {
        sessionId: client.sessionId,
        x: data.x,
        y: data.y,
        z: data.z,
        rotation: data.rotation
      }, { except: client });
    });
  }

  onJoin(client, options) {
    console.log(client.sessionId, "joined!");
    
    const startPos = { x: 0, y: 0, z: 0, rotation: 0 };
    this.players.set(client.sessionId, startPos);
    
    // Tell new player about ALL existing players
    this.players.forEach((pos, sessionId) => {
      if (sessionId !== client.sessionId) {
        client.send("playerJoined", { sessionId, ...pos });
      }
    });
    
    // Tell all OTHER players about the new player
    this.broadcast("playerJoined", { 
      sessionId: client.sessionId, 
      ...startPos 
    }, { except: client });
  }

  onLeave(client, consented) {
    console.log(client.sessionId, "left!");
    this.players.delete(client.sessionId);
    this.broadcast("playerLeft", { sessionId: client.sessionId });
  }

  onDispose() {
    console.log("Room disposing...");
  }
}
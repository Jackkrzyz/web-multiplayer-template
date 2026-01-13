import { Schema, MapSchema, defineTypes } from "@colyseus/schema";

export class Player extends Schema {
  constructor() {
    super();
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.rotation = 0;
  }
}
defineTypes(Player, {
  x: "number",
  y: "number",
  z: "number",
  rotation: "number"
});

export class MyRoomState extends Schema {
  constructor() {
    super();
    this.players = new MapSchema();
  }
}
defineTypes(MyRoomState, {
  players: { map: Player }
});
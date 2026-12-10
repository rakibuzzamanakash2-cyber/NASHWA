import io from "socket.io-client";
import type { Socket } from "socket.io-client";

let socket: Socket | null = null;

// Rooms this page has joined, so they can be joined again after a reconnect
const joinedRooms = new Map<string, { event: string; data: unknown }>();

export function connectSocket(): Socket {
  if (!socket) {
    // No address: use the site this page came from, so the login cookie is sent
    const created = io({
      path: "/api/socketio",
      transports: ["websocket", "polling"],
      withCredentials: true,
      autoConnect: true,
    });

    created.onAnyOutgoing((event: string, data: unknown) => {
      const [action, room] = event.split(":");
      const key = `${room}:${JSON.stringify(data)}`;
      if (action === "join") joinedRooms.set(key, { event, data });
      if (action === "leave") joinedRooms.delete(key);
    });

    created.on("connect", () => {
      for (const { event, data } of [...joinedRooms.values()]) {
        created.emit(event, data);
      }
    });

    socket = created;
  }
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

// The server checks who you are when the connection opens, so it has to be
// opened again after logging in, logging out or switching account.
export function reconnectSocket(): void {
  if (!socket) return;
  socket.disconnect();
  socket.connect();
}

// Live updates in the browser, through Ably. Pages use it like before:
//   const live = connectSocket();
//   live.on("notification:new", handler);         live.off(...)
//   live.emit("join:product", { productId });     live.emit("leave:product", ...)
//   live.emit("join:chat", ...)                    (chat messages come on your own channel)
//
// Only signed-in people connect (SocketProvider decides), which keeps the
// number of open connections low. If the site has no Ably key, an open chat
// is checked every few seconds instead.
import type * as AblyTypes from "ably";

type Handler = (data: never) => void;
type Mode = "off" | "starting" | "ably" | "poll";

const POLL_MS = 10_000;

class LiveConnection {
  private handlers = new Map<string, Set<Handler>>();
  private watched = new Map<string, number>(); // public channel ("product:x", "post:x") -> how many parts of the page watch it
  private openChats = 0;
  private mode: Mode = "off";
  private realtime: AblyTypes.Realtime | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private wanted = false;
  connected = false;

  on(event: string, handler: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler);
    return this;
  }

  off(event: string, handler: Handler) {
    this.handlers.get(event)?.delete(handler);
    return this;
  }

  // "join:x" / "leave:x" from the pages
  emit(event: string, data?: { productId?: string; postId?: string; [key: string]: unknown }) {
    const [action, room] = event.split(":");
    const joining = action === "join";
    const channel =
      room === "product" && typeof data?.productId === "string" ? `product:${data.productId}`
      : room === "post" && typeof data?.postId === "string" ? `post:${data.postId}`
      : null;
    if (channel) {
      const count = (this.watched.get(channel) ?? 0) + (joining ? 1 : -1);
      if (count > 0) this.watched.set(channel, count);
      else this.watched.delete(channel);
      if (joining && count === 1) this.watch(channel);
      if (!joining && count <= 0) this.unwatch(channel);
    }
    if (room === "chat") this.openChats = Math.max(0, this.openChats + (joining ? 1 : -1));
    return this;
  }

  private dispatch(event: string, data: unknown) {
    for (const handler of this.handlers.get(event) ?? []) {
      try {
        (handler as (d: unknown) => void)(data);
      } catch (error) {
        console.error("Live update handler failed:", error);
      }
    }
  }

  private channelListener = (message: AblyTypes.InboundMessage) => {
    if (message.name) this.dispatch(message.name, message.data);
  };

  private watch(name: string) {
    if (this.mode !== "ably" || !this.realtime) return;
    this.realtime.channels.get(name).subscribe(this.channelListener).catch(() => {});
  }

  private unwatch(name: string) {
    if (!this.realtime) return;
    const channel = this.realtime.channels.get(name);
    channel.unsubscribe(this.channelListener);
    channel.detach().catch(() => {});
  }

  async start() {
    this.wanted = true;
    if (this.mode !== "off") return;
    this.mode = "starting";
    try {
      const res = await fetch("/api/realtime/token", { cache: "no-store" });
      if (!this.wanted) return this.stop();
      if (res.status === 401) return this.stop();
      const first = await res.json();
      if (first.enabled === false) return this.startPolling();

      const { Realtime } = await import("ably");
      if (!this.wanted) return this.stop();
      const uid: string = first.clientId;
      let firstToken: unknown = first;
      const realtime = new Realtime({
        clientId: uid,
        // the token we already have, then a fresh one from our server whenever Ably needs one
        authCallback: (_params, callback) => {
          if (firstToken) {
            const token = firstToken;
            firstToken = null;
            return callback(null, token as AblyTypes.TokenRequest);
          }
          fetch("/api/realtime/token", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
            .then((token) => callback(null, token))
            .catch((error) => callback(error instanceof Error ? error.message : String(error), null));
        },
      });
      this.realtime = realtime;
      this.mode = "ably";
      realtime.connection.on("connected", () => {
        this.connected = true;
        this.dispatch("connect", undefined);
      });
      realtime.connection.on("disconnected", () => {
        this.connected = false;
      });
      realtime.channels.get(`user:${uid}`).subscribe(this.channelListener).catch(() => {});
      for (const name of this.watched.keys()) this.watch(name);
    } catch (error) {
      console.error("Live updates are off:", error);
      if (this.wanted) this.startPolling();
      else this.stop();
    }
  }

  // No Ably: open chats are checked now and then
  private startPolling() {
    this.mode = "poll";
    this.connected = true;
    this.pollTimer = setInterval(() => {
      if (this.openChats > 0 && document.visibilityState === "visible") this.dispatch("connect", undefined);
    }, POLL_MS);
  }

  stop() {
    this.wanted = false;
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    this.realtime?.close();
    this.realtime = null;
    this.connected = false;
    this.mode = "off";
  }
}

let live: LiveConnection | null = null;

function connection() {
  live ??= new LiveConnection();
  return live;
}

// The page's live connection. It only starts once SocketProvider knows
// someone is signed in.
export function connectSocket(): LiveConnection {
  return connection();
}

// Start or stop live updates for whoever is signed in now
export function setLiveUser(uid: string | null): void {
  const current = connection();
  current.stop();
  if (uid) void current.start();
}

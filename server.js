/* eslint-disable @typescript-eslint/no-require-imports */
// "npm start" passes --production, which works on Windows, macOS and Linux
if (process.argv.includes("--production")) process.env.NODE_ENV = "production";

const { createServer } = require("http");
const next = require("next");
const { Server } = require("socket.io");
const { Pool } = require("pg");

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev });
const handle = app.getRequestHandler();

function readCookie(header, name) {
  for (const part of (header || "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === name) {
      return part.slice(index + 1).trim();
    }
  }
  return null;
}

app.prepare().then(async () => {
  // .env is loaded by now, so these can be read safely
  const siteAddress = process.env.NEXT_PUBLIC_BASE_URL || process.env.RENDER_EXTERNAL_URL;
  const missing = ["DATABASE_URL", "JWT_SECRET"].filter((name) => !process.env[name]);
  if (!siteAddress) missing.push("NEXT_PUBLIC_BASE_URL");
  if (missing.length > 0) {
    console.error(`Nashwa can't start. Add these settings first: ${missing.join(", ")}`);
    process.exit(1);
  }
  if (!dev && process.env.JWT_SECRET.length < 32) {
    console.error("Nashwa can't start. JWT_SECRET must have at least 32 characters.");
    process.exit(1);
  }

  const { jwtVerify } = await import("jose");
  const secret = new TextEncoder().encode(process.env.JWT_SECRET);
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // Hosted databases need SSL, a database on this computer doesn't
    ssl: /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || "")
      ? false
      : { rejectUnauthorized: false },
    max: 5,
  });
  pool.on("error", (error) => console.error("Socket database error:", error.message));

  // Who is connecting? Decided from the login cookie and the saved session,
  // never from anything the browser claims in a message.
  async function getSocketUser(cookieHeader) {
    for (const name of ["access-token", "refresh-token"]) {
      const token = readCookie(cookieHeader, name);
      if (!token) continue;
      try {
        const { payload } = await jwtVerify(token, secret);
        if (!payload.uid || !payload.sessionId) continue;
        const session = await pool.query(
          `SELECT 1 FROM session
           WHERE session_id = $1 AND user_uid = $2 AND is_revoked = FALSE AND expires_at > NOW()`,
          [payload.sessionId, payload.uid],
        );
        if (session.rowCount > 0) return payload.uid;
      } catch {
        // Expired or invalid token: try the next one
      }
    }
    return null;
  }

  const httpServer = createServer((req, res) => {
    handle(req, res);
  });

  const io = new Server(httpServer, {
    path: "/api/socketio",
    cors: {
      origin: siteAddress,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Attach io to global so API routes can access it
  global.io = io;

  io.use(async (socket, nextStep) => {
    socket.data.uid = await getSocketUser(socket.handshake.headers.cookie).catch(() => null);
    nextStep();
  });

  io.on("connection", (socket) => {
    const uid = socket.data.uid;

    // Personal notifications: only for the logged-in user
    if (uid) socket.join(`user:${uid}`);

    // ── Product rooms: public, for live likes and comments ──────
    socket.on("join:product", (data) => {
      if (typeof data?.productId === "string") socket.join(`product:${data.productId}`);
    });

    socket.on("leave:product", (data) => {
      if (typeof data?.productId === "string") socket.leave(`product:${data.productId}`);
    });

    // ── Chat rooms: only the customer or the owner of the shop ──
    socket.on("join:chat", async (data) => {
      const shopId = data?.shopId;
      const customerId = data?.userId;
      if (!uid || typeof shopId !== "string" || typeof customerId !== "string") return;

      try {
        if (customerId !== uid) {
          const shop = await pool.query(
            "SELECT 1 FROM shop WHERE shop_uid = $1 AND owner_uid = $2",
            [shopId, uid],
          );
          if (shop.rowCount === 0) return;
        }
        socket.join(`chat:${shopId}:${customerId}`);
      } catch (error) {
        console.error("Join chat error:", error.message);
      }
    });

    socket.on("leave:chat", (data) => {
      socket.leave(`chat:${data?.shopId}:${data?.userId}`);
    });
  });

  httpServer.listen(port, () => {
    console.log(
      `> Nashwa server ready at http://localhost:${port} [${dev ? "development" : "production"}]`
    );
  });
});

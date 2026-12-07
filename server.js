/* XLACK GYM — Node.js Backend Server
 * - Serves static website on port 8090
 * - Per-user isolated account & session persistence
 * - Real-time Excel-ready CSV logs (logs/xlack_master_activity.csv & logs/xlack_users_summary.csv)
 * - Built-in Gmail SMTP dispatcher (for rohitsdr4543@gmail.com) + Admin Monitor API
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const tls = require("tls");

const PORT = Number(process.env.PORT || 8090);
const ADMIN_EMAIL = "rohitsdr4543@gmail.com";

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "server-data");
const USER_DATA_DIR = path.join(DATA_DIR, "user_data");
const USER_PHOTOS_DIR = path.join(DATA_DIR, "user_photos");
const LOGS_DIR = path.join(ROOT_DIR, "logs");

const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");
const MAIL_CONFIG_FILE = path.join(DATA_DIR, "mail-config.json");
const MASTER_LOG_CSV = path.join(LOGS_DIR, "xlack_master_activity.csv");
const USERS_SUMMARY_CSV = path.join(LOGS_DIR, "xlack_users_summary.csv");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg"
};

function ensureDirs() {
  [DATA_DIR, USER_DATA_DIR, USER_PHOTOS_DIR, LOGS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "{}", "utf8");
  if (!fs.existsSync(SESSIONS_FILE)) fs.writeFileSync(SESSIONS_FILE, "{}", "utf8");
  if (!fs.existsSync(MAIL_CONFIG_FILE)) {
    fs.writeFileSync(
      MAIL_CONFIG_FILE,
      JSON.stringify({ adminEmail: ADMIN_EMAIL, gmailAppPassword: "", webhookUrl: "", notifyOnLogin: true, notifyOnWorkout: true }, null, 2),
      "utf8"
    );
  }
  if (!fs.existsSync(MASTER_LOG_CSV)) {
    const header = "\uFEFFTimestamp,Event,User ID,Full Name,Email / Username,Goal,Completed Workouts,PR Count,Details\n";
    fs.writeFileSync(MASTER_LOG_CSV, header, "utf8");
  }
  if (!fs.existsSync(USERS_SUMMARY_CSV)) {
    const header = "\uFEFFUser ID,Full Name,Email / Username,Age,Height (cm),Weight (kg),Goal,Completed Exercises,Logged PRs,Meals Logged,Last Login,Last Activity\n";
    fs.writeFileSync(USERS_SUMMARY_CSV, header, "utf8");
  }
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return fallback;
  }
}

function writeJson(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), "utf8");
}

function csvCell(val) {
  return '"' + String(val == null ? "" : val).replace(/"/g, '""') + '"';
}

function goalLabel(val) {
  if (String(val) === "-400") return "Fat Loss";
  if (String(val) === "350") return "Muscle Gain";
  return "Strength & Fitness";
}

function hashPassword(password, salt) {
  return crypto.createHash("sha256").update(salt + ":" + password).digest("hex");
}

function defaultUserData(profile) {
  return {
    profile: profile || { name: "Athlete", age: 22, height: 172, weight: 70, sex: "1", goal: "0", activity: "1.55" },
    ticks: {},
    weights: {},
    prs: {},
    favs: {},
    mealLog: {},
    activeWeek: 0,
    focusedMode: false
  };
}

function loadUserData(userId) {
  const file = path.join(USER_DATA_DIR, userId + ".json");
  return readJson(file, defaultUserData());
}

function saveUserData(userId, data) {
  const file = path.join(USER_DATA_DIR, userId + ".json");
  writeJson(file, data);
}

function rebuildUsersSummaryCsv() {
  const users = readJson(USERS_FILE, {});
  const rows = [
    ["User ID", "Full Name", "Email / Username", "Age", "Height (cm)", "Weight (kg)", "Goal", "Completed Exercises", "Logged PRs", "Meals Logged", "Last Login", "Last Activity"]
  ];
  Object.values(users).forEach((u) => {
    const d = loadUserData(u.id);
    const p = d.profile || {};
    const doneCount = Object.keys(d.ticks || {}).filter((k) => d.ticks[k]).length;
    const prList = Object.entries(d.prs || {}).map(([k, v]) => `${k}: ${v}kg`).join("; ");
    const mealsCount = Object.keys(d.mealLog || {}).filter((k) => d.mealLog[k]).length;
    rows.push([
      u.id,
      p.name || u.displayName,
      u.username,
      p.age || "",
      p.height || "",
      p.weight || "",
      goalLabel(p.goal),
      doneCount,
      prList || "None",
      mealsCount,
      u.lastLoginAt || "",
      u.lastActivityAt || ""
    ]);
  });
  const text = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
  fs.writeFileSync(USERS_SUMMARY_CSV, text, "utf8");
}

function appendActivityLog(eventType, userRec, userData, details) {
  const p = (userData && userData.profile) || {};
  const doneCount = Object.keys((userData && userData.ticks) || {}).filter((k) => userData.ticks[k]).length;
  const prCount = Object.keys((userData && userData.prs) || {}).length;
  const ts = new Date().toISOString();

  const row = [
    ts,
    eventType,
    userRec.id,
    p.name || userRec.displayName,
    userRec.username,
    goalLabel(p.goal),
    doneCount,
    prCount,
    details || ""
  ].map(csvCell).join(",") + "\n";

  fs.appendFileSync(MASTER_LOG_CSV, row, "utf8");
  rebuildUsersSummaryCsv();

  // Trigger async Gmail / Webhook dispatch if configured
  dispatchNotification(eventType, userRec, userData, details).catch(() => {});
}

// Built-in lightweight TLS SMTP sender for Gmail (smtp.gmail.com:465)
function sendGmailSmtp(gmailUser, appPassword, toEmail, subject, bodyText) {
  return new Promise((resolve, reject) => {
    const cleanPass = String(appPassword || "").replace(/\s+/g, "");
    if (!gmailUser || !cleanPass) return reject(new Error("Gmail App Password not configured"));

    const socket = tls.connect(465, "smtp.gmail.com", { rejectUnauthorized: true });
    let step = 0;
    let buffer = "";

    function sendLine(line) {
      socket.write(line + "\r\n");
    }

    socket.setTimeout(10000, () => {
      socket.destroy();
      reject(new Error("SMTP connection timed out"));
    });

    socket.on("error", (err) => reject(err));

    socket.on("data", (chunk) => {
      buffer += chunk.toString();
      if (!buffer.includes("\n")) return;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (!line) continue;
        const code = Number(line.slice(0, 3));
        const isCont = line[3] === "-";
        if (isCont) continue;

        if (step === 0 && code === 220) {
          step = 1;
          sendLine("EHLO xlackgym.local");
        } else if (step === 1 && code === 250) {
          step = 2;
          sendLine("AUTH LOGIN");
        } else if (step === 2 && code === 334) {
          step = 3;
          sendLine(Buffer.from(gmailUser).toString("base64"));
        } else if (step === 3 && code === 334) {
          step = 4;
          sendLine(Buffer.from(cleanPass).toString("base64"));
        } else if (step === 4 && code === 235) {
          step = 5;
          sendLine("MAIL FROM:<" + gmailUser + ">");
        } else if (step === 5 && code === 250) {
          step = 6;
          sendLine("RCPT TO:<" + toEmail + ">");
        } else if (step === 6 && (code === 250 || code === 251)) {
          step = 7;
          sendLine("DATA");
        } else if (step === 7 && code === 354) {
          step = 8;
          const msg =
            "From: XLACK GYM Tracker <" + gmailUser + ">\r\n" +
            "To: " + toEmail + "\r\n" +
            "Subject: " + subject + "\r\n" +
            "Content-Type: text/plain; charset=utf-8\r\n\r\n" +
            bodyText + "\r\n.";
          sendLine(msg);
        } else if (step === 8 && code === 250) {
          step = 9;
          sendLine("QUIT");
          socket.end();
          resolve(true);
        } else if (code >= 400) {
          socket.destroy();
          reject(new Error("SMTP Error " + line));
        }
      }
    });
  });
}

async function dispatchNotification(eventType, userRec, userData, details) {
  const cfg = readJson(MAIL_CONFIG_FILE, {});
  const targetEmail = cfg.adminEmail || ADMIN_EMAIL;
  if (eventType === "LOGIN" && cfg.notifyOnLogin === false) return;
  if (eventType === "WORKOUT_UPDATE" && cfg.notifyOnWorkout === false) return;

  const p = (userData && userData.profile) || {};
  const doneCount = Object.keys((userData && userData.ticks) || {}).filter((k) => userData.ticks[k]).length;
  const prSummary = Object.entries((userData && userData.prs) || {}).map(([k, v]) => `${k}: ${v} kg`).join(", ") || "None yet";

  const subject = `[XLACK GYM] ${eventType} — ${p.name || userRec.displayName} (${userRec.username})`;
  const body =
    `XLACK GYM User Session Update\n` +
    `----------------------------------------\n` +
    `Event: ${eventType}\n` +
    `Time: ${new Date().toLocaleString()}\n` +
    `Name: ${p.name || userRec.displayName}\n` +
    `Account: ${userRec.username}\n` +
    `Goal: ${goalLabel(p.goal)}\n` +
    `Body Stats: Age ${p.age || "-"}, ${p.height || "-"} cm, ${p.weight || "-"} kg\n` +
    `Completed Exercises: ${doneCount}\n` +
    `Personal Records (PRs): ${prSummary}\n` +
    `Update Details: ${details || "Session active"}\n\n` +
    `Master Excel log saved at: logs/xlack_master_activity.csv`;

  if (cfg.gmailAppPassword) {
    await sendGmailSmtp(targetEmail, cfg.gmailAppPassword, targetEmail, subject, body);
  }
  if (cfg.webhookUrl && typeof fetch === "function") {
    await fetch(cfg.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to: targetEmail, subject, eventType, user: userRec.username, name: p.name, doneCount, prSummary, details, body })
    });
  }
}

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 8e6) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

function getAuthSession(req, queryToken) {
  const token = req.headers["x-xlack-token"] || queryToken;
  if (!token) return null;
  const sessions = readJson(SESSIONS_FILE, {});
  const sess = sessions[token];
  if (!sess) return null;
  const users = readJson(USERS_FILE, {});
  const userRec = Object.values(users).find((u) => u.id === sess.userId);
  if (!userRec) return null;
  return { token, userRec };
}

ensureDirs();

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, "http://localhost:" + PORT);
  const pathname = reqUrl.pathname;

  try {
    // ---------- API ROUTES ----------
    if (pathname === "/api/signup" && req.method === "POST") {
      const b = await readBody(req);
      const name = String(b.name || "").trim();
      const rawUser = String(b.username || "").trim();
      const pass = String(b.password || "");
      if (name.length < 2 || rawUser.length < 3 || pass.length < 6) {
        return sendJson(res, 400, { error: "Invalid signup details." });
      }
      const key = rawUser.toLowerCase();
      const users = readJson(USERS_FILE, {});
      if (users[key]) {
        return sendJson(res, 409, { error: "An account with this email/username already exists." });
      }
      const salt = crypto.randomBytes(12).toString("hex");
      const userId = "u_" + Date.now().toString(36) + "_" + crypto.randomBytes(3).toString("hex");
      const now = new Date().toISOString();
      const userRec = {
        id: userId,
        username: rawUser,
        displayName: name,
        salt,
        passHash: hashPassword(pass, salt),
        isAdmin: key === ADMIN_EMAIL,
        createdAt: now,
        lastLoginAt: now,
        lastActivityAt: now
      };
      users[key] = userRec;
      writeJson(USERS_FILE, users);

      const userData = defaultUserData({
        name,
        age: Number(b.age) || 22,
        height: Number(b.height) || 172,
        weight: Number(b.weight) || 70,
        sex: String(b.sex || "1"),
        goal: String(b.goal || "0"),
        activity: "1.55"
      });
      saveUserData(userId, userData);

      const token = crypto.randomBytes(24).toString("hex");
      const sessions = readJson(SESSIONS_FILE, {});
      sessions[token] = { userId, createdAt: now };
      writeJson(SESSIONS_FILE, sessions);

      appendActivityLog("SIGNUP", userRec, userData, "New account created");
      return sendJson(res, 200, {
        token,
        user: { id: userRec.id, username: userRec.username, displayName: userRec.displayName, isAdmin: userRec.isAdmin },
        data: userData
      });
    }

    if (pathname === "/api/login" && req.method === "POST") {
      const b = await readBody(req);
      const rawUser = String(b.username || "").trim().toLowerCase();
      const pass = String(b.password || "");
      const users = readJson(USERS_FILE, {});
      const userRec = users[rawUser];
      if (!userRec || hashPassword(pass, userRec.salt) !== userRec.passHash) {
        return sendJson(res, 401, { error: "Invalid email/username or password." });
      }
      const now = new Date().toISOString();
      userRec.lastLoginAt = now;
      userRec.lastActivityAt = now;
      users[rawUser] = userRec;
      writeJson(USERS_FILE, users);

      const userData = loadUserData(userRec.id);
      const token = crypto.randomBytes(24).toString("hex");
      const sessions = readJson(SESSIONS_FILE, {});
      sessions[token] = { userId: userRec.id, createdAt: now };
      writeJson(SESSIONS_FILE, sessions);

      appendActivityLog("LOGIN", userRec, userData, "Signed into workspace");
      return sendJson(res, 200, {
        token,
        user: { id: userRec.id, username: userRec.username, displayName: userRec.displayName, isAdmin: !!userRec.isAdmin || rawUser === ADMIN_EMAIL },
        data: userData
      });
    }

    if (pathname === "/api/me" && req.method === "GET") {
      const auth = getAuthSession(req);
      if (!auth) return sendJson(res, 401, { error: "Session expired" });
      const data = loadUserData(auth.userRec.id);
      return sendJson(res, 200, {
        user: { id: auth.userRec.id, username: auth.userRec.username, displayName: auth.userRec.displayName, isAdmin: !!auth.userRec.isAdmin || auth.userRec.username.toLowerCase() === ADMIN_EMAIL },
        data
      });
    }

    if (pathname === "/api/sync" && req.method === "POST") {
      const auth = getAuthSession(req);
      if (!auth) return sendJson(res, 401, { error: "Unauthorized" });
      const b = await readBody(req);
      if (b.data) saveUserData(auth.userRec.id, b.data);

      const users = readJson(USERS_FILE, {});
      const key = auth.userRec.username.toLowerCase();
      if (users[key]) {
        users[key].lastActivityAt = new Date().toISOString();
        if (b.data && b.data.profile && b.data.profile.name) users[key].displayName = b.data.profile.name;
        writeJson(USERS_FILE, users);
      }

      appendActivityLog(b.event || "SESSION_UPDATE", auth.userRec, b.data || loadUserData(auth.userRec.id), b.details || "Updated workout session");
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === "/api/logout" && req.method === "POST") {
      const token = req.headers["x-xlack-token"];
      if (token) {
        const sessions = readJson(SESSIONS_FILE, {});
        delete sessions[token];
        writeJson(SESSIONS_FILE, sessions);
      }
      return sendJson(res, 200, { ok: true });
    }

    // ---------- PRIVATE USER TRANSFORMATION PHOTOS ----------
    if (pathname === "/api/photos" && req.method === "GET") {
      const auth = getAuthSession(req);
      if (!auth) return sendJson(res, 401, { error: "Unauthorized" });
      const uDir = path.join(USER_PHOTOS_DIR, auth.userRec.id);
      const idxFile = path.join(uDir, "index.json");
      const list = fs.existsSync(idxFile) ? readJson(idxFile, []) : [];
      return sendJson(res, 200, { photos: list });
    }

    if (pathname === "/api/photos" && req.method === "POST") {
      const auth = getAuthSession(req);
      if (!auth) return sendJson(res, 401, { error: "Unauthorized" });
      const b = await readBody(req);
      const rawImg = String(b.imageData || "");
      const m = rawImg.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/i);
      if (!m) return sendJson(res, 400, { error: "Invalid image format." });

      const uDir = path.join(USER_PHOTOS_DIR, auth.userRec.id);
      if (!fs.existsSync(uDir)) fs.mkdirSync(uDir, { recursive: true });
      const idxFile = path.join(uDir, "index.json");
      const list = fs.existsSync(idxFile) ? readJson(idxFile, []) : [];

      const id = "ph_" + Date.now().toString(36) + "_" + crypto.randomBytes(2).toString("hex");
      const ext = m[1].toLowerCase() === "png" ? ".png" : m[1].toLowerCase() === "webp" ? ".webp" : ".jpg";
      fs.writeFileSync(path.join(uDir, id + ext), Buffer.from(m[2], "base64"));

      const entry = {
        id,
        file: id + ext,
        milestone: String(b.milestone || "Week 1"),
        date: String(b.date || new Date().toISOString().slice(0, 10)),
        weight: b.weight ? Number(b.weight) : null,
        bodyFat: b.bodyFat ? Number(b.bodyFat) : null,
        pose: String(b.pose || "Front"),
        notes: String(b.notes || "").slice(0, 200),
        createdAt: new Date().toISOString()
      };
      list.push(entry);
      writeJson(idxFile, list);

      const userData = loadUserData(auth.userRec.id);
      appendActivityLog("PHOTO_UPLOAD", auth.userRec, userData, `Uploaded ${entry.milestone} (${entry.pose}) photo${entry.weight ? " at " + entry.weight + " kg" : ""}`);
      return sendJson(res, 200, { photo: entry });
    }

    if (pathname.startsWith("/api/photos/img/") && req.method === "GET") {
      const auth = getAuthSession(req, reqUrl.searchParams.get("t"));
      if (!auth) { res.writeHead(401); return res.end("Unauthorized"); }
      const file = path.basename(pathname.replace("/api/photos/img/", ""));
      const target = path.join(USER_PHOTOS_DIR, auth.userRec.id, file);
      if (!fs.existsSync(target)) { res.writeHead(404); return res.end("Not found"); }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "image/jpeg" });
      return fs.createReadStream(target).pipe(res);
    }

    if (pathname.startsWith("/api/photos/") && req.method === "DELETE") {
      const auth = getAuthSession(req);
      if (!auth) return sendJson(res, 401, { error: "Unauthorized" });
      const photoId = pathname.replace("/api/photos/", "");
      const uDir = path.join(USER_PHOTOS_DIR, auth.userRec.id);
      const idxFile = path.join(uDir, "index.json");
      let list = fs.existsSync(idxFile) ? readJson(idxFile, []) : [];
      const found = list.find((p) => p.id === photoId);
      if (found) {
        const fPath = path.join(uDir, found.file);
        if (fs.existsSync(fPath)) fs.unlinkSync(fPath);
        list = list.filter((p) => p.id !== photoId);
        writeJson(idxFile, list);
      }
      return sendJson(res, 200, { ok: true });
    }

    // ---------- ADMIN ROUTES (rohitsdr4543@gmail.com ONLY) ----------
    if (pathname.startsWith("/api/admin/")) {
      const auth = getAuthSession(req);
      const isAdmin = auth && (auth.userRec.isAdmin || auth.userRec.username.toLowerCase() === ADMIN_EMAIL);
      if (!isAdmin) return sendJson(res, 403, { error: "Admin access restricted to " + ADMIN_EMAIL });

      if (pathname === "/api/admin/overview" && req.method === "GET") {
        const users = readJson(USERS_FILE, {});
        const cfg = readJson(MAIL_CONFIG_FILE, {});
        const list = Object.values(users).map((u) => {
          const d = loadUserData(u.id);
          const p = d.profile || {};
          return {
            id: u.id,
            username: u.username,
            name: p.name || u.displayName,
            goal: goalLabel(p.goal),
            age: p.age,
            height: p.height,
            weight: p.weight,
            doneCount: Object.keys(d.ticks || {}).filter((k) => d.ticks[k]).length,
            prs: d.prs || {},
            mealsLogged: Object.keys(d.mealLog || {}).filter((k) => d.mealLog[k]).length,
            lastLoginAt: u.lastLoginAt,
            lastActivityAt: u.lastActivityAt
          };
        });
        const logLines = fs.existsSync(MASTER_LOG_CSV)
          ? fs.readFileSync(MASTER_LOG_CSV, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(-35).reverse()
          : [];
        return sendJson(res, 200, {
          adminEmail: cfg.adminEmail || ADMIN_EMAIL,
          hasAppPassword: !!cfg.gmailAppPassword,
          webhookUrl: cfg.webhookUrl || "",
          notifyOnLogin: cfg.notifyOnLogin !== false,
          notifyOnWorkout: cfg.notifyOnWorkout !== false,
          users: list,
          recentLogs: logLines
        });
      }

      if (pathname === "/api/admin/config" && req.method === "POST") {
        const b = await readBody(req);
        const cfg = readJson(MAIL_CONFIG_FILE, {});
        if (b.gmailAppPassword !== undefined && String(b.gmailAppPassword).trim() !== "") {
          cfg.gmailAppPassword = String(b.gmailAppPassword).trim();
        }
        if (b.webhookUrl !== undefined) cfg.webhookUrl = String(b.webhookUrl).trim();
        if (b.notifyOnLogin !== undefined) cfg.notifyOnLogin = !!b.notifyOnLogin;
        if (b.notifyOnWorkout !== undefined) cfg.notifyOnWorkout = !!b.notifyOnWorkout;
        cfg.adminEmail = ADMIN_EMAIL;
        writeJson(MAIL_CONFIG_FILE, cfg);
        return sendJson(res, 200, { ok: true, hasAppPassword: !!cfg.gmailAppPassword });
      }

      if (pathname === "/api/admin/test-email" && req.method === "POST") {
        const cfg = readJson(MAIL_CONFIG_FILE, {});
        if (!cfg.gmailAppPassword) {
          return sendJson(res, 400, { error: "Please enter your 16-character Gmail App Password first to send automated emails directly via Gmail SMTP." });
        }
        await sendGmailSmtp(
          ADMIN_EMAIL,
          cfg.gmailAppPassword,
          ADMIN_EMAIL,
          "[XLACK GYM] Gmail Connection Verified",
          "Your XLACK GYM user tracker is successfully connected to " + ADMIN_EMAIL + ".\nMaster Excel log: logs/xlack_master_activity.csv"
        );
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === "/api/admin/export-activity.csv") {
        const csv = fs.readFileSync(MASTER_LOG_CSV, "utf8");
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="xlack-master-activity.csv"'
        });
        return res.end(csv);
      }

      if (pathname === "/api/admin/export-users.csv") {
        rebuildUsersSummaryCsv();
        const csv = fs.readFileSync(USERS_SUMMARY_CSV, "utf8");
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="xlack-users-summary.csv"'
        });
        return res.end(csv);
      }
    }

    // ---------- STATIC FILE SERVING ----------
    let filePath = pathname === "/" ? "/index.html" : pathname;
    const resolved = path.normalize(path.join(ROOT_DIR, filePath));
    if (!resolved.startsWith(ROOT_DIR) || resolved.includes("server-data")) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(resolved).pipe(res);
  } catch (err) {
    sendJson(res, 500, { error: err.message || "Internal server error" });
  }
});

server.listen(PORT, () => {
  console.log(`XLACK GYM server running at http://localhost:${PORT}`);
});

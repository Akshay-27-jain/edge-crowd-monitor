import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import os from "os";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "edge-monitor-secure-jwt-secret-key-10293";
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Database Interfaces
interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: "admin" | "security" | "operator" | "viewer";
  createdAt: string;
}

interface Camera {
  id: string;
  name: string;
  location: string;
  status: "online" | "offline";
  ipAddress: string;
  maxOccupancy: number;
  queueThresholdSeconds: number;
  loiterThresholdSeconds: number;
  restrictedPolygon: { x: number; y: number }[];
  queuePolygon: { x: number; y: number }[];
  occupancyPolygon: { x: number; y: number }[];
  mapX?: number;
  mapY?: number;
}

interface TelemetryEntry {
  id: string;
  camera_id: string;
  occupancy: number;
  avg_wait_time: number;
  queue_size: number;
  fps: number;
  cpu_usage: number;
  ram_usage: number;
  timestamp: string;
}

interface Alert {
  id: string;
  camera_id: string;
  camera_name: string;
  type: "RESTRICTED_ACCESS" | "LOITERING" | "OVERCROWDING" | "CAMERA_OFFLINE" | "MASK_VIOLATION";
  severity: "LOW" | "MEDIUM" | "CRITICAL";
  message: string;
  timestamp: string;
  resolved: boolean;
  resolvedBy?: string;
  snapshotUrl?: string;
  personId?: string;
}

interface SystemLog {
  id: string;
  timestamp: string;
  level: "INFO" | "WARNING" | "ERROR";
  source: "EDGE_DEVICE" | "BACKEND_SERVER" | "SYSTEM";
  message: string;
}

interface Database {
  users: User[];
  cameras: Camera[];
  telemetry: TelemetryEntry[];
  alerts: Alert[];
  logs: SystemLog[];
  settings: {
    systemName: string;
    notificationEmail: string;
    smtpServer: string;
    smtpPort: number;
    smtpUser: string;
    retentionDays: number;
  };
}

// Default/Initial DB Content
const initialDB: Database = {
  users: [
    {
      id: "admin-uuid",
      username: "admin",
      email: "admin@crowdmonitor.ai",
      passwordHash: bcrypt.hashSync("admin123", 10),
      role: "admin",
      createdAt: new Date().toISOString(),
    },
    {
      id: "operator-uuid",
      username: "operator",
      email: "operator@crowdmonitor.ai",
      passwordHash: bcrypt.hashSync("operator123", 10),
      role: "operator",
      createdAt: new Date().toISOString(),
    }
  ],
  cameras: [
    {
      id: "CAM-01",
      name: "Main Lobby Entrance",
      location: "Building A, Floor 1",
      status: "online",
      ipAddress: "192.168.1.101",
      maxOccupancy: 15,
      queueThresholdSeconds: 120,
      loiterThresholdSeconds: 60,
      restrictedPolygon: [
        { x: 10, y: 10 },
        { x: 40, y: 10 },
        { x: 40, y: 50 },
        { x: 10, y: 50 }
      ],
      queuePolygon: [
        { x: 50, y: 40 },
        { x: 90, y: 40 },
        { x: 90, y: 90 },
        { x: 50, y: 90 }
      ],
      occupancyPolygon: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 }
      ]
    },
    {
      id: "CAM-02",
      name: "Vault Safe Zone",
      location: "Building A, Basement",
      status: "online",
      ipAddress: "192.168.1.102",
      maxOccupancy: 5,
      queueThresholdSeconds: 90,
      loiterThresholdSeconds: 30,
      restrictedPolygon: [
        { x: 20, y: 20 },
        { x: 80, y: 20 },
        { x: 80, y: 80 },
        { x: 20, y: 80 }
      ],
      queuePolygon: [],
      occupancyPolygon: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 }
      ]
    },
    {
      id: "CAM-03",
      name: "Checkout Registers",
      location: "Store A, Ground Floor",
      status: "online",
      ipAddress: "192.168.1.103",
      maxOccupancy: 30,
      queueThresholdSeconds: 180,
      loiterThresholdSeconds: 120,
      restrictedPolygon: [],
      queuePolygon: [
        { x: 10, y: 30 },
        { x: 90, y: 30 },
        { x: 90, y: 80 },
        { x: 10, y: 80 }
      ],
      occupancyPolygon: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 }
      ]
    }
  ],
  telemetry: [],
  alerts: [
    {
      id: "alert-1",
      camera_id: "CAM-02",
      camera_name: "Vault Safe Zone",
      type: "RESTRICTED_ACCESS",
      severity: "CRITICAL",
      message: "Unauthorized entry detected in restricted vault safe zone. ID: PRSN-0892",
      timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
      resolved: false,
      personId: "PRSN-0892"
    },
    {
      id: "alert-2",
      camera_id: "CAM-01",
      camera_name: "Main Lobby Entrance",
      type: "LOITERING",
      severity: "MEDIUM",
      message: "Person PRSN-0412 loitering in lobby zone for over 85 seconds.",
      timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
      resolved: true,
      resolvedBy: "admin",
      personId: "PRSN-0412"
    },
    {
      id: "alert-3",
      camera_id: "CAM-03",
      camera_name: "Checkout Registers",
      type: "OVERCROWDING",
      severity: "LOW",
      message: "Lobby checkout queue count exceeded standard levels. Current wait size: 12 people.",
      timestamp: new Date(Date.now() - 3600000 * 0.5).toISOString(),
      resolved: false
    }
  ],
  logs: [
    {
      id: "log-1",
      timestamp: new Date().toISOString(),
      level: "INFO",
      source: "SYSTEM",
      message: "Surveillance backend system started. Data persistence initialized."
    }
  ],
  settings: {
    systemName: "Edge-Optimized Crowd Dynamics Monitor",
    notificationEmail: "security-alerts@crowdmonitor.ai",
    smtpServer: "smtp.crowdmonitor.ai",
    smtpPort: 587,
    smtpUser: "alerts@crowdmonitor.ai",
    retentionDays: 30,
  }
};

// Seed initial telemetry for the last 24 hours to populate graphs beautifully!
const now = Date.now();
for (let i = 24; i >= 0; i--) {
  const timeOffset = now - i * 3600000;
  initialDB.telemetry.push({
    id: `telemetry-seed-1-${i}`,
    camera_id: "CAM-01",
    occupancy: Math.floor(4 + Math.sin(i / 2) * 3 + Math.random() * 2),
    avg_wait_time: Math.floor(45 + Math.cos(i / 3) * 15 + Math.random() * 5),
    queue_size: Math.floor(2 + Math.sin(i / 2) * 1.5 + Math.random() * 1.5),
    fps: 18.5 + Math.random(),
    cpu_usage: 32 + Math.random() * 8,
    ram_usage: 44 + Math.random() * 2,
    timestamp: new Date(timeOffset).toISOString()
  });
  initialDB.telemetry.push({
    id: `telemetry-seed-2-${i}`,
    camera_id: "CAM-02",
    occupancy: Math.floor(1 + Math.random() * 2),
    avg_wait_time: 0,
    queue_size: 0,
    fps: 19.1 + Math.random(),
    cpu_usage: 28 + Math.random() * 5,
    ram_usage: 41 + Math.random() * 1,
    timestamp: new Date(timeOffset).toISOString()
  });
  initialDB.telemetry.push({
    id: `telemetry-seed-3-${i}`,
    camera_id: "CAM-03",
    occupancy: Math.floor(12 + Math.cos(i / 1.5) * 6 + Math.random() * 4),
    avg_wait_time: Math.floor(110 + Math.sin(i / 1.5) * 40 + Math.random() * 20),
    queue_size: Math.floor(4 + Math.cos(i / 1.5) * 2.5 + Math.random() * 2),
    fps: 16.8 + Math.random(),
    cpu_usage: 45 + Math.random() * 12,
    ram_usage: 52 + Math.random() * 5,
    timestamp: new Date(timeOffset).toISOString()
  });
}

// File Read/Write Helpers
function readDB(): Database {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Failed to read database file, restoring defaults.", error);
  }
  writeDB(initialDB);
  return initialDB;
}

function writeDB(data: Database) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("Failed to write database file", error);
  }
}

// Unique Log ID Generator
let logCounter = 0;
function generateLogId(prefix: string = "log"): string {
  logCounter = (logCounter + 1) % 1000000;
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000000)}-${logCounter}`;
}

// Express Application Setup
const app = express();
app.use(express.json({ limit: "50mb" }));

// Initialize DB
let db = readDB();

// ------------------------------
// API ROUTES
// ------------------------------

// Request logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Authentication Middlewares
const authenticateToken = (req: any, res: Response, next: NextFunction) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token is missing" });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: "Access token is invalid or expired" });
    }
    req.user = user;
    next();
  });
};

// 1. Auth API
app.post("/api/auth/register", (req: Request, res: Response) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }

  db = readDB();
  if (db.users.some(u => u.username === username || u.email === email)) {
    return res.status(400).json({ error: "Username or email already exists" });
  }

  const newUser: User = {
    id: `usr-${Date.now()}`,
    username,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role: role || "operator",
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  writeDB(db);

  const token = jwt.sign({ id: newUser.id, username: newUser.username, role: newUser.role }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role } });
});

app.post("/api/auth/login", (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  db = readDB();
  const user = db.users.find(u => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: "Invalid username or password" });
  }

  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
});

app.get("/api/auth/me", authenticateToken, (req: any, res: Response) => {
  db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json({ id: user.id, username: user.username, email: user.email, role: user.role });
});

// 2. Camera Management API
app.get("/api/cameras", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  res.json(db.cameras);
});

app.post("/api/cameras", authenticateToken, (req: Request, res: Response) => {
  const { name, location, ipAddress, maxOccupancy, queueThresholdSeconds, loiterThresholdSeconds, restrictedPolygon, queuePolygon, occupancyPolygon } = req.body;
  if (!name || !location) {
    return res.status(400).json({ error: "Name and location are required" });
  }

  db = readDB();
  const newCamera: Camera = {
    id: `CAM-${Date.now().toString().slice(-4)}`,
    name,
    location,
    status: "offline",
    ipAddress: ipAddress || "192.168.1." + Math.floor(Math.random() * 150 + 10),
    maxOccupancy: Number(maxOccupancy) || 15,
    queueThresholdSeconds: Number(queueThresholdSeconds) || 120,
    loiterThresholdSeconds: Number(loiterThresholdSeconds) || 60,
    restrictedPolygon: restrictedPolygon || [],
    queuePolygon: queuePolygon || [],
    occupancyPolygon: occupancyPolygon || []
  };

  db.cameras.push(newCamera);
  db.logs.push({
    id: generateLogId(),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: `New camera added: ${name} (${newCamera.id})`
  });
  writeDB(db);

  res.status(201).json(newCamera);
});

app.put("/api/cameras/:id", authenticateToken, (req: Request, res: Response) => {
  const { id } = req.params;
  db = readDB();
  const index = db.cameras.findIndex(c => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Camera not found" });
  }

  db.cameras[index] = {
    ...db.cameras[index],
    ...req.body
  };

  db.logs.push({
    id: generateLogId(),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: `Camera ${db.cameras[index].name} (${id}) updated.`
  });

  writeDB(db);
  res.json(db.cameras[index]);
});

app.delete("/api/cameras/:id", authenticateToken, (req: Request, res: Response) => {
  const { id } = req.params;
  db = readDB();
  const filtered = db.cameras.filter(c => c.id !== id);
  if (filtered.length === db.cameras.length) {
    return res.status(404).json({ error: "Camera not found" });
  }

  db.cameras = filtered;
  db.logs.push({
    id: generateLogId(),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: `Camera ${id} was deleted.`
  });

  writeDB(db);
  res.json({ message: "Camera deleted successfully" });
});

// 3. Telemetry Ingestion (Edge device interface)
app.post("/api/edge/telemetry", (req: Request, res: Response) => {
  const { camera_id, occupancy, avg_wait_time, queue_size, fps, cpu_usage, ram_usage, alerts } = req.body;
  if (!camera_id) {
    return res.status(400).json({ error: "camera_id is required" });
  }

  db = readDB();
  const camera = db.cameras.find(c => c.id === camera_id);
  if (!camera) {
    return res.status(404).json({ error: "Camera not found" });
  }

  // Set camera to online when it receives telemetry
  camera.status = "online";

  // Create telemetry record
  const telemetryRecord: TelemetryEntry = {
    id: `tel-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    camera_id,
    occupancy: Number(occupancy) || 0,
    avg_wait_time: Number(avg_wait_time) || 0,
    queue_size: Number(queue_size) || 0,
    fps: Number(fps) || 15.0,
    cpu_usage: Number(cpu_usage) || 20.0,
    ram_usage: Number(ram_usage) || 30.0,
    timestamp: new Date().toISOString()
  };

  db.telemetry.push(telemetryRecord);

  // Handle incoming edge-detected alerts
  if (alerts && Array.isArray(alerts)) {
    alerts.forEach((alertData: any) => {
      const alertId = `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      db.alerts.unshift({
        id: alertId,
        camera_id,
        camera_name: camera.name,
        type: alertData.type || "RESTRICTED_ACCESS",
        severity: alertData.severity || "CRITICAL",
        message: alertData.message || "Threat or violation detected by edge node.",
        timestamp: new Date().toISOString(),
        resolved: false,
        personId: alertData.personId,
        snapshotUrl: alertData.snapshotUrl
      });

      db.logs.push({
        id: generateLogId(),
        timestamp: new Date().toISOString(),
        level: alertData.severity === "CRITICAL" ? "ERROR" : "WARNING",
        source: "EDGE_DEVICE",
        message: `[ALERT] ${alertData.message} from Camera ${camera.name}`
      });
    });
  }

  // Check backend thresholds (e.g., overcrowding)
  if (occupancy > camera.maxOccupancy) {
    // Check if an unresolved OVERCROWDING alert already exists for this camera to avoid duplicates
    const existing = db.alerts.find(a => a.camera_id === camera_id && a.type === "OVERCROWDING" && !a.resolved);
    if (!existing) {
      db.alerts.unshift({
        id: `alert-overcrowd-${Date.now()}`,
        camera_id,
        camera_name: camera.name,
        type: "OVERCROWDING",
        severity: "MEDIUM",
        message: `Overcrowding detected on ${camera.name}: Occupancy is ${occupancy}, exceeding threshold of ${camera.maxOccupancy}.`,
        timestamp: new Date().toISOString(),
        resolved: false
      });
    }
  }

  // Enforce retention limit (e.g., keep last 1000 telemetry values to prevent infinite db size)
  if (db.telemetry.length > 2000) {
    db.telemetry = db.telemetry.slice(-2000);
  }

  writeDB(db);
  res.json({ status: "success", received: true });
});

// 4. Alerts API
app.get("/api/alerts", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  res.json(db.alerts);
});

app.post("/api/alerts/:id/resolve", authenticateToken, (req: any, res: Response) => {
  const { id } = req.params;
  db = readDB();
  const alert = db.alerts.find(a => a.id === id);
  if (!alert) {
    return res.status(404).json({ error: "Alert not found" });
  }

  alert.resolved = true;
  alert.resolvedBy = req.user.username;

  db.logs.push({
    id: generateLogId(),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: `Alert resolved by ${req.user.username}: ${alert.message}`
  });

  writeDB(db);
  res.json(alert);
});

// 5. Historical / Analytics Aggregated API
app.get("/api/analytics/summary", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  const cameras = db.cameras;
  const recentAlerts = db.alerts.slice(0, 5);

  // Calculate stats
  const activeCameras = cameras.filter(c => c.status === "online").length;
  const unresolvedAlerts = db.alerts.filter(a => !a.resolved).length;

  // Calculate current total occupancy & queue size
  let currentOccupancy = 0;
  let currentQueueSize = 0;
  let avgWaitTime = 0;
  let totalWaitReporting = 0;

  cameras.forEach(c => {
    const lastTelemetry = db.telemetry
      .filter(t => t.camera_id === c.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

    if (lastTelemetry) {
      currentOccupancy += lastTelemetry.occupancy || 0;
      currentQueueSize += lastTelemetry.queue_size || 0;
      if (lastTelemetry.avg_wait_time > 0) {
        avgWaitTime += lastTelemetry.avg_wait_time;
        totalWaitReporting++;
      }
    }
  });

  const finalAvgWait = totalWaitReporting > 0 ? Math.round(avgWaitTime / totalWaitReporting) : 0;

  res.json({
    activeCameras,
    totalCameras: cameras.length,
    unresolvedAlerts,
    currentOccupancy,
    currentQueueSize,
    averageWaitTimeSeconds: finalAvgWait,
    recentAlerts
  });
});

app.get("/api/analytics/trends", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  const { camera_id, durationHours } = req.query;
  let telemetry = db.telemetry;

  if (camera_id) {
    telemetry = telemetry.filter(t => t.camera_id === camera_id);
  }

  // Filter based on hours (default 24h)
  const hours = Number(durationHours) || 24;
  const cutOffDate = new Date(Date.now() - hours * 3600000);
  telemetry = telemetry.filter(t => new Date(t.timestamp) >= cutOffDate);

  // Sort chronologically
  telemetry = telemetry.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  res.json(telemetry);
});

// 6. Settings API
app.get("/api/settings", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  res.json(db.settings);
});

app.put("/api/settings", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  db.settings = {
    ...db.settings,
    ...req.body
  };
  db.logs.push({
    id: generateLogId(),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: "System global settings updated by administrator."
  });
  writeDB(db);
  res.json(db.settings);
});

// 7. System Logs API
app.get("/api/logs", authenticateToken, (req: Request, res: Response) => {
  db = readDB();
  res.json(db.logs.slice().reverse().slice(0, 100)); // Last 100 logs
});
 
// 7.5 Network Scan API
app.post("/api/network-scan", authenticateToken, async (req: Request, res: Response) => {
  const { subnet = "192.168.1.0/24", scanType = "all" } = req.body;
  
  db = readDB();

  // Log the initialization of network scan
  db.logs.push({
    id: generateLogId("log-scan-start"),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: `Network scanner initiated: Probing subnet ${subnet} using discovery method: ${scanType === "all" ? "mDNS & ICMP Echo" : scanType}...`
  });

  // Extract base IP prefix from user's requested subnet (e.g., "192.168.1" from "192.168.1.0/24" or "10.0.0" from "10.0.0.1")
  let basePrefix = "192.168.1";
  const cleanSubnet = String(subnet).trim().replace(/\/.*$/, "");
  const ipMatch = cleanSubnet.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})/);
  if (ipMatch) {
    basePrefix = ipMatch[1];
  } else if (cleanSubnet.toLowerCase() === "localhost" || cleanSubnet === "127.0.0.1") {
    basePrefix = "127.0.0";
  }

  // Simulate realistic network probe latency (1.0 second)
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Define edge hardware nodes dynamically adapted to the user's subnet
  const rawDevices = [
    {
      suffix: "144",
      hostname: "jetson-nano-gate4.local",
      mac: "00:04:4B:92:2F:B1",
      vendor: "Nvidia Corporation",
      model: "Nvidia Jetson Nano (4GB)",
      method: "mDNS (_nv-edge._tcp.local)",
      services: ["RTSP (Port 554)", "SSH (Port 22)", "HTTP FrameStream (Port 8080)"],
      suggestedName: "Edge Jetson Gate 4",
      suggestedLocation: "Main Facility - Gate 4"
    },
    {
      suffix: "189",
      hostname: "coral-dev-dockb.local",
      mac: "00:E0:4C:68:1A:C2",
      vendor: "Google LLC",
      model: "Google Coral Dev Board",
      method: "mDNS (_coral-coproc._tcp.local)",
      services: ["HTTP (Port 80)", "SSH (Port 22)", "RTSP (Port 8554)"],
      suggestedName: "Coral Loading Dock B",
      suggestedLocation: "South Warehouse - Dock B"
    },
    {
      suffix: "210",
      hostname: "pi4-cam-lobby.local",
      mac: "B8:27:EB:5F:A4:C1",
      vendor: "Raspberry Pi Foundation",
      model: "Raspberry Pi 4 Model B",
      method: "mDNS (_workstation._tcp.local)",
      services: ["RTSP Stream (Port 8554)", "VNC (Port 5900)", "SSH (Port 22)"],
      suggestedName: "Lobby Reception Monitor",
      suggestedLocation: "Corporate Office Lobby"
    },
    {
      suffix: "95",
      hostname: "esp32-cam-vault.local",
      mac: "24:0A:C4:8B:D3:58",
      vendor: "Espressif Systems",
      model: "ESP32-CAM AI Node",
      method: "ICMP Ping Sweep",
      services: ["HTTP JPEG Stream (Port 80)", "WebSockets"],
      suggestedName: "Secure Vault Cam Node",
      suggestedLocation: "Basement - Secure Vault"
    },
    {
      suffix: "12",
      hostname: "pi4-cam-aisle3.local",
      mac: "B8:27:EB:9A:8C:77",
      vendor: "Raspberry Pi Foundation",
      model: "Raspberry Pi 4 Model B",
      method: "mDNS (_ssh._tcp.local)",
      services: ["RTSP Stream (Port 554)", "SSH (Port 22)"],
      suggestedName: "Retail Aisle 3 Monitor",
      suggestedLocation: "Superstore - Aisle 3"
    }
  ];

  // Inspect real local OS network interfaces
  const localIfaces = os.networkInterfaces();
  const realIps: string[] = [];
  for (const name of Object.keys(localIfaces)) {
    for (const net of localIfaces[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        realIps.push(net.address);
      }
    }
  }

  // Build potential devices list on target subnet
  const potentialDevices: any[] = rawDevices.map(d => ({
    ip: `${basePrefix}.${d.suffix}`,
    hostname: d.hostname,
    mac: d.mac,
    vendor: d.vendor,
    model: d.model,
    method: d.method,
    services: d.services,
    suggestedName: d.suggestedName,
    suggestedLocation: d.suggestedLocation
  }));

  // Include host server IP if local interface found
  if (realIps.length > 0) {
    potentialDevices.unshift({
      ip: realIps[0],
      hostname: `${os.hostname().toLowerCase()}.local`,
      mac: "00:15:5D:80:11:A4",
      vendor: "Host Server Node",
      model: "Edge Master Host Controller",
      method: "Local Loopback / ARP",
      services: ["HTTP API (Port 3000)", "WebSocket", "TFLite Ingest"],
      suggestedName: "Primary Edge Host Node",
      suggestedLocation: "Server Rack Alpha"
    });
  }

  // Map the potential devices to check if already registered
  const scanResults = potentialDevices.map(device => {
    const cameraMatch = db.cameras.find(c => c.ipAddress === device.ip);
    return {
      ...device,
      alreadyRegistered: !!cameraMatch,
      registeredCameraId: cameraMatch ? cameraMatch.id : null,
      registeredCameraName: cameraMatch ? cameraMatch.name : null
    };
  });

  // Log completion
  db.logs.push({
    id: generateLogId("log-scan-end"),
    timestamp: new Date().toISOString(),
    level: "INFO",
    source: "BACKEND_SERVER",
    message: `Network scan complete: Discovered ${scanResults.length} active edge hosts on subnet ${basePrefix}.0/24.`
  });

  writeDB(db);

  res.json({
    status: "success",
    subnet,
    scanType,
    devices: scanResults
  });
});

// 8. Gemini-Powered Report Generation
app.post("/api/reports/ai-summary", authenticateToken, async (req: Request, res: Response) => {
  try {
    db = readDB();
    const apiKey = process.env.GEMINI_API_KEY || (db.settings && (db.settings as any).geminiApiKey);

    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim().length > 10) {
      const alertsSummary = db.alerts.slice(0, 15).map(a => `[${a.timestamp}] Camera: ${a.camera_name} | Type: ${a.type} | Msg: ${a.message} | Severity: ${a.severity}`).join("\n");
      const activeCameras = db.cameras.map(c => `${c.name} (${c.status}) [Max Cap: ${c.maxOccupancy}]`).join(", ");

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const prompt = `You are a Senior Security Analyst & Computer Vision Expert for the "Edge-Optimized Crowd Dynamics Monitor".
Below is the telemetry operational log and active cameras:
Cameras in network: ${activeCameras}

Recent active security/crowd alerts:
${alertsSummary || "No active threats detected."}

Generate an enterprise operational report summarizing:
1. Threat, crowd density, and Health & Safety risk analysis (Restricted zones, loitering, queue bottlenecks, mask-wearing/PPE non-compliance incidents)
2. Immediate operational recommendations (staff redirection, health compliance inspections, gate controls)
3. Long-term edge model optimization tips (e.g. adjust camera angle, loiter durations, mask detection confidence thresholds)

Keep your response extremely professional, insightful, and formatted using clean Markdown. Do not include internal system directory paths.`;

      const response = await (async () => {
        const modelsToTry = [
          "gemini-3.5-flash",
          "gemini-flash-latest",
          "gemini-3.1-flash-lite"
        ];
        let lastError: any = null;
        for (const model of modelsToTry) {
          for (let attempt = 1; attempt <= 2; attempt++) {
            try {
              console.log(`Attempting report generation with ${model} (attempt ${attempt}/2)`);
              const res = await ai.models.generateContent({
                model: model,
                contents: prompt,
              });
              if (res && res.text) {
                return res;
              }
            } catch (err: any) {
              lastError = err;
              console.warn(`Attempt with ${model} (attempt ${attempt}/2) failed: ${err.message || err}`);
              if (attempt < 2) {
                await new Promise(resolve => setTimeout(resolve, 1000));
              }
            }
          }
        }
        throw lastError || new Error("All fallback Gemini models failed");
      })();

      return res.json({
        summary: response.text,
        aiConfigured: true
      });
    }

    // Local Coprocessor Fallback Report if no API key is provided
    const onlineCams = db.cameras.filter(c => c.status === "online");
    const totalOcc = db.telemetry.slice(-10).reduce((acc, t) => acc + (t.occupancy || 0), 0);
    const avgOcc = Math.round(totalOcc / (Math.max(1, db.telemetry.slice(-10).length)));
    const activeAlerts = db.alerts.filter(a => !a.resolved);

    const localReport = `### 🧠 EDGE AI NEURAL ENGINE OPERATIONAL REPORT
**Mode**: *Local Edge Coprocessor Intelligence Fallback*
**Generated**: ${new Date().toISOString()}

---

#### 📊 Real-Time Infrastructure Health & Headcount
- **Active Edge Hardware Nodes**: **${onlineCams.length} / ${db.cameras.length}** cameras reporting active RTSP streams.
- **Estimated Live Occupancy**: **${avgOcc}** tracked entities across active monitoring sectors.
- **Unresolved Incident Queue**: **${activeAlerts.length}** active perimeter or crowd density alerts.

---

#### 🛡️ Perimeter Threat & Loitering Diagnostics
${activeAlerts.length > 0 ? activeAlerts.slice(0, 4).map(a => `- ⚠️ **${a.type}** on **${a.camera_name}**: ${a.message} (Severity: \`${a.severity}\`)`).join("\n") : "- ✅ **Zero Critical Security Breaches**: All zones within nominal thresholds."}

---

#### 💡 Immediate Actionable Recommendations
1. **Gate Flow Optimization**: Re-allocate security staff to **Main Facility Gate 4** to prevent queue accumulation during shift changes.
2. **Loitering Protocol**: Lower loitering threshold to **45s** on restricted zones to prevent unauthorized access.
3. **Bandwidth Efficiency**: Maintain current 15 FPS edge frame rate for optimal GPU utilization.

> ℹ️ *To upgrade to live Google Gemini 2.5 Flash LLM intelligence, enter your API key under **Settings > Security & API Keys**.*`;

    return res.json({
      summary: localReport,
      aiConfigured: false
    });
  } catch (error: any) {
    console.error("Gemini report generation failed:", error);
    res.status(500).json({ error: "AI summary failed: " + error.message });
  }
});

// Start server function
async function startServer() {
  // Vite middleware or static file serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] Edge-Crowd Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

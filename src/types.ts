export interface User {
  id: string;
  username: string;
  email: string;
  role: "admin" | "security" | "operator" | "viewer";
}

export interface Camera {
  id: string;
  name: string;
  location: string;
  status: "online" | "offline";
  ipAddress: string;
  maxOccupancy: number;
  queueThresholdSeconds: number;
  loiterThresholdSeconds: number;
  restrictedPolygon?: { x: number; y: number }[];
  queuePolygon?: { x: number; y: number }[];
  occupancyPolygon?: { x: number; y: number }[];
  mapX?: number;
  mapY?: number;
}

export interface TelemetryEntry {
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

export interface Alert {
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

export interface SystemLog {
  id: string;
  timestamp: string;
  level: "INFO" | "WARNING" | "ERROR";
  source: "EDGE_DEVICE" | "BACKEND_SERVER" | "SYSTEM";
  message: string;
}

export interface SystemSettings {
  systemName: string;
  notificationEmail: string;
  smtpServer: string;
  smtpPort: number;
  smtpUser: string;
  retentionDays: number;
  geminiApiKey?: string;
}

export interface CapturedSnapshot {
  id: string;
  cameraId: string;
  cameraName: string;
  dataUrl: string;
  timestamp: string;
  resolution: string;
  activePeopleCount: number;
  maskViolationsCount: number;
}

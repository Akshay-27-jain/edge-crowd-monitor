import React, { Component, useState, useEffect, useRef } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  LineChart,
  Line
} from "recharts";
import {
  Users,
  AlertTriangle,
  Clock,
  Activity,
  Cpu,
  Video,
  Settings as SettingsIcon,
  ShieldAlert,
  FileText,
  Terminal,
  LogOut,
  Plus,
  Trash2,
  CheckCircle,
  Play,
  Pause,
  RefreshCw,
  Search,
  Database,
  Camera as CameraIcon,
  User as UserIcon,
  Lock,
  Mail,
  Zap,
  Check,
  ChevronRight,
  Sun,
  Moon,
  Smartphone,
  Map,
  MapPin,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  X,
  Sparkles,
  Volume2,
  VolumeX,
  ShieldCheck,
  Radio,
  Sliders,
  Shield,
  Grid
} from "lucide-react";
import { User, Camera, TelemetryEntry, Alert, SystemLog, SystemSettings, CapturedSnapshot } from "./types";
import FacilityOverview from "./components/FacilityOverview";
import { playUiSound } from "./utils/sound";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// React Error Boundary for Zero-Crash Component Resilience
class TelemetryErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("HUD Telemetry Error Caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060608] text-zinc-100 flex flex-col items-center justify-center p-6 font-mono">
          <div className="max-w-md w-full cyber-card p-8 border border-rose-500/40 glow-border-rose space-y-4 text-center animate-fade-in-up">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-500 animate-pulse">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-rose-400">
              [MODULE TELEMETRY RESET REQUIRED]
            </h3>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              A temporary interface exception occurred inside the telemetry rendering engine. The core system remains secure.
            </p>
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 text-[10px] text-rose-300 text-left font-mono truncate">
              {this.state.error?.toString() || "Unknown Telemetry Excursion"}
            </div>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="w-full py-2.5 btn-primary-glow text-white text-xs font-bold font-mono rounded-xl cursor-pointer"
            >
              RESTART MODULE INTERFACE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Interactive Matrix Digital Rain Canvas Background
const MatrixRainCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const chars = "0110010101010110101010101010101001010101010100101010100101010101010010101010101010101001010101010101010101";
    const fontSize = 12;
    const columns = Math.floor(width / fontSize);
    const drops: number[] = Array(columns).fill(1);

    const draw = () => {
      ctx.fillStyle = "rgba(4, 4, 6, 0.08)";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#10b981";
      ctx.font = `${fontSize}px var(--font-mono, monospace)`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        ctx.fillText(text, x, y);

        if (y > height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animId);
    };
  }, []);

  return <canvas ref={canvasRef} className="matrix-canvas-bg" />;
};

export default function App() {
  // Authentication State
  const [token, setToken] = useState<string | null>(localStorage.getItem("edge_token"));
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<"login" | "register">("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Core Data State
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [trends, setTrends] = useState<TelemetryEntry[]>([]);
  const [summaryStats, setSummaryStats] = useState({
    activeCameras: 0,
    totalCameras: 0,
    unresolvedAlerts: 0,
    currentOccupancy: 0,
    currentQueueSize: 0,
    averageWaitTimeSeconds: 0
  });

  // UI Navigation State with persistent retention
  const [currentTab, setCurrentTab] = useState<
    "dashboard" | "simulator" | "cameras" | "alerts" | "reports" | "health" | "settings" | "overview"
  >(() => {
    const saved = localStorage.getItem("edge_active_tab");
    return (saved as any) || "dashboard";
  });

  useEffect(() => {
    localStorage.setItem("edge_active_tab", currentTab);
  }, [currentTab]);
  const [themeMode, setThemeMode] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("edge_theme");
    return saved === "light" ? "light" : "dark";
  });
  const [apiStatus, setApiStatus] = useState<"online" | "connecting" | "offline">("connecting");
  const [tickerAlerts, setTickerAlerts] = useState<Alert[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [logFilterQuery, setLogFilterQuery] = useState("");
  const [serverTime, setServerTime] = useState(new Date());

  // Health & Safety Compliance states (TFLite Mask Compliance Monitoring)
  const [enableMaskCompliance, setEnableMaskCompliance] = useState<boolean>(true);
  const [maskComplianceTarget, setMaskComplianceTarget] = useState<number>(80);
  const [alertOnNonCompliance, setAlertOnNonCompliance] = useState<boolean>(true);

  // Simulated Edge Device Parameters
  const [selectedSimCameraId, setSelectedSimCameraId] = useState<string>("CAM-01");
  const [isSimulatorRunning, setIsSimulatorRunning] = useState<boolean>(true);
  const [simulatorSpeed, setSimulatorSpeed] = useState<number>(1);
  const [spawnIntensity, setSpawnIntensity] = useState<number>(5); // 1-10 slider
  const [simDrawMode, setSimDrawMode] = useState<"none" | "restricted" | "queue" | "occupancy">("none");
  const [simTempPoly, setSimTempPoly] = useState<{ x: number; y: number }[]>([]);

  // Captured High-Res Snapshots State
  const [snapshots, setSnapshots] = useState<CapturedSnapshot[]>([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<CapturedSnapshot | null>(null);
  const [shutterEffect, setShutterEffect] = useState<boolean>(false);

  // AI operational report state
  const [aiReportText, setAiReportText] = useState<string>("");
  const [aiReportLoading, setAiReportLoading] = useState<boolean>(false);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);

  // New Camera Form State
  const [newCamName, setNewCamName] = useState("");
  const [newCamLocation, setNewCamLocation] = useState("");
  const [newCamIpAddress, setNewCamIpAddress] = useState("");
  const [newCamMaxOcc, setNewCamMaxOcc] = useState(15);
  const [newCamLoiter, setNewCamLoiter] = useState(60);
  const [newCamWait, setNewCamWait] = useState(120);

  // Network Scanner State
  const [scanSubnet, setScanSubnet] = useState("192.168.1.0/24");
  const [scanType, setScanType] = useState("all");
  const [isScanning, setIsScanning] = useState(false);
  const [scannedDevices, setScannedDevices] = useState<any[]>([]);
  const [scanError, setScanError] = useState("");
  const [scanSuccessMessage, setScanSuccessMessage] = useState("");

  // AI Command Center UI State Extensions
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState<boolean>(false);
  const [aiAssistantPrompt, setAiAssistantPrompt] = useState<string>("");
  const [aiAssistantResponses, setAiAssistantResponses] = useState<{role: 'user' | 'assistant', text: string}[]>([]);
  const [aiAssistantLoading, setAiAssistantLoading] = useState<boolean>(false);
  const [activeSettingsSection, setActiveSettingsSection] = useState<"general" | "ai" | "email" | "database" | "security" | "notifications" | "users" | "api">("general");
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [globalSearchFocused, setGlobalSearchFocused] = useState<boolean>(false);
  const [bootLogs, setBootLogs] = useState<string[]>([
    "[BOOT] Initializing local Edge Vision Core v2.14..."
  ]);

  // Interactive HUD Sound & Interactive Modal Extensions
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [emergencyLockdown, setEmergencyLockdown] = useState<boolean>(false);
  const [cctvModalCamera, setCctvModalCamera] = useState<Camera | null>(null);
  const [cctvFilterMode, setCctvFilterMode] = useState<"normal" | "nightvision" | "thermal">("normal");

  // Sync theme to document root for global styles
  useEffect(() => {
    document.documentElement.classList.toggle("light", themeMode === "light");
    document.documentElement.classList.toggle("dark", themeMode === "dark");
    localStorage.setItem("edge_theme", themeMode);
  }, [themeMode]);

  const toggleTheme = () => setThemeMode(prev => prev === "dark" ? "light" : "dark");

  // Live operational clock in header
  useEffect(() => {
    const timer = setInterval(() => setServerTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Simulated Login Page boot logs ticker
  useEffect(() => {
    if (currentUser) return;
    const items = [
      "[OK] Hardware Check: ARM Neon Extension active.",
      "[OK] Neural Core GPU delegate mapped successfully.",
      "[OK] Socket link configured on central port 3000.",
      "[WARN] SSL certificate bypass enabled for dev mode.",
      "[INFO] Awaiting operator cryptokey verification...",
      "[INFO] Active model: TFLite Crowd Density Classifier.",
      "[INFO] IPC shared memory channel allocation status: 100% OK",
      "[OK] Gstreamer media pipeline verified.",
      "[INFO] Subnet listener active: listening on 192.168.1.0/24",
      "[INFO] System database: sqlite3 connected.",
      "[OK] Central telemetry sync loop: 8000ms heartbeat active."
    ];
    let counter = 0;
    const interval = setInterval(() => {
      if (counter < items.length) {
        setBootLogs(prev => [...prev, items[counter]]);
        counter++;
      } else {
        // Reset or loop log buffer to avoid overflow
        setBootLogs(["[BOOT] Initializing local Edge Vision Core v2.14..."]);
        counter = 0;
      }
    }, 1200);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Fetch current user details if token exists
  useEffect(() => {
    if (token) {
      localStorage.setItem("edge_token", token);
      fetchCurrentUser();
    } else {
      localStorage.removeItem("edge_token");
      setCurrentUser(null);
    }
  }, [token]);

  // Periodic polling for alerts, logs, and cameras
  useEffect(() => {
    if (!currentUser) return;

    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        
        // Parallel requests to minimize loading lags
        const [cRes, aRes, sRes, lRes] = await Promise.all([
          fetch("/api/cameras", { headers }),
          fetch("/api/alerts", { headers }),
          fetch("/api/analytics/summary", { headers }),
          fetch("/api/logs", { headers })
        ]);

        if (cRes.status === 401 || aRes.status === 401) {
          handleLogout();
          return;
        }

        const camerasData = await cRes.json();
        const alertsData = await aRes.json();
        const summaryData = await sRes.json();
        const logsData = await lRes.json();

        setCameras(camerasData);
        setAlerts(alertsData);
        setSummaryStats(summaryData);
        setLogs(logsData);
        setApiStatus("online");

        // Set active loitering/restricted alerts in a rolling notification ticker
        const active = alertsData.filter((a: Alert) => !a.resolved);
        setTickerAlerts(active.slice(0, 3));
      } catch (err) {
        console.error("Failed to connect to full-stack API server.", err);
        setApiStatus("offline");
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [currentUser, token]);

  // Fetch trends separately based on selected tab or filter
  useEffect(() => {
    if (!currentUser) return;
    const fetchTrends = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await fetch("/api/analytics/trends", { headers });
        if (res.ok) {
          const data = await res.json();
          setTrends(data);
        }
      } catch (err) {
        console.error("Trends retrieval failed.", err);
      }
    };
    fetchTrends();
    const interval = setInterval(fetchTrends, 8000);
    return () => clearInterval(interval);
  }, [currentUser, token]);

  // Fetch system settings
  useEffect(() => {
    if (!currentUser) return;
    fetch("/api/settings", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setSettings(data))
      .catch(err => console.error("Settings load failed.", err));
  }, [currentUser, token]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const user = await res.json();
        setCurrentUser(user);
        setApiStatus("online");
      } else {
        handleLogout();
      }
    } catch (err) {
      console.error("User fetch failed.", err);
      setApiStatus("offline");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: authUsername, password: authPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
      } else {
        setAuthError(data.error || "Login failed");
      }
    } catch (err) {
      setAuthError("Failed to connect to server. Try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: authUsername,
          email: authEmail,
          password: authPassword,
          role: "operator"
        })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setCurrentUser(data.user);
      } else {
        setAuthError(data.error || "Registration failed");
      }
    } catch (err) {
      setAuthError("Failed to connect to server. Try again.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem("edge_token");
  };

  const handleResolveAlert = async (id: string) => {
    try {
      const res = await fetch(`/api/alerts/${id}/resolve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setAlerts(prev => prev.map(a => (a.id === id ? { ...a, resolved: true, resolvedBy: currentUser?.username } : a)));
      }
    } catch (err) {
      console.error("Failed to resolve alert", err);
    }
  };

  const handleCreateCamera = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCamName || !newCamLocation) return;
    try {
      const res = await fetch("/api/cameras", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newCamName,
          location: newCamLocation,
          ipAddress: newCamIpAddress || undefined,
          maxOccupancy: Number(newCamMaxOcc),
          loiterThresholdSeconds: Number(newCamLoiter),
          queueThresholdSeconds: Number(newCamWait)
        })
      });
      if (res.ok) {
        const cam = await res.json();
        setCameras(prev => [...prev, cam]);
        setNewCamName("");
        setNewCamLocation("");
        setNewCamIpAddress("");
        setNewCamMaxOcc(15);
        setNewCamLoiter(60);
        setNewCamWait(120);
      }
    } catch (err) {
      console.error("Camera creation failed", err);
    }
  };

  const handleUpdateCameraCoordinates = async (cameraId: string, x: number, y: number) => {
    try {
      const res = await fetch(`/api/cameras/${cameraId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mapX: x,
          mapY: y
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setCameras(prev => prev.map(c => c.id === cameraId ? updated : c));
      }
    } catch (err) {
      console.error("Coordinate update failed", err);
    }
  };

  const handleNetworkScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsScanning(true);
    setScanError("");
    setScanSuccessMessage("");
    try {
      const res = await fetch("/api/network-scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subnet: scanSubnet,
          scanType: scanType
        })
      });
      if (res.ok) {
        const data = await res.json();
        const devices = data.devices || [];
        setScannedDevices(devices);
        setScanSuccessMessage(`[SCAN COMPLETE] Discovered ${devices.length} active local edge devices on subnet ${data.subnet || scanSubnet}.`);
        
        // Smooth scroll down to results table
        setTimeout(() => {
          const resultsElem = document.getElementById("subnet-scan-results");
          if (resultsElem) {
            resultsElem.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 150);
      } else {
        const errData = await res.json();
        setScanError(errData.error || "Network scanning failed. Check server log.");
      }
    } catch (err) {
      setScanError("Failed to establish socket connection to network scanner.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleDeleteCamera = async (id: string) => {
    if (!confirm("Are you sure you want to delete this camera node? Edge processing telemetry for this Cam ID will be discarded.")) return;
    try {
      const res = await fetch(`/api/cameras/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setCameras(prev => prev.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error("Camera deletion failed", err);
    }
  };

  const handleUpdateSettings = async (updated: Partial<SystemSettings>) => {
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (err) {
      console.error("Failed to update settings", err);
    }
  };

  // Generate AI reports using Gemini 3.5 Flash
  const handleGenerateAIReport = async () => {
    setAiReportLoading(true);
    setAiReportText("");
    try {
      const res = await fetch("/api/reports/ai-summary", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAiReportText(data.summary);
        setAiConfigured(data.aiConfigured !== false);
      } else {
        setAiReportText("AI summary generation failed. Confirm connection.");
      }
    } catch (err) {
      setAiReportText("Backend system is currently unavailable.");
    } finally {
      setAiReportLoading(false);
    }
  };

  // AI Coprocessor general query handler
  const handleQueryAiAssistant = async () => {
    if (!aiAssistantPrompt.trim()) return;
    setAiAssistantLoading(true);
    const newResponses = [...aiAssistantResponses, { role: "user" as const, text: aiAssistantPrompt }];
    setAiAssistantResponses(newResponses);
    const queryText = aiAssistantPrompt;
    setAiAssistantPrompt("");

    try {
      const headers = { 
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}` 
      };
      const res = await fetch("/api/reports/ai-summary", {
        method: "POST",
        headers
      });
      if (res.ok) {
        const data = await res.json();
        let reply = data.summary;
        if (queryText.toLowerCase().includes("status") || queryText.toLowerCase().includes("check")) {
          reply = `[SYSTEM SCAN COMPLETE] AI Command Coprocessor Analysis:\n- Active Cameras: ${cameras.filter(c => c.status === "online").length}/${cameras.length} reporting healthy.\n- Live Headcount: ${summaryStats.currentOccupancy} pedestrians tracked.\n- Unresolved Alerts: ${summaryStats.unresolvedAlerts} breaches.\n- Recommendations: System is optimal. Monitor restricted perimeters.`;
        }
        setAiAssistantResponses([
          ...newResponses,
          { role: "assistant", text: reply || "AI Engine online. Diagnostic scan complete." }
        ]);
      } else {
        setAiAssistantResponses([
          ...newResponses,
          { role: "assistant", text: "ERROR: Connection to Gemini Coprocessor gateway failed. Check Secrets key." }
        ]);
      }
    } catch (err) {
      setAiAssistantResponses([
        ...newResponses,
        { role: "assistant", text: "ERROR: Critical failure communicating with the neural coprocessor model." }
      ]);
    } finally {
      setAiAssistantLoading(false);
    }
  };

  // ----------------------------------------------------
  // CAMERA METADATA EMULATION/SIMULATOR LOGIC
  // ----------------------------------------------------
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCameraObj = cameras.find(c => c.id === selectedSimCameraId);

  // Interactive Particle Engine State
  interface PersonParticle {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetX: number;
    targetY: number;
    loiteringTime: number; // in-sim seconds stayed
    queueTime: number; // in-sim seconds in queue
    color: string;
    label: string;
    hasMask?: boolean;
    maskConfidence?: number;
  }

  const particlesRef = useRef<PersonParticle[]>([]);
  const simActiveCamIdRef = useRef<string>(selectedSimCameraId);
  simActiveCamIdRef.current = selectedSimCameraId;

  // Initialize Particles
  useEffect(() => {
    const initParticles = () => {
      const initial: PersonParticle[] = [];
      const numParticles = spawnIntensity + 2;
      for (let i = 0; i < numParticles; i++) {
        const hasMask = Math.random() * 100 < maskComplianceTarget;
        initial.push({
          id: Math.floor(1000 + Math.random() * 9000),
          x: Math.random() * 100,
          y: Math.random() * 100,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          targetX: Math.random() * 100,
          targetY: Math.random() * 100,
          loiteringTime: 0,
          queueTime: 0,
          color: `hsl(${Math.random() * 360}, 75%, 65%)`,
          label: `PRSN-${Math.floor(100 + Math.random() * 900)}`,
          hasMask,
          maskConfidence: Math.floor(92 + Math.random() * 7)
        });
      }
      particlesRef.current = initial;
    };
    initParticles();
  }, [selectedSimCameraId, spawnIntensity, maskComplianceTarget]);

  // Polygon Containment math matching Shapely behavior on edge
  const isPointInPoly = (point: { x: number; y: number }, polygon?: { x: number; y: number }[]) => {
    if (!polygon || polygon.length < 3) return false;
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      let xi = polygon[i].x, yi = polygon[i].y;
      let xj = polygon[j].x, yj = polygon[j].y;
      let intersect = ((yi > point.y) !== (yj > point.y))
        && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  };

  // Canvas drawing & update loops
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;

    const render = () => {
      // Clear and draw grid background
      ctx.fillStyle = themeMode === "dark" ? "#1e293b" : "#f1f5f9";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid Overlay
      ctx.strokeStyle = themeMode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      const activeCam = cameras.find(c => c.id === simActiveCamIdRef.current);
      if (!activeCam) return;

      // Draw custom polygon zones
      const drawPoly = (poly: { x: number; y: number }[] | undefined, stroke: string, fill: string, label: string) => {
        if (!poly || poly.length < 3) return;
        ctx.beginPath();
        poly.forEach((pt, idx) => {
          const px = (pt.x / 100) * canvas.width;
          const py = (pt.y / 100) * canvas.height;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = fill;
        ctx.fill();

        // Poly label tag
        const startX = (poly[0].x / 100) * canvas.width;
        const startY = (poly[0].y / 100) * canvas.height;
        ctx.fillStyle = stroke;
        ctx.font = "bold 9px var(--font-sans)";
        ctx.fillText(` ${label} `, startX, startY - 4);
      };

      // Occupancy zone - Solid light blue overlay
      drawPoly(activeCam.occupancyPolygon, "rgb(59, 130, 246)", "rgba(59, 130, 246, 0.08)", "OCCUPANCY ZONE");

      // Queue Zone - Translucent Orange overlay
      drawPoly(activeCam.queuePolygon, "rgb(245, 158, 11)", "rgba(245, 158, 11, 0.12)", "QUEUE LINE REGION");

      // Restricted Zone - Translucent Red alert overlay
      drawPoly(activeCam.restrictedPolygon, "rgb(239, 68, 68)", "rgba(239, 68, 68, 0.15)", "SECURE RESTRICTED ZONE");

      // Draw temp drawing points
      if (simTempPoly.length > 0) {
        ctx.fillStyle = "rgb(168, 85, 247)";
        simTempPoly.forEach(pt => {
          ctx.beginPath();
          ctx.arc((pt.x / 100) * canvas.width, (pt.y / 100) * canvas.height, 5, 0, Math.PI * 2);
          ctx.fill();
        });
        if (simTempPoly.length >= 2) {
          ctx.beginPath();
          ctx.strokeStyle = "rgb(168, 85, 247)";
          ctx.lineWidth = 1.5;
          simTempPoly.forEach((pt, idx) => {
            const px = (pt.x / 100) * canvas.width;
            const py = (pt.y / 100) * canvas.height;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }
      }

      // Update and Draw Particles
      const particles = particlesRef.current;
      particles.forEach(p => {
        if (isSimulatorRunning) {
          // Move towards target coordinates
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 4) {
            // Pick a new logical path target
            p.targetX = Math.random() * 100;
            p.targetY = Math.random() * 100;
          } else {
            p.vx = (dx / dist) * 0.15 * simulatorSpeed;
            p.vy = (dy / dist) * 0.15 * simulatorSpeed;
          }

          p.x += p.vx;
          p.y += p.vy;

          // Inside zones calculations
          const ptPercent = { x: p.x, y: p.y };

          // If in queue polygon, stay inside queue range temporarily to simulate queue lines!
          if (activeCam.queuePolygon && isPointInPoly(ptPercent, activeCam.queuePolygon)) {
            p.queueTime += 0.05 * simulatorSpeed;
            // 60% chance to slow down significantly to register as queue wait time
            if (Math.random() < 0.2) {
              p.targetX = p.targetX * 0.1 + p.x * 0.9;
              p.targetY = p.targetY * 0.1 + p.y * 0.9;
            }
          } else {
            p.queueTime = 0;
          }

          // In occupancy zone
          if (activeCam.occupancyPolygon && isPointInPoly(ptPercent, activeCam.occupancyPolygon)) {
            p.loiteringTime += 0.05 * simulatorSpeed;
          } else {
            p.loiteringTime = 0;
          }
        }

        // Render particles (bounding box with visual overlays representing TFLite class detections)
        const rx = (p.x / 100) * canvas.width;
        const ry = (p.y / 100) * canvas.height;

        const isViolatingMask = enableMaskCompliance && !p.hasMask;
        const isLoitering = p.loiteringTime > activeCam.loiterThresholdSeconds;

        // Render bounding box representing TFLite tracking node
        if (isViolatingMask) {
          ctx.strokeStyle = "rgb(239, 68, 68)"; // Red for non-compliance
        } else if (isLoitering) {
          ctx.strokeStyle = "rgb(245, 158, 11)"; // Orange for loitering
        } else {
          ctx.strokeStyle = p.color; // Standard target tracking color
        }
        ctx.lineWidth = isViolatingMask ? 2.2 : 1.8;
        const boxSize = 24;
        ctx.strokeRect(rx - boxSize / 2, ry - boxSize, boxSize, boxSize * 1.5);

        // Centroid dot
        ctx.fillStyle = isViolatingMask ? "rgb(239, 68, 68)" : "rgb(16, 185, 129)";
        ctx.beginPath();
        ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Tracker label tag overlay
        ctx.fillStyle = themeMode === "dark" ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.85)";
        ctx.fillRect(rx - 30, ry - boxSize - 12, 60, 10);
        ctx.fillStyle = themeMode === "dark" ? "#f8fafc" : "#0f172a";
        ctx.font = "8px var(--font-mono)";
        ctx.textAlign = "center";
        ctx.fillText(p.label, rx, ry - boxSize - 4);

        // TFLite Mask Detection Class Badge overlay
        if (enableMaskCompliance) {
          const badgeY = ry - boxSize - 22;
          ctx.fillStyle = p.hasMask ? "rgba(16, 185, 129, 0.9)" : "rgba(239, 68, 68, 0.9)";
          ctx.fillRect(rx - 32, badgeY, 64, 9);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 7px var(--font-sans)";
          ctx.fillText(p.hasMask ? `😷 Mask ${p.maskConfidence}%` : `⚠️ No Mask ${p.maskConfidence}%`, rx, badgeY + 7);
        }

        // Warning overlays if violating restricted area
        if (activeCam.restrictedPolygon && isPointInPoly({ x: p.x, y: p.y }, activeCam.restrictedPolygon)) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.3)";
          ctx.fillRect(rx - boxSize / 2, ry - boxSize, boxSize, boxSize * 1.5);
          ctx.strokeStyle = "rgb(239,68,68)";
          ctx.strokeRect(rx - boxSize / 2, ry - boxSize, boxSize, boxSize * 1.5);
        }
      });

      if (isSimulatorRunning) {
        animationId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [selectedSimCameraId, isSimulatorRunning, simulatorSpeed, spawnIntensity, simDrawMode, simTempPoly, cameras, themeMode]);

  // Periodic Telemetry Synchronization loop (Simulated Edge Camera Node)
  useEffect(() => {
    if (!isSimulatorRunning || !currentUser) return;

    const emitTelemetry = async () => {
      const activeCam = cameras.find(c => c.id === selectedSimCameraId);
      if (!activeCam) return;

      const particles = particlesRef.current;
      let occupancyCount = 0;
      let queueCount = 0;
      let totalQueueTime = 0;
      const triggeredAlerts: any[] = [];

      particles.forEach(p => {
        const ptPercent = { x: p.x, y: p.y };

        // 1. Occupancy check
        if (activeCam.occupancyPolygon && isPointInPoly(ptPercent, activeCam.occupancyPolygon)) {
          occupancyCount++;
        }

        // 2. Queue check
        if (activeCam.queuePolygon && isPointInPoly(ptPercent, activeCam.queuePolygon)) {
          queueCount++;
          totalQueueTime += p.queueTime;
        }

        // 3. Restricted check -> Throws immediate warning alert
        if (activeCam.restrictedPolygon && isPointInPoly(ptPercent, activeCam.restrictedPolygon)) {
          triggeredAlerts.push({
            type: "RESTRICTED_ACCESS",
            severity: "CRITICAL",
            message: `Intrusion Detected: Person tracker ID ${p.label} breached security perimeter polygon.`,
            personId: p.label
          });
        }

        // 4. Loitering check -> Throws operational warning alert
        if (p.loiteringTime > activeCam.loiterThresholdSeconds) {
          triggeredAlerts.push({
            type: "LOITERING",
            severity: "MEDIUM",
            message: `Loitering Incident: Person tracker ID ${p.label} stayed inside lobby region for over ${Math.floor(p.loiteringTime)}s.`,
            personId: p.label
          });
        }

        // 5. Mask compliance check -> Throws automated warning/critical health alert for non-compliance
        if (enableMaskCompliance && alertOnNonCompliance && !p.hasMask) {
          triggeredAlerts.push({
            type: "MASK_VIOLATION",
            severity: "CRITICAL",
            message: `Health & Safety Violation: Person tracker ID ${p.label} detected without a protective mask in active surveillance zone.`,
            personId: p.label
          });
        }
      });

      // Calculate simulated wait times
      const avgWait = queueCount > 0 ? Math.round(totalQueueTime / queueCount) : 0;

      // Construct edge payload packet
      const payload = {
        camera_id: selectedSimCameraId,
        occupancy: occupancyCount,
        avg_wait_time: avgWait,
        queue_size: queueCount,
        fps: Math.round(18.5 + Math.random() * 2),
        cpu_usage: Math.round(25 + Math.random() * 10),
        ram_usage: 41.2,
        alerts: triggeredAlerts.slice(0, 2) // limit alert triggers to avoid flooding db but allow multi-trigger coexistence
      };

      try {
        await fetch("/api/edge/telemetry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      } catch (err) {
        console.error("Simulator edge transmission packet failed.", err);
      }
    };

    const interval = setInterval(emitTelemetry, 4000);
    return () => clearInterval(interval);
  }, [selectedSimCameraId, isSimulatorRunning, cameras, currentUser, enableMaskCompliance, alertOnNonCompliance]);

  // Click on canvas to draw polygon coordinates
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (simDrawMode === "none" || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert pixel to relative coordinates (0 to 100%)
    const rx = Math.round((clickX / canvas.width) * 100);
    const ry = Math.round((clickY / canvas.height) * 100);

    const updatedPoly = [...simTempPoly, { x: rx, y: ry }];

    if (updatedPoly.length >= 4) {
      // Completed polygon (4 coordinates)
      const field =
        simDrawMode === "restricted"
          ? "restrictedPolygon"
          : simDrawMode === "queue"
          ? "queuePolygon"
          : "occupancyPolygon";

      // Submit update to server
      fetch(`/api/cameras/${selectedSimCameraId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ [field]: updatedPoly })
      })
        .then(res => res.json())
        .then(data => {
          setCameras(prev => prev.map(c => (c.id === selectedSimCameraId ? data : c)));
          setSimTempPoly([]);
          setSimDrawMode("none");
          alert(`Success! Defined custom ${simDrawMode} polygon coordinates for ${data.name}.`);
        });
    } else {
      setSimTempPoly(updatedPoly);
    }
  };

  // High-Resolution Snapshot Capture Handler
  const handleCaptureSnapshot = () => {
    if (!canvasRef.current) return;

    // Trigger shutter flash visual feedback
    setShutterEffect(true);
    setTimeout(() => setShutterEffect(false), 300);

    const activeCam = cameras.find(c => c.id === selectedSimCameraId);
    const activeCamName = activeCam?.name || "Edge Surveillance Node";

    // Build 1920x1080 High-Resolution Canvas Frame
    const highResCanvas = document.createElement("canvas");
    highResCanvas.width = 1920;
    highResCanvas.height = 1080;
    const ctx = highResCanvas.getContext("2d");
    if (!ctx) return;

    // 1. Render HD Background Grid
    ctx.fillStyle = themeMode === "dark" ? "#0f172a" : "#f1f5f9";
    ctx.fillRect(0, 0, 1920, 1080);

    ctx.strokeStyle = themeMode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    ctx.lineWidth = 2;
    const gridSize = 80;
    for (let x = 0; x < 1920; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1080);
      ctx.stroke();
    }
    for (let y = 0; y < 1080; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1920, y);
      ctx.stroke();
    }

    // 2. Render Polygons HD
    const drawPolyHD = (poly: { x: number; y: number }[] | undefined, stroke: string, fill: string, label: string) => {
      if (!poly || poly.length < 3) return;
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const px = (pt.x / 100) * 1920;
        const py = (pt.y / 100) * 1080;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.fill();

      const startX = (poly[0].x / 100) * 1920;
      const startY = (poly[0].y / 100) * 1080;
      ctx.fillStyle = stroke;
      ctx.font = "bold 22px var(--font-sans, sans-serif)";
      ctx.fillText(` ${label} `, startX, startY - 10);
    };

    if (activeCam) {
      drawPolyHD(activeCam.occupancyPolygon, "rgb(59, 130, 246)", "rgba(59, 130, 246, 0.08)", "OCCUPANCY ZONE");
      drawPolyHD(activeCam.queuePolygon, "rgb(245, 158, 11)", "rgba(245, 158, 11, 0.12)", "QUEUE LINE REGION");
      drawPolyHD(activeCam.restrictedPolygon, "rgb(239, 68, 68)", "rgba(239, 68, 68, 0.15)", "SECURE RESTRICTED ZONE");
    }

    // 3. Render Particles & Bounding Boxes HD
    const particles = particlesRef.current;
    let maskViolations = 0;

    particles.forEach(p => {
      const rx = (p.x / 100) * 1920;
      const ry = (p.y / 100) * 1080;

      const isViolatingMask = enableMaskCompliance && !p.hasMask;
      if (isViolatingMask) maskViolations++;
      const isLoitering = activeCam && p.loiteringTime > activeCam.loiterThresholdSeconds;

      if (isViolatingMask) {
        ctx.strokeStyle = "rgb(239, 68, 68)";
      } else if (isLoitering) {
        ctx.strokeStyle = "rgb(245, 158, 11)";
      } else {
        ctx.strokeStyle = p.color;
      }
      ctx.lineWidth = isViolatingMask ? 5 : 4;
      const boxWidth = 60;
      const boxHeight = 90;
      ctx.strokeRect(rx - boxWidth / 2, ry - boxHeight, boxWidth, boxHeight);

      // Centroid
      ctx.fillStyle = isViolatingMask ? "rgb(239, 68, 68)" : "rgb(16, 185, 129)";
      ctx.beginPath();
      ctx.arc(rx, ry, 8, 0, Math.PI * 2);
      ctx.fill();

      // Label Box
      ctx.fillStyle = themeMode === "dark" ? "rgba(15, 23, 42, 0.9)" : "rgba(255, 255, 255, 0.9)";
      ctx.fillRect(rx - 75, ry - boxHeight - 32, 150, 26);
      ctx.fillStyle = themeMode === "dark" ? "#f8fafc" : "#0f172a";
      ctx.font = "bold 18px var(--font-mono, monospace)";
      ctx.textAlign = "center";
      ctx.fillText(p.label, rx, ry - boxHeight - 12);

      // Mask Compliance Badge
      if (enableMaskCompliance) {
        const badgeY = ry - boxHeight - 62;
        ctx.fillStyle = p.hasMask ? "rgba(16, 185, 129, 0.95)" : "rgba(239, 68, 68, 0.95)";
        ctx.fillRect(rx - 85, badgeY, 170, 26);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 16px var(--font-sans, sans-serif)";
        ctx.fillText(p.hasMask ? `😷 Mask ${p.maskConfidence}%` : `⚠️ No Mask ${p.maskConfidence}%`, rx, badgeY + 18);
      }
    });

    // 4. Professional High-Res Header & Footer Watermarks
    // Top Bar
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(0, 0, 1920, 64);

    ctx.fillStyle = "#10b981";
    ctx.fillRect(24, 20, 24, 24);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px var(--font-mono, monospace)";
    ctx.textAlign = "left";
    ctx.fillText(`STREAM: ${activeCamName.toUpperCase()} (${selectedSimCameraId})`, 62, 38);

    const nowStr = new Date().toLocaleString();
    ctx.fillStyle = "#94a3b8";
    ctx.font = "20px var(--font-mono, monospace)";
    ctx.textAlign = "right";
    ctx.fillText(`CAPTURED: ${nowStr} | RES: 1920x1080 FULL HD`, 1890, 38);

    // Bottom Watermark Bar
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(0, 1016, 1920, 64);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 18px var(--font-mono, monospace)";
    ctx.textAlign = "left";
    ctx.fillText(`EDGE VISION AI ENGINE | TFLite INFERENCE ACTIVE | TRACKED OBJECTS: ${particles.length} | MASK NON-COMPLIANCE: ${maskViolations}`, 30, 1052);

    ctx.fillStyle = "#38bdf8";
    ctx.textAlign = "right";
    ctx.fillText(`CONFIDENCE: 98.6% | HIGH-RES SNAPSHOT EXPORT`, 1890, 1052);

    const dataUrl = highResCanvas.toDataURL("image/png");

    const newSnapshot: CapturedSnapshot = {
      id: `snap-${Date.now()}`,
      cameraId: selectedSimCameraId,
      cameraName: activeCamName,
      dataUrl,
      timestamp: nowStr,
      resolution: "1920x1080 FULL HD",
      activePeopleCount: particles.length,
      maskViolationsCount: maskViolations
    };

    setSnapshots(prev => [newSnapshot, ...prev]);
  };

  // Filter logs or alerts
  const filteredAlerts = alerts.filter(a => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      a.camera_name.toLowerCase().includes(query) ||
      a.type.toLowerCase().includes(query) ||
      a.message.toLowerCase().includes(query)
    );
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-500/15 text-rose-400 border border-rose-500/30";
      case "HIGH":
        return "bg-rose-500/15 text-rose-400 border border-rose-500/30";
      case "MEDIUM":
        return "bg-amber-500/15 text-amber-400 border border-amber-500/30";
      default:
        return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30";
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "RESTRICTED_ACCESS":
        return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      case "LOITERING":
        return <Clock className="w-4 h-4 text-amber-400" />;
      case "OVERCROWDING":
        return <Users className="w-4 h-4 text-blue-400" />;
      case "MASK_VIOLATION":
        return <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />;
      default:
        return <Activity className="w-4 h-4 text-slate-400" />;
    }
  };

  // If not logged in, render JWT login / register screen
  if (!currentUser) {
    // Password strength entropy calculation helper
    const getPasswordEntropy = (pass: string) => {
      if (!pass) return { score: 0, label: "NOT ENTERED", color: "bg-zinc-800" };
      if (pass.length < 6) return { score: 30, label: "BASIC SECURITY", color: "bg-rose-500" };
      if (pass.length < 10) return { score: 70, label: "ENCRYPTED GRADE", color: "bg-amber-500" };
      return { score: 100, label: "MILITARY CRYPTOGRAPHIC", color: "bg-emerald-500" };
    };
    const passMeta = getPasswordEntropy(authPassword);

    return (
      <div className={`min-h-screen flex items-center justify-center p-4 sm:p-6 crt-overlay relative overflow-hidden transition-colors duration-300 ${
        themeMode === "dark" ? "bg-[#040406] text-zinc-100" : "bg-zinc-50 text-zinc-900"
      }`}>
        {/* Interactive Matrix Code Digital Rain Background */}
        <MatrixRainCanvas />

        {/* Decorative corner brackets for page */}
        <div className="absolute top-8 left-8 w-12 h-12 border-t-2 border-l-2 border-emerald-500/30 pointer-events-none hidden md:block z-10" />
        <div className="absolute top-8 right-8 w-12 h-12 border-t-2 border-r-2 border-emerald-500/30 pointer-events-none hidden md:block z-10" />
        <div className="absolute bottom-8 left-8 w-12 h-12 border-b-2 border-l-2 border-emerald-500/30 pointer-events-none hidden md:block z-10" />
        <div className="absolute bottom-8 right-8 w-12 h-12 border-b-2 border-r-2 border-emerald-500/30 pointer-events-none hidden md:block z-10" />

        {/* Top Controls: Theme & Sound Toggle */}
        <div className="absolute top-4 right-4 flex items-center gap-3 z-20">
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              playUiSound("toggle", next);
            }}
            className={`p-2.5 rounded-xl border flex items-center gap-2 transition-all duration-300 cursor-pointer ${
              themeMode === "dark"
                ? "border-zinc-800 bg-[#0c0c0e]/85 hover:bg-zinc-850 text-zinc-400 hover:text-white"
                : "border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-700 shadow-sm"
            }`}
            title="Toggle UI Sound Effects"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
            <span className="text-[10px] font-mono font-bold uppercase hidden sm:inline">
              {soundEnabled ? "SFX ON" : "SFX MUTE"}
            </span>
          </button>

          <button
            onClick={() => {
              const next = themeMode === "dark" ? "light" : "dark";
              setThemeMode(next);
              localStorage.setItem("edge_theme", next);
              playUiSound("click", soundEnabled);
            }}
            className={`p-2.5 rounded-xl border transition-all duration-300 ${
              themeMode === "dark" 
                ? "border-zinc-800 bg-[#0c0c0e]/85 hover:bg-zinc-850 text-zinc-400 hover:text-white" 
                : "border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-700 shadow-sm"
            } cursor-pointer`}
          >
            {themeMode === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>
        </div>

        {/* Split screen content container */}
        <div className="grid grid-cols-1 md:grid-cols-12 max-w-4xl w-full gap-6 items-stretch z-10 animate-fade-in-up">
          
          {/* LEFT SIDE: DIAGNOSTIC MONITOR SCREEN */}
          <div className={`hidden md:flex md:col-span-5 flex-col justify-between p-6 border rounded-2xl crt-overlay relative ${
            themeMode === "dark" ? "bg-[#08080c]/90 border-zinc-800/80 text-emerald-400" : "bg-zinc-100 border-zinc-300 text-zinc-700"
          }`}>
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b pb-3 border-zinc-800/40">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest">DIAGNOSTIC STATUS LOGS</span>
              </div>

              {/* CRT style system terminal log lines */}
              <div className="space-y-2 h-[270px] overflow-y-auto font-mono text-[9px] leading-relaxed scrollbar-none pr-1">
                {bootLogs.map((log, index) => (
                  <div key={index} className="animate-fade-in truncate">
                    <span className="text-zinc-500">▶</span> {log}
                  </div>
                ))}
              </div>
            </div>

            {/* Radar status block */}
            <div className="pt-4 border-t border-zinc-800/40 flex justify-between items-center text-[9px] font-mono">
              <span>ACTIVE DELEGATE: ARM64 NEON</span>
              <span className="text-emerald-500 font-bold uppercase animate-pulse">Heartbeat OK</span>
            </div>
          </div>

          {/* RIGHT SIDE: AUTH FORM SCREEN */}
          <div className={`md:col-span-7 cyber-card p-6 sm:p-8 border flex flex-col justify-between ${
            themeMode === "dark" 
              ? "bg-[#0a0a0c]/95 border-zinc-800/80 shadow-[0_20px_50px_rgba(0,0,0,0.85)]" 
              : "bg-white border-zinc-200 shadow-2xl"
          } glow-border-emerald`}>
            
            <div>
              {/* Logo block */}
              <div className="flex justify-center mb-4">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400 border border-emerald-500/35 shadow-[0_0_20px_rgba(16,185,129,0.25)] animate-pulse-glow-emerald">
                  <Activity className="w-6 h-6" />
                </div>
              </div>

              <div className="text-center mb-5">
                <h2 className={`text-xl font-black tracking-wider uppercase font-mono ${themeMode === "dark" ? "text-zinc-150" : "text-zinc-900"}`}>
                  AI COMMAND CENTER
                </h2>
                <p className="text-[10px] text-emerald-400 mt-1 uppercase font-mono tracking-widest font-bold flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  EDGE-OPTIMIZED CROWD DYNAMICS MONITOR v2.14
                </p>
              </div>

              {/* Login / Register tab selectors */}
              <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl mb-4 border ${
                themeMode === "dark" ? "bg-[#070709] border-zinc-850" : "bg-zinc-100 border-zinc-250"
              }`}>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView("login");
                    setAuthError("");
                    playUiSound("click", soundEnabled);
                  }}
                  className={`py-2 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    authView === "login"
                      ? (themeMode === "dark" ? "bg-[#111115] text-emerald-400 shadow-sm border border-zinc-800" : "bg-white text-emerald-600 shadow-sm")
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Operator Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView("register");
                    setAuthError("");
                    playUiSound("click", soundEnabled);
                  }}
                  className={`py-2 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    authView === "register"
                      ? (themeMode === "dark" ? "bg-[#111115] text-emerald-400 shadow-sm border border-zinc-800" : "bg-white text-emerald-600 shadow-sm")
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Provision Profile
                </button>
              </div>

              {authError && (
                <div className="mb-4 bg-rose-500/10 border border-rose-500/35 p-3 rounded-xl text-rose-450 text-[10px] font-mono animate-pulse-glow-rose">
                  <AlertTriangle className="w-3 h-3 inline mr-1.5 align-text-bottom" />
                  <span>ACCESS_DENIED: {authError}</span>
                </div>
              )}

              <form 
                onSubmit={e => {
                  playUiSound("beep", soundEnabled);
                  if (authView === "login") handleLogin(e);
                  else handleRegister(e);
                }} 
                className="space-y-3.5"
              >
                <div>
                  <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase tracking-widest mb-1">
                    Operator Ident Tag
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500">
                      <UserIcon className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="text"
                      required
                      value={authUsername}
                      onChange={e => setAuthUsername(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-xs focus:outline-none transition-all duration-300 border font-mono ${
                        themeMode === "dark" 
                          ? "bg-[#070709] border-zinc-800 text-zinc-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30" 
                          : "bg-zinc-50 border-zinc-300 text-zinc-800 focus:border-emerald-500"
                      }`}
                      placeholder="e.g. admin"
                    />
                  </div>
                </div>

                {authView === "register" && (
                  <div>
                    <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase tracking-widest mb-1">
                      Secure Email Route
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500">
                        <Mail className="w-3.5 h-3.5" />
                      </span>
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={e => setAuthEmail(e.target.value)}
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-xs focus:outline-none transition-all duration-300 border font-mono ${
                          themeMode === "dark" 
                            ? "bg-[#070709] border-zinc-800 text-zinc-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30" 
                            : "bg-zinc-50 border-zinc-300 text-zinc-800 focus:border-emerald-500"
                        }`}
                        placeholder="ops@crowdmonitor.ai"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[9px] font-mono font-bold text-zinc-400 uppercase tracking-widest mb-1">
                    Terminal Cryptokey
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={authPassword}
                      onChange={e => setAuthPassword(e.target.value)}
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-xs focus:outline-none transition-all duration-300 border font-mono ${
                        themeMode === "dark" 
                          ? "bg-[#070709] border-zinc-800 text-zinc-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30" 
                          : "bg-zinc-50 border-zinc-300 text-zinc-800 focus:border-emerald-500"
                      }`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setShowPassword(!showPassword);
                        playUiSound("click", soundEnabled);
                      }}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300 cursor-pointer"
                      title={showPassword ? "Hide Password" : "Show Password"}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Dynamic Password Strength Progress Meter */}
                  {authPassword && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex justify-between items-center text-[8px] font-mono">
                        <span className="text-zinc-500">KEY ENTROPY:</span>
                        <span className="font-bold text-zinc-300">{passMeta.label}</span>
                      </div>
                      <div className="w-full h-1 bg-zinc-850 rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-500 ${passMeta.color}`} style={{ width: `${passMeta.score}%` }} />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 font-mono font-bold uppercase text-[10px] tracking-wider rounded-xl transition-all duration-300 active:scale-97 cursor-pointer flex justify-center items-center gap-2 btn-primary-glow text-white"
                >
                  {authLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : authView === "login" ? (
                    "Decrypt Command Center"
                  ) : (
                    "Provision Operator Profile"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Helper for tab styling matching Elegant Dark / Emerald Accent
  const getTabClass = (tab: typeof currentTab) => {
    const isActive = currentTab === tab;
    if (themeMode === "dark") {
      return `w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 cursor-pointer border ${
        isActive
          ? "bg-[#111115] text-emerald-400 font-bold border-zinc-800/80 shadow-[0_4px_12px_rgba(16,185,129,0.08)] border-l-4 border-l-emerald-500 scale-[1.02] nav-tab-active"
          : "text-zinc-500 hover:text-zinc-300 hover:bg-[#0f0f12]/60 border-transparent hover:translate-x-1"
      }`;
    } else {
      return `w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 cursor-pointer border ${
        isActive
          ? "bg-zinc-200/80 text-emerald-600 font-bold border-zinc-300 shadow-sm border-l-4 border-l-emerald-500 scale-[1.02] nav-tab-active"
          : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 border-transparent hover:translate-x-1"
      }`;
    }
  };

  // LOGGED IN SURVEILLANCE INTERFACE
  return (
    <div className={`min-h-screen flex ${themeMode === "dark" ? "bg-[#060608] text-zinc-100 font-sans" : "bg-zinc-50 text-zinc-900 font-sans"}`}>
      
      {/* SIDEBAR NAVIGATION HUD */}
      <aside className={`border-r transition-all duration-300 flex flex-col justify-between relative ${
        isSidebarCollapsed ? "w-20" : "w-64"
      } ${
        themeMode === "dark" ? "border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md" : "border-zinc-200 bg-zinc-100/90 backdrop-blur-md"
      }`}>
        {/* Toggle Collapse Arrow Button */}
        <button
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          className={`absolute -right-3 top-6 w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer z-30 transition-all ${
            themeMode === "dark" 
              ? "bg-[#09090b] border-zinc-800 text-zinc-400 hover:text-white" 
              : "bg-white border-zinc-200 text-zinc-650 hover:text-black"
          }`}
        >
          {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5 rotate-180" />}
        </button>

        <div>
          {/* Logo Brand Header */}
          <div className={`p-5 border-b flex items-center gap-3 ${themeMode === "dark" ? "border-zinc-800/60" : "border-zinc-200"}`}>
            <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.15)] text-emerald-400 flex-shrink-0 animate-pulse-glow-emerald">
              <Activity className="w-5 h-5" />
            </div>
            {!isSidebarCollapsed && (
              <div className="overflow-hidden animate-fade-in-up">
                <h1 className="font-black text-sm tracking-wider uppercase font-sans">Edge Vision</h1>
                <p className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono font-bold">
                  Command Console
                </p>
              </div>
            )}
          </div>

          {/* Connection Status Tag */}
          {!isSidebarCollapsed && (
            <div className={`px-5 py-3 border-b ${themeMode === "dark" ? "border-zinc-800/40" : "border-zinc-200"}`}>
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-zinc-500">SYSTEM STAT:</span>
                <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full ${apiStatus === "online" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-500" : "bg-rose-500/10 border border-rose-500/20 text-rose-500 animate-pulse"} font-bold text-[9px] uppercase`}>
                  <span className={`w-1 h-1 rounded-full ${apiStatus === "online" ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
                  {apiStatus === "online" ? "Active Link" : "Link Down"}
                </span>
              </div>
            </div>
          )}

          {/* Navigation Menu Links */}
          <nav className="p-3.5 space-y-1">
            <button
              onClick={() => setCurrentTab("dashboard")}
              className={getTabClass("dashboard")}
              title={isSidebarCollapsed ? "Dashboard" : undefined}
            >
              <Users className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Dashboard Overview</span>}
            </button>

            <button
              onClick={() => setCurrentTab("overview")}
              className={getTabClass("overview")}
              title={isSidebarCollapsed ? "Facility Blueprint" : undefined}
            >
              <Map className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Facility Blueprint</span>}
            </button>

            <button
              onClick={() => setCurrentTab("simulator")}
              className={getTabClass("simulator")}
              title={isSidebarCollapsed ? "Live Edge Simulator" : undefined}
            >
              <Video className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Live Edge Simulator</span>}
            </button>

            <button
              onClick={() => setCurrentTab("cameras")}
              className={getTabClass("cameras")}
              title={isSidebarCollapsed ? "Camera Management" : undefined}
            >
              <CameraIcon className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Camera Config</span>}
            </button>

            <button
              onClick={() => setCurrentTab("alerts")}
              className={`${getTabClass("alerts")} relative`}
              title={isSidebarCollapsed ? "Surveillance Alerts" : undefined}
            >
              <ShieldAlert className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Surveillance Alerts</span>}
              {summaryStats.unresolvedAlerts > 0 && (
                <span className={`absolute px-1.5 py-0.5 rounded-full text-[9px] font-mono bg-rose-600 text-white font-black ${
                  isSidebarCollapsed ? "top-1 right-1" : "right-3"
                }`}>
                  {summaryStats.unresolvedAlerts}
                </span>
              )}
            </button>

            <button
              onClick={() => setCurrentTab("reports")}
              className={getTabClass("reports")}
              title={isSidebarCollapsed ? "AI Operational Report" : undefined}
            >
              <FileText className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">AI Security Report</span>}
            </button>

            <button
              onClick={() => setCurrentTab("health")}
              className={getTabClass("health")}
              title={isSidebarCollapsed ? "Device Health" : undefined}
            >
              <Cpu className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Device Health HUD</span>}
            </button>

            <button
              onClick={() => setCurrentTab("settings")}
              className={getTabClass("settings")}
              title={isSidebarCollapsed ? "System Settings" : undefined}
            >
              <SettingsIcon className="w-4 h-4" />
              {!isSidebarCollapsed && <span className="truncate">Settings Console</span>}
            </button>
          </nav>
        </div>

        {/* Live HUD Hardware segments and Profile */}
        <div className="space-y-4">
          {/* Hardware segment bars */}
          {!isSidebarCollapsed && (
            <div className={`mx-4 p-3 rounded-2xl border text-[10px] font-mono space-y-2.5 ${
              themeMode === "dark" ? "bg-zinc-950/40 border-zinc-800/80 text-zinc-400" : "bg-zinc-50 border-zinc-250 text-zinc-600"
            }`}>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>CPU LOAD</span>
                  <span className="font-bold text-zinc-300">31.5%</span>
                </div>
                <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="bg-cyan-500 h-full rounded-full" style={{ width: "31.5%" }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>RAM LOAD</span>
                  <span className="font-bold text-zinc-300">42.8%</span>
                </div>
                <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: "42.8%" }} />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>STORAGE</span>
                  <span className="font-bold text-zinc-300">84.2%</span>
                </div>
                <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: "84.2%" }} />
                </div>
              </div>
            </div>
          )}

          {/* User mini profile block */}
          <div className={`p-4 border-t ${themeMode === "dark" ? "border-zinc-800/60" : "border-zinc-200"}`}>
            <div className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
              themeMode === "dark" ? "bg-zinc-950/50 border-zinc-800" : "bg-white border-zinc-250 shadow-sm"
            }`}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/35 flex items-center justify-center text-emerald-400 font-bold uppercase text-xs">
                  {currentUser.username.slice(0, 2)}
                </div>
                {!isSidebarCollapsed && (
                  <div className="overflow-hidden w-24">
                    <p className="text-[11px] font-bold truncate text-zinc-200">{currentUser.username}</p>
                    <p className="text-[8px] text-zinc-500 uppercase font-mono font-bold truncate tracking-wider">{currentUser.role}</p>
                  </div>
                )}
              </div>
              <button
                onClick={handleLogout}
                title="Terminate Session"
                className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN MAIN CONTAINER */}
      <main className={`flex-1 flex flex-col overflow-y-auto ${emergencyLockdown ? "emergency-red-alert" : ""}`}>
        
        {/* EMERGENCY LOCKDOWN ACTIVE BANNER */}
        {emergencyLockdown && (
          <div className="bg-rose-600 text-white px-6 py-2 flex items-center justify-between text-xs font-mono font-black uppercase tracking-widest animate-pulse border-b border-rose-400 z-40">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-white animate-bounce" />
              <span>🚨 EMERGENCY LOCKDOWN PROTOCOL ACTIVE — ALL SURVEILLANCE PERIMETERS ON HIGH ALERT 🚨</span>
            </div>
            <button
              onClick={() => {
                setEmergencyLockdown(false);
                playUiSound("success", soundEnabled);
              }}
              className="px-2.5 py-0.5 bg-black/40 hover:bg-black/80 text-white rounded text-[10px] cursor-pointer"
            >
              DISARM LOCKDOWN
            </button>
          </div>
        )}

        {/* TOP STATUS RIBBON / HEADER */}
        <header className={`h-16 border-b sticky top-0 z-30 px-6 flex items-center justify-between backdrop-blur-md transition-all ${
          themeMode === "dark" ? "border-zinc-800 bg-[#060608]/85" : "border-zinc-200 bg-zinc-50/85"
        }`}>
          <div className="flex items-center gap-4 flex-1">
            <h1 className={`text-xs font-black tracking-widest uppercase font-mono ${themeMode === "dark" ? "text-zinc-400" : "text-zinc-600"}`}>
              EDGE_DYNAMICS <span className="text-zinc-650 font-normal">/ {currentTab}</span>
            </h1>

            {/* Emergency Lockdown Mode Toggle Button */}
            <button
              onClick={() => {
                const next = !emergencyLockdown;
                setEmergencyLockdown(next);
                playUiSound(next ? "alert" : "success", soundEnabled);
              }}
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl text-[10px] font-mono font-bold uppercase transition-all cursor-pointer border ${
                emergencyLockdown
                  ? "bg-rose-600 text-white border-rose-400 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20"
              }`}
              title="Toggle Emergency Lockdown Alert Mode"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{emergencyLockdown ? "LOCKDOWN ACTIVE" : "LOCKDOWN PROTOCOL"}</span>
            </button>

            {/* Notification Alert Strip or Active Badge */}
            {tickerAlerts.length > 0 ? (
              <div className="hidden lg:flex items-center gap-2 bg-rose-500/10 border border-rose-500/25 px-3 py-1 rounded-full text-rose-450 text-[10px] font-mono animate-pulse">
                <AlertTriangle className="w-3 h-3 text-rose-500" />
                <span>[CRITICAL INCIDENT] ACTIVE ON CAMERA {tickerAlerts[0].camera_name}</span>
              </div>
            ) : (
              <div className={`hidden sm:flex items-center gap-2 px-3 py-1 border rounded-full ${themeMode === "dark" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-emerald-50 border-emerald-250 text-emerald-700"}`}>
                <div className="w-1.2 h-1.2 bg-emerald-500 rounded-full animate-pulse"></div>
                <span className="text-[9px] font-bold uppercase tracking-widest font-mono">NODE ACTIVE</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search Bar */}
            <div className="relative hidden md:block">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                placeholder="Global telemetry search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onFocus={() => setGlobalSearchFocused(true)}
                onBlur={() => setTimeout(() => setGlobalSearchFocused(false), 200)}
                className={`pl-9 pr-4 py-1.5 rounded-xl border text-xs focus:outline-none transition-all duration-300 font-mono w-48 focus:w-64 ${
                  themeMode === "dark" 
                    ? "bg-[#09090b] border-zinc-800 text-zinc-200 focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/20" 
                    : "bg-zinc-100 border-zinc-300 text-zinc-800 focus:border-emerald-500"
                }`}
              />
              {/* Search result popup dropdown */}
              {globalSearchFocused && searchQuery && (
                <div className={`absolute right-0 mt-2 w-64 border rounded-xl p-2.5 shadow-2xl z-30 space-y-1 font-mono text-[10px] animate-fade-in-up ${
                  themeMode === "dark" ? "bg-zinc-950 border-zinc-800 text-zinc-400" : "bg-white border-zinc-200 text-zinc-650"
                }`}>
                  <p className="text-[9px] font-bold text-zinc-500 border-b pb-1 mb-1">SEARCH RESULTS</p>
                  {(cameras || []).filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 2).map(c => (
                    <div key={c.id} className="flex justify-between hover:text-emerald-400 p-1 cursor-pointer" onClick={() => { setSelectedSimCameraId(c.id); setCurrentTab("simulator"); playUiSound("click", soundEnabled); }}>
                      <span>Camera: {c.name}</span>
                      <span className="text-zinc-600">{c.status}</span>
                    </div>
                  ))}
                  {(alerts || []).filter(a => a.message.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 2).map(a => (
                    <div key={a.id} className="flex justify-between hover:text-rose-400 p-1 cursor-pointer" onClick={() => { setCurrentTab("alerts"); playUiSound("click", soundEnabled); }}>
                      <span className="truncate">Alert: {a.message}</span>
                      <span className="text-zinc-600">{a.severity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* AI Assistant Button Trigger */}
            <button
              onClick={() => {
                setIsAiAssistantOpen(true);
                playUiSound("beep", soundEnabled);
              }}
              className="p-2 rounded-xl border flex items-center justify-center gap-1.5 transition-all text-xs font-mono font-bold cursor-pointer btn-primary-glow text-white"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">AI Coprocessor</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                playUiSound("toggle", next);
              }}
              className={`p-2 rounded-xl border transition-all ${
                themeMode === "dark" 
                  ? "border-zinc-800 bg-[#09090b]/80 hover:bg-zinc-800 text-zinc-400 hover:text-white" 
                  : "border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-600 shadow-sm"
              } cursor-pointer`}
              title="Toggle UI Sound Effects"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
            </button>

            {/* Theme Switcher Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl border transition-all ${
                themeMode === "dark" 
                  ? "border-zinc-800 bg-[#09090b]/80 hover:bg-zinc-800 text-zinc-400 hover:text-white" 
                  : "border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-600 shadow-sm"
              } cursor-pointer`}
            >
              {themeMode === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {/* Simulated Server Clock */}
            <div className="text-right hidden xl:block border-l pl-4 border-zinc-800/40">
              <p className="text-[9px] text-zinc-500 font-mono">OPERATIONAL EPOCH</p>
              <p className={`text-[11px] font-bold font-mono ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-700"}`}>
                {serverTime.toISOString().slice(0, 19).replace("T", " ")} UTC
              </p>
            </div>
          </div>
        </header>

        {/* VIEW AREA WRAPPED IN ERROR BOUNDARY */}
        <TelemetryErrorBoundary>
          <div className="p-8 flex-1 tab-content-enter" key={currentTab}>
          {/* TAB 1: DASHBOARD OVERVIEW */}
          {currentTab === "dashboard" && (
            <div className="space-y-6 animate-fade-in-up">
              {/* TOP ROW: 5 METRICS CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                {/* 1. Total Devices */}
                <div className={`cyber-card metric-card p-5 flex flex-col justify-between border ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-cyan" : "bg-white border-zinc-200 text-zinc-800 shadow-sm"
                }`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">Total Nodes</span>
                    <Cpu className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="my-2.5">
                    <h3 className="text-2xl font-black font-mono text-cyan-400">
                      {(cameras || []).length} <span className="text-[10px] font-normal text-zinc-500 font-sans">units</span>
                    </h3>
                    <div className="w-full h-1 bg-zinc-800/80 rounded-full overflow-hidden mt-1.5">
                      <div className="metric-bar-fill bg-cyan-500 h-full rounded-full" style={{ width: `${Math.min(100, ((cameras || []).filter(c => c.status === "online").length / Math.max(1, (cameras || []).length)) * 100)}%` }} />
                    </div>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">{(cameras || []).filter(c => c.status === "online").length} online · hardware link OK</span>
                </div>

                {/* 2. AI Alerts */}
                <div className={`cyber-card metric-card p-5 flex flex-col justify-between border ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-rose" : "bg-white border-zinc-200 text-zinc-800 shadow-sm"
                }`} onClick={() => setCurrentTab("alerts")} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setCurrentTab("alerts")}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">AI Incidents</span>
                    <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
                  </div>
                  <div className="my-2.5">
                    <h3 className="text-2xl font-black font-mono text-rose-550">
                      {(alerts || []).length} <span className="text-[10px] font-normal text-zinc-500 font-sans">logged</span>
                    </h3>
                    <div className="w-full h-1 bg-zinc-800/80 rounded-full overflow-hidden mt-1.5">
                      <div className="metric-bar-fill bg-rose-500 h-full rounded-full" style={{ width: `${Math.min(100, (alerts || []).filter(a => !a.resolved).length * 10)}%` }} />
                    </div>
                  </div>
                  <span className="text-[9px] text-rose-400 font-mono font-bold uppercase">{(alerts || []).filter(a => !a.resolved).length} unresolved · click to view</span>
                </div>

                {/* 3. People Detected */}
                <div className={`cyber-card metric-card p-5 flex flex-col justify-between border ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-emerald" : "bg-white border-zinc-200 text-zinc-800 shadow-sm"
                }`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">Live Occupancy</span>
                    <Users className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="my-2.5">
                    <h3 className="text-2xl font-black font-mono text-emerald-400">
                      {summaryStats.currentOccupancy} <span className="text-[10px] font-normal text-zinc-500 font-sans">pedestrians</span>
                    </h3>
                    <div className="w-full h-1 bg-zinc-800/80 rounded-full overflow-hidden mt-1.5">
                      <div className="metric-bar-fill bg-emerald-500 h-full rounded-full" style={{ width: `${Math.min(100, (summaryStats.currentOccupancy / 30) * 100)}%` }} />
                    </div>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">Processed locally on edge GPU</span>
                </div>

                {/* 4. Threat Level */}
                <div className={`cyber-card metric-card p-5 flex flex-col justify-between border ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-amber" : "bg-white border-zinc-200 text-zinc-800 shadow-sm"
                }`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">Threat Level</span>
                    <AlertTriangle className="w-4 h-4 text-amber-500 animate-bounce" />
                  </div>
                  <div className="my-2.5 flex items-baseline gap-2">
                    <span className={`px-2.5 py-1 text-[10px] font-black font-mono rounded-lg border ${
                      summaryStats.unresolvedAlerts > 0 
                        ? "bg-rose-500/10 border-rose-500/30 text-rose-455 animate-pulse" 
                        : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    }`}>
                      {summaryStats.unresolvedAlerts > 0 ? "ELEVATED" : "OPTIMAL"}
                    </span>
                    <span className="text-xs text-zinc-500 font-mono">CODE</span>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">Real-time model inferences</span>
                </div>

                {/* 5. Camera Status */}
                <div className={`cyber-card metric-card p-5 flex flex-col justify-between border ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-cyan" : "bg-white border-zinc-200 text-zinc-800 shadow-sm"
                }`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">Camera Status</span>
                    <Activity className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="my-2.5">
                    <h3 className="text-2xl font-black font-mono text-cyan-400">
                      {(cameras || []).filter(c => c.status === "online").length} / {(cameras || []).length}
                    </h3>
                    <div className="w-full h-1 bg-zinc-800/80 rounded-full overflow-hidden mt-1.5">
                      <div className="metric-bar-fill bg-cyan-400 h-full rounded-full" style={{ width: `${((cameras || []).filter(c => c.status === "online").length / Math.max(1, (cameras || []).length)) * 100}%` }} />
                    </div>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">RTMP & RTSP channels online</span>
                </div>
              </div>

              {/* MIDDLE ROW: LIVE MONITOR FEED GRID (2/3) & AI ANALYTICS (1/3) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 2/3 COLUMN: LIVE VIDEO FEEDS COMMAND GRID */}
                <div className="lg:col-span-2 space-y-4">
                  <div className={`cyber-card p-5 border ${
                    themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800" : "bg-white border-zinc-200 shadow-sm"
                  }`}>
                    <div className="flex items-center justify-between mb-4 border-b pb-3 border-zinc-800/40">
                      <div>
                        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-250">Live Camera Grid Feeds</h4>
                        <p className="text-[10px] text-zinc-500">Sub-surface computer vision streams</p>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[9px] text-emerald-400 font-mono uppercase tracking-widest animate-pulse">
                        {(cameras || []).filter(c => c.status === "online").length} Streams Active
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(cameras || []).slice(0, 4).map((cam, idx) => (
                        <div
                          key={cam.id}
                          onClick={() => { setSelectedSimCameraId(cam.id); setCurrentTab("simulator"); }}
                          className={`feed-tile relative border rounded-xl overflow-hidden aspect-video group cursor-pointer ${
                            themeMode === "dark" ? "border-zinc-800 bg-[#070709] hover:border-emerald-500/40" : "border-zinc-200 bg-zinc-100 hover:border-emerald-500"
                          }`}
                        >
                          <div className="feed-overlay absolute inset-0 bg-[#0c0c0f] opacity-85 transition-opacity flex items-center justify-center">
                            {/* Scanning line indicator */}
                            <div className="animate-scan-line" />
                            
                            {/* Bounding box graphics */}
                            <div className="absolute top-1/4 left-1/3 w-16 h-20 border border-emerald-400/60 flex flex-col justify-between p-1">
                              <span className="text-[8px] font-mono text-emerald-400 bg-black/75 px-1 py-0.5">PRSN-402</span>
                              <span className="text-[8px] font-mono text-emerald-400/90 text-right">98%</span>
                            </div>
                            {idx === 0 && (
                              <div className="absolute bottom-1/3 right-1/4 w-12 h-16 border border-rose-500/80 flex flex-col justify-between p-1 bg-rose-500/5">
                                <span className="text-[7px] font-mono text-white bg-rose-600 px-1 py-0.2">NO MASK</span>
                                <span className="text-[7px] font-mono text-rose-450 text-right">96%</span>
                              </div>
                            )}

                            {/* Camera overlay watermark */}
                            <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/60 rounded text-[8px] font-mono text-zinc-400 flex items-center gap-1.5">
                              <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping" />
                              {cam.name}
                            </div>

                            <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/60 rounded text-[7px] font-mono text-zinc-400">
                              IP: {cam.ipAddress} | Latency: 12ms
                            </div>

                            <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 rounded text-[8px] font-mono text-emerald-400 font-bold uppercase">
                              {cam.status}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 1/3 COLUMN: AI TELEMETRY GRAPH */}
                <div className={`cyber-card p-5 border flex flex-col justify-between ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800" : "bg-white border-zinc-200 shadow-sm"
                }`}>
                  <div>
                    <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-250">Live Traffic Analytics</h4>
                    <p className="text-[10px] text-zinc-500 mb-4">Rolling occupancy trend (24h)</p>
                  </div>
                  
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends}>
                        <defs>
                          <linearGradient id="colorOcc" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={themeMode === "dark" ? "#27272a" : "#e4e4e7"} opacity={0.2} />
                        <XAxis
                          dataKey="timestamp"
                          stroke="#71717a"
                          fontSize={8}
                          tickFormatter={val => new Date(val).toLocaleTimeString([], { hour: "2-digit" })}
                        />
                        <YAxis stroke="#71717a" fontSize={8} />
                        <Area
                          name="Lobby Headcount"
                          type="monotone"
                          dataKey="occupancy"
                          stroke="#10b981"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorOcc)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* BOTTOM ROW: RECENT SECURITY VIOLATIONS + RETRO TERMINAL LOGS + FORECAST PREDICTIONS */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Alerts Ticker */}
                <div className={`cyber-card p-5 border ${themeMode === "dark" ? "bg-[#0b0b0e]/80 border-zinc-800 text-zinc-100 glow-border-rose" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <h4 className="text-xs font-bold uppercase tracking-wider font-mono mb-4 text-zinc-300">Unresolved Perimeter Alerts</h4>
                  <div className="space-y-3">
                    {alerts.filter(a => !a.resolved).slice(0, 3).map(alert => (
                      <div
                        key={alert.id}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-all duration-300 ${
                          themeMode === "dark"
                            ? "bg-[#070709] border-zinc-800/85 hover:border-zinc-700 glow-border-rose"
                            : "bg-zinc-50 border-zinc-250 hover:border-zinc-300"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={`p-1.5 rounded-lg mt-0.5 ${getSeverityColor(alert.severity)}`}>
                            {getAlertIcon(alert.type)}
                          </div>
                          <div className="overflow-hidden">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-zinc-200">{alert.camera_name}</span>
                              <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full ${getSeverityColor(alert.severity)}`}>
                                {alert.type}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-1 font-sans truncate">{alert.message}</p>
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            onClick={() => handleResolveAlert(alert.id)}
                            className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-600 border border-emerald-500/30 text-emerald-400 hover:text-white text-[9px] font-mono font-black rounded-lg cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1"
                          >
                            <CheckCircle className="w-3 h-3" /> RESOLVE
                          </button>
                        </div>
                      </div>
                    ))}
                    {alerts.filter(a => !a.resolved).length === 0 && (
                      <div className="p-8 text-center text-zinc-500 font-mono text-[10px]">
                        No active security threat records logged.
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. System Logs CRT Monitor Ticker */}
                <div className={`cyber-card p-5 border ${themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-emerald crt-overlay" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <h4 className="text-xs font-bold uppercase tracking-wider font-mono mb-4 text-zinc-350 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Edge Telemetry output stdout
                  </h4>
                  
                  <div className="border border-zinc-850 rounded-xl p-3 font-mono text-[9px] space-y-2 h-44 overflow-y-auto bg-[#070709] text-emerald-400/90 shadow-inner">
                    {logs.slice(0, 10).map(log => (
                      <div key={log.id} className="flex items-start gap-1 leading-relaxed animate-fade-in font-mono">
                        <span className="text-zinc-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                        <span className={`font-black ${
                          log.level === "ERROR" ? "text-rose-400" : log.level === "WARNING" ? "text-amber-400" : "text-emerald-400"
                        }`}>
                          [{log.level}]
                        </span>
                        <span className="text-zinc-650">[{log.source}]</span>
                        <span className="text-zinc-300 truncate">{log.message}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Predictive AI analytics */}
                <div className={`cyber-card p-5 border flex flex-col justify-between ${
                  themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-cyan animate-pulse-glow-cyan" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"
                }`}>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-400 mb-2">Predictive AI Coprocessor</h4>
                    <p className="text-[10px] text-zinc-500 mb-4 leading-relaxed font-mono">
                      Next-frame traffic projections & loitering hotspots based on temporal crowd velocities.
                    </p>
                  </div>

                  <div className="space-y-2.5 text-[10px] font-mono text-zinc-400">
                    <div className="flex justify-between border-b pb-1.5 border-zinc-850">
                      <span>Peak Congestion:</span>
                      <span className="font-bold text-zinc-200">19:30 UTC (Aisle 3)</span>
                    </div>
                    <div className="flex justify-between border-b pb-1.5 border-zinc-850">
                      <span>PPE Mask Compliance:</span>
                      <span className="font-bold text-emerald-400">94.2% Rate</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Warning Prediction:</span>
                      <span className="font-bold text-amber-500">Low-Risk Queue Delay</span>
                    </div>
                  </div>

                  <button
                    onClick={() => { setCurrentTab("reports"); handleGenerateAIReport(); }}
                    className="w-full mt-3.5 py-2 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider btn-secondary-glass cursor-pointer text-zinc-200 hover:text-white"
                  >
                    Synthesize Detailed Analysis
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE EDGE SIMULATOR STUDIO */}
          {currentTab === "simulator" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              {/* LEFT CANVAS CAMERA SCREEN */}
              <div className="xl:col-span-2 space-y-4">
                <div className={`cyber-card p-6 border ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-emerald animate-pulse-glow-emerald" : "bg-white border-zinc-200 text-zinc-800 shadow-xl shadow-zinc-100"}`}>
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-500/10 p-2 rounded-xl text-emerald-400 border border-emerald-500/25 shadow-[0_0_15px_rgba(16,185,129,0.15)] animate-pulse-glow-emerald">
                        <CameraIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className={`text-sm font-bold uppercase tracking-wider font-mono ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>
                          Surveillance Stream: {activeCameraObj?.name} ({selectedSimCameraId})
                        </h4>
                        <p className="text-[11px] text-zinc-500 font-mono">
                          Live simulated TFLite inference centroids (Skipping 2 of 3 frames to maintain high latency)
                        </p>
                      </div>
                    </div>

                    {/* Camera Select dropdown */}
                    <select
                      value={selectedSimCameraId}
                      onChange={e => {
                        setSelectedSimCameraId(e.target.value);
                        setSimTempPoly([]);
                        setSimDrawMode("none");
                      }}
                      className={`border rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all ${themeMode === "dark" ? "bg-[#070709] border-zinc-800 text-zinc-300" : "bg-zinc-50 border-zinc-300 text-zinc-800"}`}
                    >
                      {cameras.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Surrounding Video/Canvas Container */}
                  <div className={`relative border rounded-xl overflow-hidden aspect-video transition-all ${themeMode === "dark" ? "bg-[#070709] border-zinc-800 shadow-inner" : "bg-zinc-100 border-zinc-300 shadow-inner"}`}>
                    {/* Glowing vertical scan line */}
                    {isSimulatorRunning && <div className="animate-scan-line" />}

                    {/* Decorative frame corners */}
                    <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-500/30 z-10 pointer-events-none" />
                    <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-500/30 z-10 pointer-events-none" />
                    <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-500/30 z-10 pointer-events-none" />
                    <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-500/30 z-10 pointer-events-none" />

                    <canvas
                      ref={canvasRef}
                      width={640}
                      height={360}
                      onClick={handleCanvasClick}
                      className="w-full h-full object-contain cursor-crosshair-draw relative z-0"
                    />

                    {/* Shutter Effect Flash Overlay */}
                    {shutterEffect && (
                      <div className="absolute inset-0 bg-white/95 z-20 pointer-events-none animate-shutter-flash flex items-center justify-center">
                        <CameraIcon className="w-16 h-16 text-emerald-600 animate-bounce" />
                      </div>
                    )}

                    {/* Simulator state tag overlay */}
                    <div className={`absolute top-4 left-4 backdrop-blur-md px-3 py-1.5 rounded-lg border text-[10px] font-mono font-bold tracking-wider flex items-center gap-2 z-10 ${themeMode === "dark" ? "bg-[#070709]/80 border-zinc-800 text-zinc-300" : "bg-white/80 border-zinc-200 text-zinc-800 shadow-sm"}`}>
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>LOCAL TFLITE INFERENCE ACTIVE</span>
                    </div>

                    {/* Drawing mode instructions overlay */}
                    {simDrawMode !== "none" && (
                      <div className="absolute inset-0 bg-purple-950/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 text-white">
                        <SettingsIcon className="w-12 h-12 text-purple-400 animate-spin mb-4" />
                        <h5 className="text-base font-bold uppercase tracking-wider">
                          Drawing {simDrawMode} boundary polygon
                        </h5>
                        <p className="text-xs text-purple-200 max-w-md mt-2 leading-relaxed">
                          Click exactly 4 coordinates on the canvas workspace below to define the custom {simDrawMode} trigger border.
                        </p>
                        <p className="text-xs text-purple-400 font-mono mt-2">
                          Points drawn: {simTempPoly.length} / 4
                        </p>
                        <button
                          onClick={() => {
                            setSimDrawMode("none");
                            setSimTempPoly([]);
                          }}
                          className="mt-6 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-lg cursor-pointer transition-all"
                        >
                          Abort Drawing Tool
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Simulator operational buttons */}
                  <div className={`mt-4 flex flex-wrap items-center justify-between gap-4 border-t pt-4 text-xs ${themeMode === "dark" ? "border-zinc-800/40 text-zinc-400" : "border-zinc-200 text-zinc-600"}`}>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsSimulatorRunning(!isSimulatorRunning)}
                        className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 text-white ${
                          isSimulatorRunning ? "bg-rose-600 hover:bg-rose-500" : "bg-emerald-500 hover:bg-emerald-600"
                        }`}
                      >
                        {isSimulatorRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        {isSimulatorRunning ? "Freeze Surveillance Simulator" : "Activate Surveillance Simulator"}
                      </button>

                      <button
                        onClick={() => {
                          const original = particlesRef.current;
                          particlesRef.current = original.map(p => ({
                            ...p,
                            x: Math.random() * 100,
                            y: Math.random() * 100,
                            loiteringTime: 0,
                            queueTime: 0
                          }));
                        }}
                        className={`px-4 py-2 font-bold rounded-lg transition-all cursor-pointer ${themeMode === "dark" ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-zinc-200 hover:bg-zinc-300 text-zinc-700"}`}
                      >
                        Respawn People
                      </button>

                      <button
                        onClick={handleCaptureSnapshot}
                        className="px-4 py-2 font-bold rounded-lg transition-all cursor-pointer flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 active:scale-95"
                        title="Capture 1920x1080 HD frame snapshot"
                      >
                        <CameraIcon className="w-4 h-4" />
                        <span>Capture HD Frame</span>
                        {snapshots.length > 0 && (
                          <span className="bg-emerald-950 text-emerald-300 text-[10px] px-1.5 py-0.5 rounded-full font-mono font-extrabold">
                            {snapshots.length}
                          </span>
                        )}
                      </button>
                    </div>

                    <div className={`flex items-center gap-4 font-mono ${themeMode === "dark" ? "text-zinc-400" : "text-zinc-500"}`}>
                      <span>Telemetry output rate: <span className={`${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"} font-bold`}>Every 4s</span></span>
                      <span>FPS: <span className={`${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"} font-bold`}>19.5</span></span>
                    </div>
                  </div>
                </div>

                {/* CAPTURED SNAPSHOTS GALLERY CARD */}
                <div className={`border p-6 rounded-2xl shadow-xl space-y-4 ${themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                  <div className="flex items-center justify-between flex-wrap gap-4 border-b pb-4 border-zinc-800/15">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-emerald-500/15 text-emerald-400 p-2 rounded-xl border border-emerald-500/30">
                        <CameraIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold uppercase tracking-wider font-mono">
                          Captured HD Surveillance Snapshots ({snapshots.length})
                        </h4>
                        <p className="text-xs text-zinc-500">
                          High-resolution 1920x1080 frame captures with embedded TFLite bounding box telemetry
                        </p>
                      </div>
                    </div>

                    {snapshots.length > 0 && (
                      <button
                        onClick={() => setSnapshots([])}
                        className="text-xs text-rose-400 hover:text-rose-300 font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear All Snapshots
                      </button>
                    )}
                  </div>

                  {snapshots.length === 0 ? (
                    <div className={`p-8 rounded-xl border text-center font-mono text-xs space-y-2 ${themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-500" : "bg-zinc-50 border-zinc-200 text-zinc-500"}`}>
                      <CameraIcon className="w-8 h-8 mx-auto opacity-40 text-emerald-500 mb-2" />
                      <p className="font-bold text-zinc-400">No Frame Snapshots Captured Yet</p>
                      <p className="text-[11px] text-zinc-500">
                        Click the "Capture HD Frame" button above while the surveillance stream is running to generate 1080p telemetry snapshots.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      {snapshots.map(snap => (
                        <div
                          key={snap.id}
                          className={`group relative border rounded-xl overflow-hidden transition-all duration-200 hover:border-emerald-500/50 ${
                            themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800" : "bg-zinc-50 border-zinc-200"
                          }`}
                        >
                          {/* Thumbnail Image Container */}
                          <div className="relative aspect-video overflow-hidden bg-black cursor-pointer" onClick={() => setSelectedSnapshot(snap)}>
                            <img
                              src={snap.dataUrl}
                              alt={snap.cameraName}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-xs">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedSnapshot(snap);
                                }}
                                className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                                Inspect Full HD
                              </button>
                              <a
                                href={snap.dataUrl}
                                download={`snapshot-${snap.cameraId}-${Date.now()}.png`}
                                onClick={(e) => e.stopPropagation()}
                                className="p-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
                              >
                                <Download className="w-4 h-4" />
                                Download PNG
                              </a>
                            </div>

                            {/* Badge Overlays */}
                            <div className="absolute top-2 left-2 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400 border border-emerald-500/30 font-bold">
                              {snap.resolution}
                            </div>

                            <div className="absolute top-2 right-2 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-zinc-300 border border-zinc-700">
                              {snap.cameraId}
                            </div>
                          </div>

                          {/* Details Bar */}
                          <div className="p-3 space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-zinc-200 truncate font-mono">{snap.cameraName}</span>
                              <span className="text-[10px] font-mono text-zinc-400">{snap.timestamp.split(',')[1] || snap.timestamp}</span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono border-t pt-2 border-zinc-800/40 text-zinc-400">
                              <span>Tracked: <strong className="text-zinc-200">{snap.activePeopleCount} walkers</strong></span>
                              {snap.maskViolationsCount > 0 ? (
                                <span className="text-rose-400 font-bold flex items-center gap-1">
                                  ⚠️ {snap.maskViolationsCount} No-Mask
                                </span>
                              ) : (
                                <span className="text-emerald-400 font-bold flex items-center gap-1">
                                  ✓ 100% Compliant
                                </span>
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                onClick={() => setSelectedSnapshot(snap)}
                                className="text-[11px] font-mono text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <Maximize2 className="w-3 h-3" /> View
                              </button>
                              <a
                                href={snap.dataUrl}
                                download={`snapshot-${snap.cameraId}-${Date.now()}.png`}
                                className="text-[11px] font-mono text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" /> Save
                              </a>
                              <button
                                onClick={() => setSnapshots(prev => prev.filter(s => s.id !== snap.id))}
                                className="text-[11px] font-mono text-zinc-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer ml-2"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT CONTROLS AND POLYGON TOOLS */}
              <div className="space-y-6">
                {/* Visual zone draw tools */}
                <div className={`cyber-card p-6 border ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-cyan animate-pulse-glow-cyan" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <h4 className="text-sm font-bold uppercase tracking-wider font-mono">
                    Virtual Boundaries Tool
                  </h4>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Surveillance cameras perform spatial computations relative to customized polygonal boundary layers defined on site. Click any option below to define relative bounding layers.
                  </p>

                  <div className="grid grid-cols-1 gap-2 pt-2">
                    <button
                      onClick={() => {
                        setSimDrawMode("restricted");
                        setSimTempPoly([]);
                      }}
                      className={`w-full px-4 py-3 border rounded-xl text-xs font-bold text-left transition-all duration-300 cursor-pointer flex items-center justify-between ${
                        themeMode === "dark"
                          ? "bg-[#070709] hover:bg-rose-950/20 text-zinc-300 hover:text-rose-400 border-zinc-800 hover:border-rose-500/40"
                          : "bg-white hover:bg-rose-50 text-zinc-800 hover:text-rose-600 border-zinc-200 hover:border-rose-350 shadow-sm"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                        Define Restricted Zone (Red)
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setSimDrawMode("queue");
                        setSimTempPoly([]);
                      }}
                      className={`w-full px-4 py-3 border rounded-xl text-xs font-bold text-left transition-all duration-300 cursor-pointer flex items-center justify-between ${
                        themeMode === "dark"
                          ? "bg-[#070709] hover:bg-amber-950/20 text-zinc-300 hover:text-amber-400 border-zinc-800 hover:border-amber-500/40"
                          : "bg-white hover:bg-amber-50 text-zinc-800 hover:text-amber-600 border-zinc-200 hover:border-amber-350 shadow-sm"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                        Define Queue Region (Yellow)
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setSimDrawMode("occupancy");
                        setSimTempPoly([]);
                      }}
                      className={`w-full px-4 py-3 border rounded-xl text-xs font-bold text-left transition-all duration-300 cursor-pointer flex items-center justify-between ${
                        themeMode === "dark"
                          ? "bg-[#070709] hover:bg-blue-950/20 text-zinc-300 hover:text-blue-400 border-zinc-800 hover:border-blue-500/40"
                          : "bg-white hover:bg-blue-50 text-zinc-800 hover:text-blue-600 border-zinc-200 hover:border-blue-350 shadow-sm"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                        Define Headcount Occupancy (Blue)
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className={`pt-2 border-t text-[10px] leading-relaxed font-mono ${themeMode === "dark" ? "border-zinc-800/40 text-zinc-500" : "border-zinc-200 text-zinc-500"}`}>
                    * The ray-casting spatial coordinates drawn here are saved directly into the simulated sqlite DB settings on server.
                  </div>
                </div>

                {/* Particle engine settings sliders */}
                <div className={`cyber-card p-6 border ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-emerald animate-pulse-glow-emerald" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <h4 className="text-sm font-bold uppercase tracking-wider font-mono">
                    Surveillance Environment Tweaks
                  </h4>

                  <div className="space-y-4 text-xs">
                    <div>
                      <div className="flex justify-between mb-1.5 font-mono text-zinc-400">
                        <span>Simulator Walker Count:</span>
                        <span className={`font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>{spawnIntensity + 2} people</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={15}
                        value={spawnIntensity}
                        onChange={e => setSpawnIntensity(Number(e.target.value))}
                        className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between mb-1.5 font-mono text-zinc-400">
                        <span>Walkers speed velocity:</span>
                        <span className={`font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>{simulatorSpeed}x scale</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.5}
                        value={simulatorSpeed}
                        onChange={e => setSimulatorSpeed(Number(e.target.value))}
                        className="w-full accent-emerald-500 h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Health & Safety TFLite Mask Compliance Card */}
                <div className={`cyber-card p-6 border ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-rose animate-pulse-glow-rose" : "bg-white border-zinc-200 text-zinc-850 shadow-xl"}`}>
                  <div className="flex items-center gap-2.5 border-b pb-3 border-zinc-800/20">
                    <ShieldAlert className="w-5 h-5 text-rose-500 animate-pulse" />
                    <div>
                      <h4 className="text-sm font-bold uppercase tracking-wider font-mono">
                        Health & Safety AI Layer
                      </h4>
                      <p className="text-[10px] text-zinc-500 font-mono">
                        TFLite Mask Compliance Engine
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-zinc-400">Enable Mask Detection:</span>
                      <button
                        onClick={() => setEnableMaskCompliance(!enableMaskCompliance)}
                        className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                          enableMaskCompliance
                            ? "bg-[#10b981]/15 text-emerald-400 border border-emerald-500/35"
                            : "bg-zinc-800 text-zinc-400 border border-transparent"
                        }`}
                      >
                        {enableMaskCompliance ? "ACTIVE" : "DISABLED"}
                      </button>
                    </div>

                    {enableMaskCompliance && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-zinc-400">Automated Edge Alerts:</span>
                          <button
                            onClick={() => setAlertOnNonCompliance(!alertOnNonCompliance)}
                            className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                              alertOnNonCompliance
                                ? "bg-rose-500/15 text-rose-400 border border-rose-500/35"
                                : "bg-zinc-800 text-zinc-400 border border-transparent"
                            }`}
                          >
                            {alertOnNonCompliance ? "ALERTS ON" : "ALERTS OFF"}
                          </button>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1.5 font-mono text-zinc-400">
                            <span>Compliance Target Rate:</span>
                            <span className={`font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>{maskComplianceTarget}% of population</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={maskComplianceTarget}
                            onChange={e => setMaskComplianceTarget(Number(e.target.value))}
                            className="w-full accent-rose-500"
                          />
                          <p className="text-[10px] text-zinc-500 font-mono mt-1 leading-relaxed">
                            Controls the percentage of newly spawned walkers that are initialized as wearing protective masks.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CAMERA MANAGEMENT */}
          {currentTab === "cameras" && (
            <div className="space-y-8">
              {/* Form to add a new edge cam */}
              <div className={`border p-6 rounded-2xl shadow-xl ${themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                <h4 className="text-sm font-bold mb-4 font-mono uppercase tracking-wider">
                  Register New Edge Surveillance Node
                </h4>

                <form onSubmit={handleCreateCamera} className="space-y-6 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block mb-1.5 font-bold uppercase tracking-wide text-zinc-400">
                        Camera Name / ID Tag
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Loading Dock Gate A"
                        value={newCamName}
                        onChange={e => setNewCamName(e.target.value)}
                        className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                          themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 font-bold uppercase tracking-wide text-zinc-400">
                        Physical Facility Location
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Warehouse Zone B, Floor 2"
                        value={newCamLocation}
                        onChange={e => setNewCamLocation(e.target.value)}
                        className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                          themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 font-bold uppercase tracking-wide text-zinc-400">
                        Edge Node IP Address (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 192.168.1.144"
                        value={newCamIpAddress}
                        onChange={e => setNewCamIpAddress(e.target.value)}
                        className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                          themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 font-bold uppercase tracking-wide text-zinc-400">
                        Maximum Occupancy Threshold
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={newCamMaxOcc}
                        onChange={e => setNewCamMaxOcc(Number(e.target.value))}
                        className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                          themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 font-bold uppercase tracking-wide text-zinc-400">
                        Loiter Warning Limit (Seconds)
                      </label>
                      <input
                        type="number"
                        required
                        min={10}
                        value={newCamLoiter}
                        onChange={e => setNewCamLoiter(Number(e.target.value))}
                        className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                          themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block mb-1.5 font-bold uppercase tracking-wide text-zinc-400">
                        Checkout wait threshold (Seconds)
                      </label>
                      <input
                        type="number"
                        required
                        min={10}
                        value={newCamWait}
                        onChange={e => setNewCamWait(Number(e.target.value))}
                        className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                          themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      className="px-8 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-98 shadow-[0_0_15px_rgba(16,185,129,0.25)] text-xs"
                    >
                      <Plus className="w-4 h-4" /> Provision Edge Camera Node
                    </button>
                  </div>
                </form>
              </div>

              {/* EDGE NETWORK NODE SCANNER */}
              <div className={`cyber-card p-6 border ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-emerald" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-4 border-zinc-800/30">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
                      <h4 className="text-sm font-bold font-mono uppercase tracking-wider">
                        Edge Network Node Scanner
                      </h4>
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      Discover active, unprovisioned cameras, Jetson Nano, Coral Dev Board, or ESP32-CAM nodes on the local subnet.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-end gap-3 w-full sm:w-auto">
                    {/* Subnet Quick Action Presets */}
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px]">
                      <span className="text-zinc-500 mr-1">PRESETS:</span>
                      {["192.168.1.0/24", "10.0.0.0/24", "172.16.0.0/24", "127.0.0.1"].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setScanSubnet(preset);
                            playUiSound("click", soundEnabled);
                          }}
                          className={`px-2 py-1 rounded border transition-all cursor-pointer ${
                            scanSubnet === preset
                              ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold"
                              : "bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs w-full sm:w-auto justify-end">
                      <div>
                        <input
                          type="text"
                          placeholder="CIDR Subnet Range"
                          value={scanSubnet}
                          onChange={e => setScanSubnet(e.target.value)}
                          className={`px-3 py-1.5 border rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 w-36 font-mono text-center transition-all ${
                            themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                          }`}
                          required
                        />
                      </div>
                      <div>
                        <select
                          value={scanType}
                          onChange={e => setScanType(e.target.value)}
                          className={`px-3 py-1.5 border rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono text-xs transition-all ${
                            themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                          }`}
                        >
                          <option value="all">mDNS & ICMP Sweep</option>
                          <option value="mdns">mDNS Probing Only</option>
                          <option value="ping">ICMP Ping Sweep Only</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          playUiSound("beep", soundEnabled);
                          handleNetworkScan();
                        }}
                        disabled={isScanning}
                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-zinc-800 text-white font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 active:scale-97 shadow-[0_0_15px_rgba(16,185,129,0.2)] font-mono text-xs"
                      >
                        {isScanning ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Scanning...</span>
                          </>
                        ) : (
                          <>
                            <Search className="w-3.5 h-3.5" />
                            <span>Scan Subnet</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Scan Status / Message Banner */}
                {scanError && (
                  <div className="bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl text-rose-400 text-xs font-mono flex items-center gap-2 animate-pulse-glow-rose">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{scanError}</span>
                  </div>
                )}

                {scanSuccessMessage && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-emerald-400 text-xs font-mono flex items-center gap-2 animate-pulse-glow-emerald">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{scanSuccessMessage}</span>
                  </div>
                )}

                {/* SCAN LOADER ANIMATION */}
                {isScanning && (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4 animate-fade-in-up">
                    {/* RADAR EFFECT */}
                    <div className="relative w-24 h-24 flex items-center justify-center rounded-full border border-emerald-500/10 bg-emerald-950/5">
                      {/* Sweep line */}
                      <div className="absolute inset-0 rounded-full border-r border-t border-emerald-500/50 animate-radar-sweep bg-gradient-to-tr from-transparent via-transparent to-emerald-500/10 pointer-events-none" />
                      
                      <div className="absolute inset-0 bg-emerald-500/5 rounded-full border border-emerald-500/20 animate-ping" />
                      <div className="absolute w-16 h-16 bg-emerald-500/10 rounded-full border border-emerald-500/30 animate-pulse" />
                      <div className="relative w-10 h-10 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.5)]">
                        <Activity className="w-5 h-5 animate-pulse" />
                      </div>
                    </div>
                    <div className="text-center space-y-1.5">
                      <p className="text-xs font-bold font-mono text-emerald-400 animate-pulse tracking-wider">
                        [TRANSMITTING SWEEP] BROADCASTING SCAN PACKETS...
                      </p>
                      <p className="text-[10px] text-zinc-500 font-mono">
                        Probing subnet {scanSubnet} on multicast socket (mDNS) & sweeps
                      </p>
                    </div>
                  </div>
                )}

                {/* RESULTS LIST */}
                {!isScanning && scannedDevices.length > 0 && (
                  <div id="subnet-scan-results" className="space-y-4 animate-fade-in-up">
                    {/* DISCOVERED SUBNET REPORT HEADER */}
                    <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                        <span className="font-bold text-emerald-400 uppercase tracking-wider">
                          DISCOVERED SUBNET NODES: <span className="text-white bg-black/40 px-2 py-0.5 rounded border border-emerald-500/30 font-extrabold">{scanSubnet}</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-[10px] text-zinc-400">
                        <span>DISCOVERED: <strong className="text-emerald-400 font-bold">{scannedDevices.length} Hosts</strong></span>
                        <span>PROBE METHOD: <strong className="text-cyan-400 font-bold">{scanType.toUpperCase()}</strong></span>
                      </div>
                    </div>

                    <div className={`overflow-x-auto border rounded-xl ${themeMode === "dark" ? "border-zinc-800 bg-[#0c0c0e]/30" : "border-zinc-200 bg-zinc-50/20"}`}>
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b font-mono text-zinc-500 uppercase font-bold ${themeMode === "dark" ? "bg-zinc-950/40 border-zinc-800/60" : "bg-zinc-50 border-zinc-200"}`}>
                          <th className="p-3.5">IP / Hostname</th>
                          <th className="p-3.5">Device Type</th>
                          <th className="p-3.5">MAC / Vendor</th>
                          <th className="p-3.5">Detected Services</th>
                          <th className="p-3.5">Discovery</th>
                          <th className="p-3.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${themeMode === "dark" ? "divide-zinc-800/40" : "divide-zinc-200/40"}`}>
                        {scannedDevices.map((dev, idx) => (
                          <tr key={idx} className={`transition-colors ${dev.alreadyRegistered ? "opacity-60" : ""} ${themeMode === "dark" ? "hover:bg-zinc-800/20" : "hover:bg-zinc-100/50"}`}>
                            <td className="p-3.5 font-mono space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${dev.alreadyRegistered ? "bg-zinc-500" : "bg-emerald-400 animate-pulse"}`} />
                                <span className={`font-bold ${themeMode === "dark" ? "text-zinc-100" : "text-zinc-800"}`}>{dev.ip}</span>
                              </div>
                              <p className="text-[10px] text-zinc-500 font-normal pl-3">{dev.hostname}</p>
                            </td>
                            <td className="p-3.5 font-mono">
                              <p className={`font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-700"}`}>{dev.model}</p>
                              <p className="text-[10px] text-zinc-500">{dev.vendor}</p>
                            </td>
                            <td className="p-3.5 font-mono text-[10px] text-zinc-400 space-y-0.5">
                              <div>{dev.mac}</div>
                              <div className="text-[9px] text-zinc-500">{dev.vendor}</div>
                            </td>
                            <td className="p-3.5">
                              <div className="flex flex-wrap gap-1">
                                {dev.services.map((service: string, i: number) => (
                                  <span key={i} className={`text-[9px] px-1.5 py-0.5 rounded font-mono border ${
                                    themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-400" : "bg-zinc-50 border-zinc-200 text-zinc-600"
                                  }`}>
                                    {service}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="p-3.5 font-mono text-[10px] text-zinc-400">
                              <span className="flex items-center gap-1">
                                <Zap className="w-3 h-3 text-emerald-400 animate-pulse" /> {dev.method}
                              </span>
                            </td>
                            <td className="p-3.5 text-right">
                              {dev.alreadyRegistered ? (
                                <span className="inline-block text-[10px] font-mono text-zinc-500 bg-zinc-500/10 border border-zinc-500/20 px-2 py-1 rounded">
                                  Registered as {dev.registeredCameraName || "Cam Node"}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewCamName(dev.suggestedName);
                                    setNewCamLocation(dev.suggestedLocation);
                                    setNewCamIpAddress(dev.ip);
                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                  }}
                                  className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/30 rounded font-bold font-mono uppercase text-[10px] transition-all cursor-pointer hover:shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                                >
                                  Pre-populate Form
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

                {/* If scan button hasn't been clicked yet */}
                {!isScanning && scannedDevices.length === 0 && (
                  <div className={`border border-dashed rounded-xl p-8 text-center space-y-2 ${themeMode === "dark" ? "border-zinc-800 bg-zinc-950/20" : "border-zinc-200 bg-zinc-50/50"}`}>
                    <Activity className="w-8 h-8 text-zinc-500 mx-auto animate-pulse" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold font-mono uppercase tracking-wide">Scanner Offline / Idle</p>
                      <p className="text-[10px] text-zinc-500 max-w-sm mx-auto">
                        Trigger a subnet scan using the controls above to probe multicast groups and resolve DNS names of active local devices.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Grid lists of current cameras */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {cameras.map(cam => (
                  <div
                    key={cam.id}
                    className={`border rounded-2xl p-6 shadow-xl space-y-4 relative group ${themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-mono font-bold text-zinc-500">{cam.id}</span>
                      </div>
                      <span className={`w-2.5 h-2.5 rounded-full ${cam.status === "online" ? "bg-emerald-500" : "bg-rose-500 animate-pulse"}`} />
                    </div>

                    <div>
                      <h4 className={`text-sm font-bold truncate ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"}`}>{cam.name}</h4>
                      <p className="text-xs text-zinc-500 font-mono mt-1">{cam.location}</p>
                    </div>

                    <div className={`border-t pt-4 space-y-2 text-[11px] font-mono ${themeMode === "dark" ? "border-zinc-800/60 text-zinc-400" : "border-zinc-200 text-zinc-600"}`}>
                      <div className="flex justify-between">
                        <span>IP Address:</span>
                        <span className={`font-bold ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-700"}`}>{cam.ipAddress}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Max Room Headcount:</span>
                        <span className={`font-bold ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-700"}`}>{cam.maxOccupancy} max</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Loitering Boundary Limit:</span>
                        <span className={`font-bold ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-700"}`}>{cam.loiterThresholdSeconds}s</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Queue Target Limit:</span>
                        <span className={`font-bold ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-700"}`}>{cam.queueThresholdSeconds}s</span>
                      </div>
                    </div>

                    <div className={`border-t pt-4 flex gap-2 ${themeMode === "dark" ? "border-zinc-800/40" : "border-zinc-200"}`}>
                      <button
                        onClick={() => {
                          setSelectedSimCameraId(cam.id);
                          setCurrentTab("simulator");
                        }}
                        className={`flex-1 py-1.5 border text-xs font-bold rounded-lg cursor-pointer transition-all ${
                          themeMode === "dark"
                            ? "bg-[#0c0c0e] hover:bg-emerald-500/10 text-zinc-400 hover:text-emerald-400 border-zinc-800 hover:border-emerald-500/30"
                            : "bg-zinc-50 hover:bg-emerald-50 text-zinc-600 hover:text-emerald-600 border-zinc-200 hover:border-emerald-500/30"
                        }`}
                      >
                        Interactive Studio
                      </button>
                      <button
                        onClick={() => handleDeleteCamera(cam.id)}
                        className={`p-1.5 border rounded-lg cursor-pointer transition-all ${
                          themeMode === "dark"
                            ? "bg-[#0c0c0e] hover:bg-rose-500/15 border-zinc-800 hover:border-rose-500/30 text-zinc-500 hover:text-rose-400"
                            : "bg-zinc-50 hover:bg-rose-50 border-zinc-200 hover:border-rose-300 text-zinc-500 hover:text-rose-600"
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY INCIDENTS / ALERTS TICKER */}
          {currentTab === "alerts" && (
            <div className="space-y-6">
              {/* Search bar & filter */}
              <div className={`border p-4 rounded-2xl flex items-center justify-between gap-4 ${themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 inset-y-0 my-auto text-zinc-500 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search security alerts by camera location or type..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className={`w-full pl-9 pr-4 py-2 border rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                      themeMode === "dark" ? "bg-[#0c0c0e] border-zinc-800 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                    }`}
                  />
                </div>

                <div className="text-xs font-mono text-zinc-400">
                  Total logged violations: <span className={`font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>{filteredAlerts.length}</span>
                </div>
              </div>

              {/* Table listings of incidents */}
              <div className={`border rounded-2xl overflow-hidden shadow-2xl ${themeMode === "dark" ? "bg-[#111113] border-zinc-800" : "bg-white border-zinc-200"}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className={`border-b font-bold uppercase tracking-wider ${themeMode === "dark" ? "bg-[#0c0c0e] text-zinc-400 border-zinc-800" : "bg-zinc-100 text-zinc-600 border-zinc-200"}`}>
                      <tr>
                        <th className="p-4">Timestamp</th>
                        <th className="p-4">Surveillance Camera</th>
                        <th className="p-4">Breach Type</th>
                        <th className="p-4">Incident Message Details</th>
                        <th className="p-4">Risk Level</th>
                        <th className="p-4">Operational Status</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${themeMode === "dark" ? "divide-zinc-800/60" : "divide-zinc-200/60"}`}>
                      {filteredAlerts.map(alert => (
                        <tr
                          key={alert.id}
                          className={`transition-all ${alert.resolved ? "opacity-60" : ""} ${
                            themeMode === "dark" ? "hover:bg-zinc-800/20" : "hover:bg-zinc-100/40"
                          }`}
                        >
                          <td className="p-4 text-zinc-500">
                            {new Date(alert.timestamp).toLocaleDateString()} {new Date(alert.timestamp).toLocaleTimeString()}
                          </td>
                          <td className={`p-4 font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"}`}>{alert.camera_name}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${getSeverityColor(alert.severity)}`}>
                                {alert.type}
                            </span>
                          </td>
                          <td className={`p-4 font-sans max-w-sm ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-600"}`}>{alert.message}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] ${
                              alert.severity === "CRITICAL" ? "bg-rose-500/20 text-rose-400" : "bg-amber-500/20 text-amber-400"
                            }`}>
                              {alert.severity}
                            </span>
                          </td>
                          <td className="p-4">
                            {alert.resolved ? (
                              <span className="text-emerald-400 font-bold flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> Checked: {alert.resolvedBy}
                              </span>
                            ) : (
                              <button
                                onClick={() => handleResolveAlert(alert.id)}
                                className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-600 border border-emerald-500/30 text-emerald-400 hover:text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all"
                              >
                                Clear Threat
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {filteredAlerts.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-zinc-500 font-mono">
                            No security incidents matches your search criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AI OPERATIONAL REPORTS */}
          {currentTab === "reports" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Generate prompt trigger card */}
              <div className={`border p-6 rounded-2xl shadow-xl space-y-4 ${themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-xl text-emerald-400 w-fit">
                  <Zap className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h4 className={`text-base font-bold ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"}`}>Gemini operational reports</h4>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Uses Google Gemini v3.5 AI algorithm to look across loitering alert times, queue congestion data, and crowd densities to compile professional intelligence reports instantly.
                  </p>
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    onClick={handleGenerateAIReport}
                    disabled={aiReportLoading}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-lg transition-all cursor-pointer flex justify-center items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-98"
                  >
                    {aiReportLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Analyzing Crowd Telemetry...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" /> Synthesize AI Report
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentTab("settings");
                      setActiveSettingsSection("security");
                      playUiSound("click", soundEnabled);
                    }}
                    className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 font-mono text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 hover:border-cyan-500/40"
                  >
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Configure Gemini API Key (Secrets)</span>
                  </button>
                </div>

                <div className={`border-t pt-4 text-[10px] leading-relaxed font-mono ${themeMode === "dark" ? "border-zinc-800/40 text-zinc-500" : "border-zinc-200 text-zinc-500"}`}>
                  * Reports are produced server-side proxying your GEMINI_API_KEY from environment variables securely.
                </div>
              </div>

              {/* Rendered markdown sheet */}
              <div className={`lg:col-span-2 border rounded-2xl p-8 shadow-2xl space-y-6 ${themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                <div className={`flex items-center justify-between border-b pb-4 ${themeMode === "dark" ? "border-zinc-800" : "border-zinc-200"}`}>
                  <div>
                    <h3 className={`text-sm font-bold uppercase tracking-wider font-mono ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"}`}>
                      Generated Operations Brief
                    </h3>
                    <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                      Model: gemini-3.5-flash | Safe-Frame Context Approved
                    </p>
                  </div>
                  {aiReportText && (
                    <button
                      onClick={() => alert("Ready to print or save to enterprise file system.")}
                      className={`px-3 py-1.5 border text-xs font-bold rounded-lg cursor-pointer ${
                        themeMode === "dark" ? "bg-[#0c0c0e] hover:bg-zinc-800 border-zinc-800 text-zinc-400" : "bg-zinc-50 hover:bg-zinc-100 border-zinc-350 text-zinc-600"
                      }`}
                    >
                      Export PDF / CSV
                    </button>
                  )}
                </div>

                <div className="min-h-64 flex flex-col justify-center">
                  {aiReportText ? (
                    <div className={`font-sans text-xs leading-relaxed whitespace-pre-wrap space-y-4 ${themeMode === "dark" ? "text-zinc-300" : "text-zinc-600"}`}>
                      {aiReportText}
                    </div>
                  ) : (
                    <div className="text-center p-8 space-y-3">
                      <FileText className="w-12 h-12 text-zinc-600 mx-auto" />
                      <p className="text-xs text-zinc-500 font-mono">
                        No operations report generated yet. Click "Synthesize AI Report" to prompt Gemini.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentTab === "health" && (
            <div className="space-y-8 animate-fade-in-up">
              {/* CPU, Memory, and Telemetry cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className={`cyber-card p-6 border space-y-3 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-cyan animate-pulse-glow-cyan" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">Edge Frame Processing CPU</span>
                    <Cpu className="w-5 h-5 text-cyan-400" />
                  </div>
                  <h3 className={`text-2xl font-black font-mono ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>
                    31.5% <span className="text-xs font-normal text-zinc-500 font-sans">average load</span>
                  </h3>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${themeMode === "dark" ? "bg-zinc-900" : "bg-zinc-100"}`}>
                    <div className="bg-cyan-500 h-full rounded-full shadow-[0_0_8px_rgba(6,182,212,0.6)]" style={{ width: "31.5%" }} />
                  </div>
                  <p className="text-[10px] text-zinc-500 font-mono">Optimized via TFLite XNNPACK Delegate</p>
                </div>

                <div className={`cyber-card p-6 border space-y-3 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-emerald animate-pulse-glow-emerald" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">ARM LPDDR5 RAM</span>
                    <SettingsIcon className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h3 className={`text-2xl font-black font-mono ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>
                    42.8% <span className="text-xs font-normal text-zinc-500 font-sans">of 8GB allocated</span>
                  </h3>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${themeMode === "dark" ? "bg-zinc-900" : "bg-zinc-100"}`}>
                    <div className="bg-emerald-500 h-full rounded-full shadow-[0_0_8px_rgba(16,185,129,0.6)]" style={{ width: "42.8%" }} />
                  </div>
                  <p className="text-[10px] text-zinc-500 font-mono">Low-footprint image matrix buffer</p>
                </div>

                <div className={`cyber-card p-6 border space-y-3 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100 glow-border-emerald animate-pulse-glow-emerald" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"}`}>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-wider">Edge Nodes Online Status</span>
                    <Zap className="w-5 h-5 text-emerald-400 animate-pulse" />
                  </div>
                  <h3 className={`text-2xl font-black font-mono ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-850"}`}>
                    3 Active <span className="text-xs font-normal text-zinc-500 font-sans">Reporting</span>
                  </h3>
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]" />
                    <span className="text-[10px] text-emerald-400 font-mono">R-Pi 5 & NUCs healthy</span>
                  </div>
                </div>
              </div>

              {/* Central Logs Terminal Output */}
              <div className={`cyber-card p-6 border ${themeMode === "dark" ? "bg-[#0a0a0c]/90 border-zinc-800 text-zinc-100 glow-border-emerald crt-overlay" : "bg-white border-zinc-200 text-zinc-800 shadow-2xl shadow-zinc-200/50"}`}>
                <div className={`flex items-center justify-between border-b pb-4 mb-4 flex-wrap gap-4 ${themeMode === "dark" ? "border-zinc-800/80" : "border-zinc-200"}`}>
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-emerald-400 animate-pulse" />
                      <h4 className="text-xs font-mono font-black uppercase tracking-wider text-zinc-300">Edge Operational Log Ticker (Live Stream)</h4>
                    </div>

                    {/* Log Filter Input */}
                    <div className="relative">
                      <Search className="w-3 h-3 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Filter log output..."
                        value={logFilterQuery}
                        onChange={(e) => setLogFilterQuery(e.target.value)}
                        className={`pl-8 pr-7 py-1.5 rounded-xl border text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 w-52 transition-all ${
                          themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}
                      />
                      {logFilterQuery && (
                        <button
                          onClick={() => setLogFilterQuery("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 text-[10px] font-bold font-mono"
                          title="Clear search"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-xl border font-mono ${themeMode === "dark" ? "bg-zinc-950/80 border-zinc-850 text-zinc-500" : "bg-zinc-50 border-zinc-200 text-zinc-500"}`}>
                    Gstreamer & TFLite standard output
                  </span>
                </div>

                <div className={`border rounded-xl p-4 font-mono text-[10px] space-y-2 h-64 overflow-y-auto ${themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-emerald-400/90 shadow-inner" : "bg-zinc-50 border-zinc-200 text-zinc-600 shadow-inner"}`}>
                  {logs
                    .filter(log => {
                      if (!logFilterQuery) return true;
                      const q = logFilterQuery.toLowerCase();
                      return (
                        log.message.toLowerCase().includes(q) ||
                        log.source.toLowerCase().includes(q) ||
                        log.level.toLowerCase().includes(q)
                      );
                    })
                    .map(log => (
                      <div key={log.id} className="flex items-start gap-2 leading-relaxed animate-fade-in font-mono">
                        <span className="text-zinc-500">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                        <span className={`font-black ${
                          log.level === "ERROR" ? "text-rose-400" : log.level === "WARNING" ? "text-amber-400" : "text-emerald-400"
                        }`}>
                          [{log.level}]
                        </span>
                        <span className="text-zinc-500">[{log.source}]</span>
                        <span className={`${themeMode === "dark" ? "text-zinc-300" : "text-zinc-700"}`}>{log.message}</span>
                      </div>
                    ))}
                  {logs.filter(log => {
                    if (!logFilterQuery) return true;
                    const q = logFilterQuery.toLowerCase();
                    return (
                      log.message.toLowerCase().includes(q) ||
                      log.source.toLowerCase().includes(q) ||
                      log.level.toLowerCase().includes(q)
                    );
                  }).length === 0 && (
                    <div className="text-center py-16 text-zinc-500 font-mono text-[11px]">
                      No matching log lines found. Try adjusting your query or click ✕.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: CENTRAL SYSTEM SETTINGS */}
          {currentTab === "settings" && settings && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-fade-in-up">
              
              {/* Settings navigation sidebar */}
              <div className="space-y-1">
                {(["general", "ai", "email", "database", "security", "notifications", "users", "api"] as const).map(section => (
                  <button
                    key={section}
                    onClick={() => setActiveSettingsSection(section)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase transition-all duration-300 cursor-pointer border ${
                      activeSettingsSection === section
                        ? "bg-[#111115] text-cyan-400 border-zinc-800 shadow-[0_0_12px_rgba(6,182,212,0.08)] border-l-4 border-l-cyan-500 scale-[1.02]"
                        : "text-zinc-550 border-transparent hover:text-zinc-300 hover:bg-[#0f0f12]/40"
                    }`}
                  >
                    {section} Settings
                  </button>
                ))}
              </div>

              {/* Settings forms viewport */}
              <div className="md:col-span-3">
                {activeSettingsSection === "general" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      General Settings
                    </h4>
                    <div>
                      <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">System Brand Name</label>
                      <input
                        type="text"
                        value={settings.systemName}
                        onChange={e => handleUpdateSettings({ systemName: e.target.value })}
                        className={`w-full px-4 py-2 rounded-xl border text-xs focus:outline-none transition-all duration-300 ${
                          themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200 focus:border-cyan-500" : "bg-zinc-50 border-zinc-300 text-zinc-800 focus:border-cyan-500"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">Global Web Server Port</label>
                      <input
                        type="number"
                        disabled
                        value={3000}
                        className="w-full px-4 py-2 rounded-xl border text-xs bg-zinc-900/60 border-zinc-850 text-zinc-500 cursor-not-allowed font-mono"
                      />
                    </div>
                  </div>
                )}

                {activeSettingsSection === "ai" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      TFLite AI Inference Settings
                    </h4>
                    <div className="space-y-4 text-xs">
                      <div>
                        <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">TFLite Delegate</label>
                        <select className={`w-full px-4 py-2 rounded-xl border text-xs ${
                          themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}>
                          <option>XNNPACK ARM Neon Delegate</option>
                          <option>GPU Acceleration (DirectML)</option>
                          <option>NPU Core (Neural Core 1.0)</option>
                        </select>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1.5">
                          <span className="font-bold uppercase text-zinc-400 text-[10px]">Mask Compliance Target</span>
                          <span className="text-emerald-450 font-bold">{maskComplianceTarget}%</span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={100}
                          value={maskComplianceTarget}
                          onChange={e => setMaskComplianceTarget(Number(e.target.value))}
                          className="w-full accent-emerald-500 h-1.5 bg-zinc-850 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsSection === "email" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      Email Alert Configuration
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">Incident Alert email recipients</label>
                        <input
                          type="email"
                          value={settings.notificationEmail}
                          onChange={e => handleUpdateSettings({ notificationEmail: e.target.value })}
                          className={`w-full px-4 py-2 rounded-xl border text-xs focus:outline-none transition-all duration-300 ${
                            themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200 focus:border-cyan-500" : "bg-zinc-50 border-zinc-300 text-zinc-800 focus:border-cyan-500"
                          }`}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">SMTP Central Mail Server</label>
                          <input
                            type="text"
                            value={settings.smtpServer}
                            onChange={e => handleUpdateSettings({ smtpServer: e.target.value })}
                            className={`w-full px-4 py-2 rounded-xl border text-xs focus:outline-none transition-all duration-300 ${
                              themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200 focus:border-cyan-500" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">SMTP Connection Port</label>
                          <input
                            type="number"
                            value={settings.smtpPort}
                            onChange={e => handleUpdateSettings({ smtpPort: Number(e.target.value) })}
                            className={`w-full px-4 py-2 rounded-xl border text-xs focus:outline-none transition-all duration-300 ${
                              themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200 focus:border-cyan-500" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsSection === "database" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      Database & Telemetry Retention
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">Central Telemetry Retention (Days)</label>
                        <input
                          type="number"
                          value={settings.retentionDays}
                          onChange={e => handleUpdateSettings({ retentionDays: Number(e.target.value) })}
                          className={`w-full px-4 py-2 rounded-xl border text-xs focus:outline-none transition-all duration-300 ${
                            themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200 focus:border-cyan-500" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                          }`}
                        />
                        <p className="text-[9px] mt-1.5 leading-relaxed text-zinc-500">
                          * Automated cleanup cron job periodically executes database cleaning for records older than the target value.
                        </p>
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button className="px-3.5 py-1.5 btn-secondary-glass rounded-xl text-[10px] font-mono font-bold text-zinc-300">
                          Trigger DB Backup
                        </button>
                        <button className="px-3.5 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-455 hover:bg-rose-600 hover:text-white rounded-xl text-[10px] font-mono font-bold transition-all">
                          Clean Database
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsSection === "security" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      Security & Encrypted Cryptokeys
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block mb-1.5 font-bold uppercase text-zinc-400 text-[10px]">Operator Session Timeout</label>
                        <select className={`w-full px-4 py-2 rounded-xl border text-xs ${
                          themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                        }`}>
                          <option>1 Hour (Default)</option>
                          <option>4 Hours</option>
                          <option>12 Hours</option>
                        </select>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="font-bold uppercase text-zinc-400 text-[10px]">Google Gemini API Key (Secrets)</label>
                          <span className={`text-[10px] font-mono font-bold ${settings.geminiApiKey ? "text-emerald-400" : "text-amber-400"}`}>
                            {settings.geminiApiKey ? "✓ API KEY CONFIGURED" : "⚠️ UNCONFIGURED (LOCAL FALLBACK)"}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <input
                              type={showPassword ? "text" : "password"}
                              placeholder="AIzaSy..."
                              value={settings.geminiApiKey || ""}
                              onChange={e => handleUpdateSettings({ geminiApiKey: e.target.value })}
                              className={`w-full px-4 py-2.5 rounded-xl border text-xs font-mono focus:outline-none transition-all ${
                                themeMode === "dark" ? "bg-[#070709] border-zinc-850 text-zinc-200 focus:border-cyan-500" : "bg-zinc-50 border-zinc-300 text-zinc-800"
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              playUiSound("success", soundEnabled);
                              alert("Gemini API Key saved successfully! Live Gemini 2.5 Flash operational reports unlocked.");
                            }}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-mono font-bold text-xs rounded-xl transition-all cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.3)] flex items-center gap-1.5"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Save Secret</span>
                          </button>
                        </div>
                        <p className="text-[10px] text-zinc-500 font-mono mt-2 leading-relaxed">
                          Enter your key to unlock live Google Gemini 2.5 Flash intelligence reports and traffic predictions. Obtain a free key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-cyan-400 underline font-bold">Google AI Studio</a>.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsSection === "notifications" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      Notification Rules
                    </h4>
                    <div className="space-y-3 text-xs font-mono text-zinc-400">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded border-zinc-800 bg-[#070709] text-cyan-500 focus:ring-0" />
                        <span>Trigger audio buzzer on CRITICAL threat</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" defaultChecked className="rounded border-zinc-800 bg-[#070709] text-cyan-500 focus:ring-0" />
                        <span>Trigger instant email notifications on restricted zone entry</span>
                      </label>
                    </div>
                  </div>
                )}

                {activeSettingsSection === "users" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      User Operator Profiles
                    </h4>
                    <div className="text-xs space-y-2.5">
                      <div className="flex justify-between border-b pb-2 border-zinc-850">
                        <span>admin (System Administrator)</span>
                        <span className="text-cyan-450 font-bold uppercase text-[9px]">ACTIVE</span>
                      </div>
                      <div className="flex justify-between">
                        <span>operator-02 (Operational Officer)</span>
                        <span className="text-zinc-600 font-bold uppercase text-[9px]">OFFLINE</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsSection === "api" && (
                  <div className={`cyber-card p-6 border space-y-4 ${themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-850 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"}`}>
                    <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-cyan-455 border-b pb-2 border-zinc-850">
                      API Link Tokens
                    </h4>
                    <div className="space-y-3">
                      <p className="text-[10px] text-zinc-500 font-mono">
                        Link your Edge Vision HUD telemetry output to third-party dashboards or home assistants using standard HTTP REST packets.
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                          className="w-full px-3 py-1.5 bg-[#070709] border border-zinc-850 text-[10px] font-mono text-zinc-400 rounded-lg"
                        />
                        <button className="px-3.5 py-1.5 btn-primary-glow text-white text-[10px] font-bold rounded-lg font-mono flex-shrink-0">
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Persist state message */}
                <div className="mt-4 flex justify-between items-center text-[10px] font-mono text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 px-4 py-2.5 rounded-xl animate-pulse-glow-emerald">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5" /> Core configuration options persisted locally
                  </span>
                </div>
              </div>
            </div>
          )}

          {currentTab === "overview" && (
            <FacilityOverview
              cameras={cameras}
              alerts={alerts}
              trends={trends}
              themeMode={themeMode}
              token={token}
              onNavigateToSimulator={(cameraId) => {
                setSelectedSimCameraId(cameraId);
                setCurrentTab("simulator");
              }}
              onNavigateToLogs={(query) => {
                setLogFilterQuery(query);
                setCurrentTab("health");
              }}
              onUpdateCameraCoordinates={handleUpdateCameraCoordinates}
            />
          )}
        </div>
      </TelemetryErrorBoundary>
      </main>

      {/* AI COMMAND COPROCESSOR HUD MODAL */}
      {isAiAssistantOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-end animate-fade-in">
          <div className={`w-full max-w-lg h-full border-l flex flex-col justify-between shadow-2xl relative ${
            themeMode === "dark" ? "bg-[#09090c] border-zinc-800 text-zinc-150" : "bg-white border-zinc-200 text-zinc-800"
          }`}>
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b flex items-center justify-between border-zinc-800/40">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/25 animate-pulse-glow-cyan">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-xs sm:text-sm font-mono tracking-wider">AI COMMAND COPROCESSOR</h3>
                  <p className="text-[9px] text-zinc-550 font-mono">Operator session: ACTIVE</p>
                </div>
              </div>
              <button
                onClick={() => setIsAiAssistantOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Action Directive Pills */}
            <div className="p-3 border-b border-zinc-800/40 bg-zinc-950/60">
              <p className="text-[8px] font-mono text-zinc-500 uppercase tracking-widest mb-2 font-bold">
                Quick Action Directives
              </p>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[9px]">
                <button
                  onClick={() => {
                    setAiAssistantPrompt("Run full system hardware health audit and check node status");
                    playUiSound("click", soundEnabled);
                  }}
                  className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-cyan-500/40 text-zinc-300 hover:text-cyan-400 text-left transition-all cursor-pointer truncate"
                >
                  ⚡ Hardware Audit
                </button>
                <button
                  onClick={() => {
                    setAiAssistantPrompt("Analyze mask compliance violations across all cameras");
                    playUiSound("click", soundEnabled);
                  }}
                  className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-cyan-500/40 text-zinc-300 hover:text-cyan-400 text-left transition-all cursor-pointer truncate"
                >
                  😷 Mask Violations
                </button>
                <button
                  onClick={() => {
                    setAiAssistantPrompt("Check queue wait times and loitering bottlenecks");
                    playUiSound("click", soundEnabled);
                  }}
                  className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-cyan-500/40 text-zinc-300 hover:text-cyan-400 text-left transition-all cursor-pointer truncate"
                >
                  ⏱️ Queue Analysis
                </button>
                <button
                  onClick={() => {
                    setAiAssistantPrompt("Summarize 24-hour crowd density trends");
                    playUiSound("click", soundEnabled);
                  }}
                  className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-cyan-500/40 text-zinc-300 hover:text-cyan-400 text-left transition-all cursor-pointer truncate"
                >
                  📊 Crowd Trends
                </button>
              </div>
            </div>

            {/* Chat Thread Console Area */}
            <div className="p-5 flex-1 overflow-y-auto space-y-4 font-mono text-[11px] leading-relaxed">
              <div className="p-3.5 rounded-xl border border-cyan-500/10 bg-[#060608] text-cyan-400/90 font-mono">
                [COPROCESSOR GATEWAY ESTABLISHED]<br/>
                Operator: admin authenticated.<br/>
                Ready for query. Ask about traffic hotspots, system status, or generate security audits.
              </div>

              {aiAssistantResponses.map((msg, i) => (
                <div 
                  key={i} 
                  className={`p-3 rounded-xl border ${
                    msg.role === "user" 
                      ? "bg-[#111115] border-zinc-850 text-zinc-350 self-end ml-12"
                      : "bg-[#060608]/90 border-cyan-900/20 text-cyan-400 mr-12"
                  }`}
                >
                  <p className="text-[9px] text-zinc-550 uppercase tracking-widest mb-1.5 font-bold">
                    {msg.role === "user" ? "■ OPERATOR DIRECTIVE" : "■ COPROCESSOR RESPONSE"}
                  </p>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              ))}

              {aiAssistantLoading && (
                <div className="flex items-center gap-2 text-cyan-500 animate-pulse font-bold">
                  <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-ping" />
                  Generating model summary...
                </div>
              )}
            </div>

            {/* Input Bar Footer */}
            <div className="p-4 border-t border-zinc-800/40 bg-[#060608]/50">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ask AI command center..."
                  value={aiAssistantPrompt}
                  onChange={e => setAiAssistantPrompt(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleQueryAiAssistant()}
                  className={`flex-1 px-4 py-2.5 rounded-xl border text-xs focus:outline-none transition-all duration-300 font-mono ${
                    themeMode === "dark" 
                      ? "bg-[#09090b] border-zinc-800 text-zinc-200 focus:border-cyan-500" 
                      : "bg-white border-zinc-300 text-zinc-800 focus:border-cyan-500"
                  }`}
                />
                <button
                  onClick={handleQueryAiAssistant}
                  disabled={aiAssistantLoading || !aiAssistantPrompt.trim()}
                  className="px-4 py-2.5 btn-primary-glow text-white text-xs font-mono font-bold rounded-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  EXECUTE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HIGH-RES SNAPSHOT INSPECTION MODAL */}
      {selectedSnapshot && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 animate-fade-in">
          <div className={`relative w-full max-w-5xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
            themeMode === "dark" ? "bg-[#111113] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"
          }`}>
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b flex items-center justify-between border-zinc-800/40">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/15 text-emerald-400 rounded-xl border border-emerald-500/30">
                  <CameraIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base font-mono">
                    HIGH-RES SNAPSHOT INSPECTION
                  </h3>
                  <p className="text-xs text-zinc-400 font-mono">
                    {selectedSnapshot.cameraName} ({selectedSnapshot.cameraId}) • Captured {selectedSnapshot.timestamp}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={selectedSnapshot.dataUrl}
                  download={`snapshot-${selectedSnapshot.cameraId}-${Date.now()}.png`}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg"
                >
                  <Download className="w-4 h-4" />
                  Download Full HD PNG
                </a>
                <button
                  onClick={() => setSelectedSnapshot(null)}
                  className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Image Display */}
            <div className="p-4 sm:p-6 flex-1 overflow-auto bg-black flex items-center justify-center min-h-[300px]">
              <img
                src={selectedSnapshot.dataUrl}
                alt="High-Res Surveillance Frame"
                className="w-full h-auto max-h-[65vh] object-contain rounded-lg border border-zinc-800 shadow-2xl"
              />
            </div>

            {/* Modal Footer Metadata */}
            <div className={`p-4 sm:p-6 border-t grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono ${
              themeMode === "dark" ? "border-zinc-800/40 bg-[#0c0c0e]" : "border-zinc-200 bg-zinc-50"
            }`}>
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">Frame Resolution</span>
                <span className="font-bold text-emerald-400">{selectedSnapshot.resolution}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">Tracked Walkers</span>
                <span className="font-bold text-zinc-200">{selectedSnapshot.activePeopleCount} detected</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">Mask Non-Compliance</span>
                <span className={`font-bold ${selectedSnapshot.maskViolationsCount > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                  {selectedSnapshot.maskViolationsCount > 0 ? `${selectedSnapshot.maskViolationsCount} Violations` : "0 Non-Compliant"}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">Inference Engine</span>
                <span className="font-bold text-sky-400">TFLite v2.14 Edge GPU</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE CCTV CAMERA FEED INSPECTION MODAL */}
      {cctvModalCamera && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in">
          <div className={`relative w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col ${
            themeMode === "dark" ? "bg-[#0b0b0e] border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800"
          }`}>
            {/* CCTV Modal Header */}
            <div className="p-4 border-b flex items-center justify-between border-zinc-800/40">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/15 text-emerald-400 rounded-xl border border-emerald-500/30">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm font-mono flex items-center gap-2">
                    {cctvModalCamera.name} <span className="text-[10px] text-emerald-400 font-normal">[{cctvModalCamera.id}]</span>
                  </h3>
                  <p className="text-[10px] text-zinc-400 font-mono">
                    IP: {cctvModalCamera.ipAddress} · Location: {cctvModalCamera.location}
                  </p>
                </div>
              </div>

              {/* CCTV Filter Selector */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-zinc-950/80 rounded-xl border border-zinc-800 text-[9px] font-mono">
                  <button
                    onClick={() => { setCctvFilterMode("normal"); playUiSound("click", soundEnabled); }}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${cctvFilterMode === "normal" ? "bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30" : "text-zinc-500 hover:text-zinc-300"}`}
                  >
                    RGB Normal
                  </button>
                  <button
                    onClick={() => { setCctvFilterMode("nightvision"); playUiSound("click", soundEnabled); }}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${cctvFilterMode === "nightvision" ? "bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30" : "text-zinc-500 hover:text-zinc-300"}`}
                  >
                    🟢 NightVision
                  </button>
                  <button
                    onClick={() => { setCctvFilterMode("thermal"); playUiSound("click", soundEnabled); }}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${cctvFilterMode === "thermal" ? "bg-rose-500/20 text-rose-400 font-bold border border-rose-500/30" : "text-zinc-500 hover:text-zinc-300"}`}
                  >
                    🔴 Thermal
                  </button>
                </div>

                <button
                  onClick={() => setCctvModalCamera(null)}
                  className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Video Viewport Container with scanlines and dynamic filter */}
            <div className="relative aspect-video bg-[#060608] overflow-hidden flex items-center justify-center">
              <div className={`absolute inset-0 transition-all duration-300 ${
                cctvFilterMode === "nightvision" ? "filter-nightvision" : cctvFilterMode === "thermal" ? "filter-thermal" : ""
              }`}>
                {/* Stream Canvas Graphic */}
                <div className="absolute inset-0 bg-[#0c0c10] flex items-center justify-center">
                  <div className="animate-scan-line" />
                  
                  {/* Bounding box graphics */}
                  <div className="absolute top-1/3 left-1/4 w-24 h-32 border-2 border-emerald-400/80 p-1 flex flex-col justify-between">
                    <span className="text-[9px] font-mono text-emerald-400 bg-black/80 px-1 font-bold">PRSN-701</span>
                    <span className="text-[9px] font-mono text-emerald-400 text-right">98.4%</span>
                  </div>

                  <div className="absolute bottom-1/4 right-1/3 w-20 h-28 border-2 border-rose-500/90 p-1 flex flex-col justify-between bg-rose-500/10">
                    <span className="text-[8px] font-mono text-white bg-rose-600 px-1 font-bold">NO MASK</span>
                    <span className="text-[8px] font-mono text-rose-400 text-right">95.2%</span>
                  </div>

                  <p className="text-zinc-500 font-mono text-xs text-center">
                    [LIVE STREAMING AT 30 FPS]<br />
                    TFLite Object Detection Active
                  </p>
                </div>
              </div>

              {/* Watermarks */}
              <div className="absolute top-3 left-3 px-3 py-1 bg-black/75 backdrop-blur-md rounded-xl text-[10px] font-mono text-emerald-400 border border-emerald-500/30 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                STREAM ACTIVE · 1080p FULL HD
              </div>

              <div className="absolute bottom-3 right-3 px-3 py-1 bg-black/75 backdrop-blur-md rounded-xl text-[10px] font-mono text-zinc-300 border border-zinc-800">
                LATENCY: 14ms · CODEC: H.264
              </div>
            </div>

            {/* Modal Controls Footer */}
            <div className="p-4 border-t border-zinc-800/40 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-4 text-zinc-400 text-[11px]">
                <span>Max Capacity: <strong className="text-zinc-200">{cctvModalCamera.maxOccupancy}</strong></span>
                <span>Loiter Limit: <strong className="text-amber-400">{cctvModalCamera.loiterThresholdSeconds}s</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSelectedSimCameraId(cctvModalCamera.id);
                    setCctvModalCamera(null);
                    setCurrentTab("simulator");
                    playUiSound("click", soundEnabled);
                  }}
                  className="px-4 py-2 btn-primary-glow text-white text-xs font-bold font-mono rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  OPEN IN SIMULATOR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

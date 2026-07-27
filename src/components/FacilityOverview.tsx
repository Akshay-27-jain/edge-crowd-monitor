import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Camera, Alert, TelemetryEntry } from "../types";
import {
  Video,
  MapPin,
  AlertTriangle,
  TrendingUp,
  Terminal,
  Activity,
  Compass,
  X,
  Clock,
  Users,
  Radio
} from "lucide-react";

interface FacilityOverviewProps {
  cameras: Camera[];
  alerts: Alert[];
  trends: TelemetryEntry[];
  themeMode: "dark" | "light";
  token: string | null;
  onNavigateToSimulator: (cameraId: string) => void;
  onNavigateToLogs: (filterQuery: string) => void;
  onUpdateCameraCoordinates: (cameraId: string, x: number, y: number) => Promise<void>;
}

const DEFAULT_COORDS: Record<string, { x: number; y: number; section: string }> = {
  "CAM-01": { x: 30, y: 55, section: "Central Lobby Atrium" },
  "CAM-02": { x: 55, y: 30, section: "Secure Bank Vault" },
  "CAM-03": { x: 75, y: 70, section: "Retail checkout registers" }
};

const ZONES = [
  {
    id: "server",
    points: "20,20 280,20 280,180 20,180",
    label: "SERVER CO-LOCATION & UPS ROOM",
    labelX: 150,
    labelY: 45,
    hover: "Hardware Co-Location Control Room (Top-Left)",
    dark: "fill-cyan-500/[0.03] hover:fill-cyan-500/[0.1] stroke-cyan-500/30 hover:stroke-cyan-400/70",
    light: "fill-cyan-500/[0.02] hover:fill-cyan-500/[0.08] stroke-cyan-500/40 hover:stroke-cyan-500/80"
  },
  {
    id: "lobby",
    points: "20,180 440,180 440,480 20,480",
    label: "MAIN ENTRANCE / LOBBY ATRIUM",
    labelX: 230,
    labelY: 210,
    hover: "Central Lobby & Main Elevator Core (Center-Left)",
    dark: "fill-emerald-500/[0.03] hover:fill-emerald-500/[0.1] stroke-emerald-500/30 hover:stroke-emerald-400/70",
    light: "fill-emerald-500/[0.02] hover:fill-emerald-500/[0.08] stroke-emerald-500/40 hover:stroke-emerald-500/80"
  },
  {
    id: "vault",
    points: "280,20 540,20 540,180 280,180",
    label: "[RESTRICTED] SECURE VAULT ZONE",
    labelX: 410,
    labelY: 45,
    hover: "Vault Restricted Depository (Top-Center)",
    dark: "fill-rose-500/[0.03] hover:fill-rose-500/[0.1] stroke-rose-500/35 hover:stroke-rose-400/70",
    light: "fill-rose-500/[0.02] hover:fill-rose-500/[0.08] stroke-rose-500/40 hover:stroke-rose-500/80",
    labelClass: "fill-rose-500/70"
  },
  {
    id: "retail",
    points: "440,180 780,180 780,480 440,480",
    label: "RETAIL aisle & CHECKOUT REGISTERS",
    labelX: 610,
    labelY: 210,
    hover: "Checkout Registers & Transaction Isle (Bottom-Right)",
    dark: "fill-amber-500/[0.03] hover:fill-amber-500/[0.1] stroke-amber-500/30 hover:stroke-amber-400/70",
    light: "fill-amber-500/[0.02] hover:fill-amber-500/[0.08] stroke-amber-500/40 hover:stroke-amber-500/80"
  },
  {
    id: "cargo",
    points: "540,20 780,20 780,180 540,180",
    label: "LOADING CORRIDOR / CARGO DOCKS",
    labelX: 660,
    labelY: 45,
    hover: "Cargo Loading Gate A & Dispatch Hub (Top-Right)",
    dark: "fill-blue-500/[0.03] hover:fill-blue-500/[0.1] stroke-blue-500/30 hover:stroke-blue-400/70",
    light: "fill-blue-500/[0.02] hover:fill-blue-500/[0.08] stroke-blue-500/40 hover:stroke-blue-500/80"
  }
];

export default function FacilityOverview({
  cameras,
  alerts,
  trends,
  themeMode,
  onNavigateToSimulator,
  onNavigateToLogs,
  onUpdateCameraCoordinates
}: FacilityOverviewProps) {
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [positioningId, setPositioningId] = useState<string | null>(null);
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const handleMapClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!positioningId || !mapContainerRef.current) return;

    const rect = mapContainerRef.current.getBoundingClientRect();
    const pctX = Math.min(Math.max(Math.round(((e.clientX - rect.left) / rect.width) * 100), 2), 98);
    const pctY = Math.min(Math.max(Math.round(((e.clientY - rect.top) / rect.height) * 100), 2), 98);

    await onUpdateCameraCoordinates(positioningId, pctX, pctY);
    setPositioningId(null);
    setSelectedCameraId(positioningId);
  };

  const getCameraPosition = (cam: Camera) => {
    if (cam.mapX !== undefined && cam.mapY !== undefined) {
      return { x: cam.mapX, y: cam.mapY, isConfigured: true };
    }
    const def = DEFAULT_COORDS[cam.id];
    if (def) return { x: def.x, y: def.y, isConfigured: false };
    return { x: null, y: null, isConfigured: false };
  };

  const positionedCameras = cameras.filter(c => getCameraPosition(c).x !== null);
  const unpositionedCameras = cameras.filter(c => getCameraPosition(c).x === null);

  const getLatestTelemetry = (cameraId: string) => {
    const camTrends = trends.filter(t => t.camera_id === cameraId);
    if (camTrends.length > 0) return camTrends[camTrends.length - 1];
    if (cameraId === "CAM-01") return { occupancy: 8, queue_size: 2, avg_wait_time: 45, cpu_usage: 28, ram_usage: 3.1 };
    if (cameraId === "CAM-02") return { occupancy: 1, queue_size: 0, avg_wait_time: 0, cpu_usage: 35, ram_usage: 4.2 };
    if (cameraId === "CAM-03") return { occupancy: 14, queue_size: 5, avg_wait_time: 110, cpu_usage: 31, ram_usage: 3.8 };
    return { occupancy: 0, queue_size: 0, avg_wait_time: 0, cpu_usage: 20, ram_usage: 2.1 };
  };

  const selectedCamera = cameras.find(c => c.id === selectedCameraId);
  const selectedTelemetry = selectedCamera ? getLatestTelemetry(selectedCamera.id) : null;
  const selectedAlerts = selectedCamera ? alerts.filter(a => a.camera_id === selectedCamera.id && !a.resolved) : [];
  const onlineCount = cameras.filter(c => c.status === "online").length;
  const alertCount = alerts.filter(a => !a.resolved).length;

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight font-sans uppercase">
            Facility Blueprint Overview
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Real-time visual floor plan — click camera nodes to inspect, drag to reposition.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono flex items-center gap-2 ${
            themeMode === "dark" ? "bg-zinc-950/80 border-zinc-800 text-zinc-400" : "bg-white border-zinc-200 text-zinc-600 shadow-sm"
          }`}>
            <Radio className="w-3 h-3 text-emerald-400" />
            <span>{onlineCount}/{cameras.length} nodes online</span>
          </div>
          {alertCount > 0 && (
            <div className="px-3 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-[10px] font-mono flex items-center gap-2 animate-pulse-glow-rose">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{alertCount} active alert{alertCount !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {positioningId && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-amber-500/15 border border-amber-500/30 px-4 py-2.5 rounded-xl text-amber-400 text-xs font-mono flex items-center gap-2"
          >
            <Compass className="w-4 h-4 animate-spin" />
            <span>
              Click the map to place <b>{cameras.find(c => c.id === positioningId)?.name}</b>
            </span>
            <button
              onClick={() => setPositioningId(null)}
              className="text-amber-400 hover:text-white ml-auto bg-amber-500/10 p-1 rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div
            ref={mapContainerRef}
            onClick={handleMapClick}
            className={`relative rounded-3xl overflow-hidden transition-all duration-500 min-h-[480px] lg:min-h-[520px] flex flex-col justify-between p-6 border ${
              themeMode === "dark"
                ? "bg-[#08080a] border-zinc-800/80 shadow-[0_20px_50px_rgba(0,0,0,0.7)]"
                : "bg-zinc-50 border-zinc-200 shadow-xl shadow-zinc-200/40"
            } ${positioningId ? "ring-2 ring-amber-500/50 cursor-crosshair animate-pulse-glow-amber" : "cursor-default"}`}
          >
            <div className="z-10 flex items-center justify-between pointer-events-none select-none">
              <div className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 text-[10px] font-mono font-bold uppercase backdrop-blur-md ${
                themeMode === "dark" ? "bg-zinc-950/90 border-zinc-800 text-zinc-400" : "bg-white/90 border-zinc-200 text-zinc-700 shadow-sm"
              }`}>
                <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Blueprint HUD</span>
              </div>
              <div className="text-[10px] font-mono text-zinc-500 text-right">
                {hoveredSection ? (
                  <motion.span
                    key={hoveredSection}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-emerald-400 font-extrabold"
                  >
                    {hoveredSection}
                  </motion.span>
                ) : (
                  <span>Hover zones for area info</span>
                )}
              </div>
            </div>

            <div className="absolute inset-0 z-0">
              <svg viewBox="0 0 800 500" className="w-full h-full opacity-95" preserveAspectRatio="none">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke={themeMode === "dark" ? "#1e1e24" : "#e2e8f0"}
                      strokeWidth="0.5"
                      strokeOpacity={themeMode === "dark" ? "0.35" : "0.75"}
                    />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />

                {ZONES.map(zone => (
                  <g key={zone.id}>
                    <polygon
                      points={zone.points}
                      onMouseEnter={() => {
                        setHoveredSection(zone.hover);
                        setHoveredZone(zone.id);
                      }}
                      onMouseLeave={() => {
                        setHoveredSection(null);
                        setHoveredZone(null);
                      }}
                      className={`transition-all duration-300 stroke-[2] cursor-pointer ${
                        themeMode === "dark" ? zone.dark : zone.light
                      } ${hoveredZone === zone.id ? "opacity-100" : "opacity-90"}`}
                    />
                    <text
                      x={zone.labelX}
                      y={zone.labelY}
                      textAnchor="middle"
                      className={`font-mono text-[9px] font-black tracking-widest pointer-events-none select-none uppercase ${
                        zone.labelClass ?? "fill-zinc-500"
                      }`}
                    >
                      {zone.label}
                    </text>
                  </g>
                ))}

                <line x1="280" y1="20" x2="280" y2="180" stroke={themeMode === "dark" ? "#2d2d3a" : "#cbd5e1"} strokeWidth="3" />
                <line x1="540" y1="20" x2="540" y2="180" stroke={themeMode === "dark" ? "#2d2d3a" : "#cbd5e1"} strokeWidth="3" />
                <line x1="440" y1="180" x2="440" y2="480" stroke={themeMode === "dark" ? "#2d2d3a" : "#cbd5e1"} strokeWidth="3" />
                <line x1="20" y1="180" x2="780" y2="180" stroke={themeMode === "dark" ? "#2d2d3a" : "#cbd5e1"} strokeWidth="3" />

                <path d="M 120 180 A 30 30 0 0 1 150 150" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="3 3" />
                <path d="M 440 310 A 30 30 0 0 1 470 280" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="3 3" />
                <path d="M 540 100 A 30 30 0 0 1 570 70" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="3 3" />
              </svg>
            </div>

            <div className="absolute inset-0 z-10 pointer-events-none">
              {positionedCameras.map(cam => {
                const pos = getCameraPosition(cam);
                if (pos.x === null || pos.y === null) return null;

                const isOnline = cam.status === "online";
                const isSelected = selectedCameraId === cam.id;
                const activeAlertsCount = alerts.filter(a => a.camera_id === cam.id && !a.resolved).length;
                const telemetry = getLatestTelemetry(cam.id);

                return (
                  <motion.div
                    key={cam.id}
                    layout
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="absolute pointer-events-auto cursor-pointer group"
                    style={{
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                      transform: "translate(-50%, -50%)"
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCameraId(cam.id);
                    }}
                  >
                    <span className={`absolute -inset-4 rounded-full opacity-45 animate-ping duration-1000 ${
                      activeAlertsCount > 0 ? "bg-rose-500" : isOnline ? "bg-emerald-500" : "bg-zinc-500"
                    }`} />

                    <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 shadow-2xl transition-all duration-300 ${
                      isSelected
                        ? "scale-125 ring-4 ring-emerald-500/40 animate-pulse-glow-emerald"
                        : ""
                    } ${
                      activeAlertsCount > 0
                        ? "bg-rose-950 border-rose-500 text-rose-400 animate-pulse-glow-rose"
                        : isOnline
                          ? "bg-zinc-950 border-emerald-500 text-emerald-400"
                          : "bg-zinc-950 border-zinc-700 text-zinc-500"
                    }`}>
                      {activeAlertsCount > 0 ? (
                        <AlertTriangle className="w-4 h-4 animate-bounce" />
                      ) : (
                        <Video className="w-4 h-4" />
                      )}
                    </div>

                    <div className={`absolute left-1/2 -translate-x-1/2 -bottom-8 whitespace-nowrap px-2.5 py-1 rounded-lg text-[8px] font-bold uppercase font-mono tracking-wide border shadow-md pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-200 ${
                      themeMode === "dark"
                        ? "bg-zinc-900/95 border-zinc-800 text-zinc-200"
                        : "bg-white border-zinc-200 text-zinc-800"
                    }`}>
                      {cam.name} · {telemetry.occupancy} people
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="z-10 flex flex-wrap gap-4 items-center select-none pointer-events-none mt-auto pt-12">
              {[
                { color: "bg-emerald-500", glow: true, label: "Node Online" },
                { color: "bg-zinc-600", glow: false, label: "Node Offline" },
                { color: "bg-rose-500", glow: true, label: "Threat Triggered", pulse: true }
              ].map(item => (
                <div key={item.label} className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.color} inline-block border border-white/10 ${item.pulse ? "animate-pulse" : ""} ${item.glow ? "shadow-[0_0_8px_rgba(16,185,129,0.5)]" : ""}`} />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {selectedCamera ? (
              <motion.div
                key={selectedCamera.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
                className={`cyber-card p-6 space-y-6 relative overflow-hidden border ${
                  themeMode === "dark"
                    ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100"
                    : "bg-white border-zinc-200 text-zinc-800 shadow-xl"
                } ${
                  selectedCamera.status === "offline"
                    ? "glow-border-rose"
                    : selectedAlerts.length > 0
                      ? "glow-border-rose animate-pulse-glow-rose"
                      : "glow-border-emerald"
                }`}
              >
                <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-emerald-500/20 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-emerald-500/20 pointer-events-none" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-widest">
                      {selectedCamera.id}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedCameraId(null)}
                    className="text-zinc-500 hover:text-zinc-300 transition-colors p-1 hover:bg-zinc-800/40 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <h3 className="text-lg font-black tracking-tight truncate">{selectedCamera.name}</h3>
                  <p className="text-xs text-zinc-400 font-mono mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                    {selectedCamera.location}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-black uppercase tracking-wider ${
                      selectedCamera.status === "online"
                        ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
                        : "bg-rose-500/10 border border-rose-500/30 text-rose-400 animate-pulse"
                    }`}>
                      {selectedCamera.status}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono font-semibold">
                      {selectedCamera.ipAddress}
                    </span>
                  </div>
                </div>

                {selectedAlerts.length > 0 && (
                  <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl space-y-2 animate-pulse-glow-rose">
                    <div className="flex items-center gap-1.5 text-rose-400 text-xs font-mono font-bold">
                      <AlertTriangle className="w-4 h-4 animate-bounce" />
                      <span>Active breach alert</span>
                    </div>
                    {selectedAlerts.map(alert => (
                      <div key={alert.id} className="text-xs text-rose-300 leading-relaxed">
                        {alert.message}
                      </div>
                    ))}
                  </div>
                )}

                {selectedTelemetry && (
                  <div className="grid grid-cols-2 gap-4 border-t border-zinc-800/40 pt-4 font-mono">
                    <div className={`p-3 border rounded-xl transition-all hover:scale-[1.02] ${
                      themeMode === "dark" ? "bg-zinc-950/60 border-zinc-800/80" : "bg-zinc-50 border-zinc-200"
                    }`}>
                      <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold">
                        <span>Headcount</span>
                        <Users className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <div className="text-xl font-black text-emerald-400 mt-1">
                        {selectedTelemetry.occupancy}
                      </div>
                      <div className="text-[9px] text-zinc-500 mt-0.5">
                        Max: {selectedCamera.maxOccupancy}
                      </div>
                    </div>

                    <div className={`p-3 border rounded-xl transition-all hover:scale-[1.02] ${
                      themeMode === "dark" ? "bg-zinc-950/60 border-zinc-800/80" : "bg-zinc-50 border-zinc-200"
                    }`}>
                      <div className="flex items-center justify-between text-zinc-500 text-[10px] uppercase font-bold">
                        <span>Queue</span>
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                      </div>
                      <div className="text-xl font-black text-amber-400 mt-1">
                        {selectedTelemetry.queue_size}
                      </div>
                      <div className="text-[9px] text-zinc-500 mt-0.5">
                        Avg wait: {selectedTelemetry.avg_wait_time}s
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-zinc-800/40">
                  <button
                    onClick={() => onNavigateToSimulator(selectedCamera.id)}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-md shadow-emerald-500/10"
                  >
                    <TrendingUp className="w-4 h-4" /> Live Interactive Studio
                  </button>
                  <button
                    onClick={() => onNavigateToLogs(selectedCamera.id)}
                    className={`w-full py-2.5 border text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 ${
                      themeMode === "dark"
                        ? "bg-[#0b0c0e] hover:bg-zinc-800/60 border-zinc-800 text-zinc-300"
                        : "bg-zinc-50 hover:bg-zinc-100 border-zinc-300 text-zinc-700 shadow-sm"
                    }`}
                  >
                    <Terminal className="w-4 h-4" /> View Stream Logs
                  </button>
                  <button
                    onClick={() => setPositioningId(selectedCamera.id)}
                    className={`w-full py-2.5 border text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 ${
                      themeMode === "dark"
                        ? "bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/20 text-amber-400"
                        : "bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/30 text-amber-600 shadow-sm"
                    }`}
                  >
                    <Compass className="w-4 h-4" /> Reposition on Map
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={`cyber-card p-8 text-center space-y-4 border ${
                  themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-500" : "bg-white border-zinc-200 text-zinc-500 shadow-xl"
                }`}
              >
                <Compass className="w-12 h-12 text-zinc-600 mx-auto animate-pulse" />
                <div className="space-y-1.5">
                  <h4 className="text-xs font-black font-mono uppercase tracking-widest text-zinc-400">
                    Node Inspector
                  </h4>
                  <p className="text-[11px] text-zinc-500 max-w-xs mx-auto leading-relaxed">
                    Select a surveillance pin on the floor plan to view live telemetry, alerts, and quick actions.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className={`cyber-card p-6 space-y-4 border ${
            themeMode === "dark" ? "bg-[#0b0b0e]/95 border-zinc-800 text-zinc-100" : "bg-white border-zinc-200 text-zinc-800 shadow-xl"
          }`}>
            <div className="flex items-center justify-between border-b pb-3 border-zinc-800/30">
              <h4 className="text-xs font-black font-mono uppercase tracking-wider text-zinc-400">
                Unpositioned Nodes
              </h4>
              <span className={`text-[10px] px-2 py-0.5 font-mono font-bold rounded-full ${
                unpositionedCameras.length > 0
                  ? "bg-amber-500/10 border border-amber-500/20 text-amber-400"
                  : "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
              }`}>
                {unpositionedCameras.length} pending
              </span>
            </div>

            <div className="space-y-3 max-h-56 overflow-y-auto">
              {unpositionedCameras.map(cam => (
                <motion.div
                  key={cam.id}
                  whileHover={{ x: 4 }}
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                    themeMode === "dark" ? "bg-zinc-950/60 border-zinc-800 hover:border-zinc-700" : "bg-zinc-50 border-zinc-200 shadow-sm"
                  }`}
                >
                  <div className="space-y-0.5 truncate pr-2">
                    <p className={`text-xs font-bold truncate ${themeMode === "dark" ? "text-zinc-200" : "text-zinc-800"}`}>
                      {cam.name}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-500">
                      {cam.id} · {cam.location}
                    </p>
                  </div>
                  <button
                    onClick={() => setPositioningId(cam.id)}
                    className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/35 rounded-lg text-[10px] font-bold font-mono uppercase transition-all cursor-pointer flex-shrink-0"
                  >
                    Set Pin
                  </button>
                </motion.div>
              ))}

              {unpositionedCameras.length === 0 && (
                <div className="text-center py-6 text-[10px] text-zinc-500 font-mono">
                  ✓ All nodes calibrated on map
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

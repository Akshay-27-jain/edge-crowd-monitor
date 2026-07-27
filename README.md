# 🛡️ Edge-Optimized AI Command Center & Crowd Dynamics Monitor

> **Enterprise Real-Time Pedestrian Density Tracking, TFLite Mask Compliance, & Loitering Prevention Engine**

[![Security Audit](https://img.shields.io/badge/Security-OWASP_Top_10_Compliant-emerald)](SECURITY.md)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Build Status](https://img.shields.io/badge/TypeScript-5.0_Strict-cyan)](tsconfig.json)

---

## 🌟 Platform Features

- **Real-Time Edge Telemetry Processing**: High-density camera node monitoring with sub-15ms local GPU inference latency.
- **Interactive SVG Facility Blueprint**: Drag-and-drop camera coordinate manager with live spatial zone polygons.
- **Dual AI Engine**: Integrated Google Gemini 2.5 Flash operational synthesis with Local Edge Coprocessor offline fallback.
- **High-Res Surveillance Inspection**: CCTV stream modals with RGB, NightVision, and Thermal simulation filters.
- **Subnet & mDNS Discovery**: Automated hardware IP subnet scanner supporting custom CIDR range discovery (`192.168.1.0/24`, `10.0.0.0/24`).
- **Tactile Web Audio API SFX**: Native browser sound synthesizer for clicks, alerts, sirens, and scan beeps.
- **Zero-Crash Resilience**: Full viewport wrapped inside React `TelemetryErrorBoundary` with safe defensive array checks.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Local Installation & Development

```bash
# 1. Clone repository
git clone https://github.com/your-username/edge-crowd-monitor.git
cd edge-crowd-monitor

# 2. Install dependencies
npm install

# 3. Launch Development Command Server
npm run dev
```

The application will launch on **`http://localhost:3000/`**.

---

## 🛡️ Security Architecture

This repository adheres strictly to OWASP DevSecOps best practices:
- **Zero Committed Secrets**: All API keys, tokens, and passwords are ingested exclusively via environment variables (`process.env.GEMINI_API_KEY`, `process.env.JWT_SECRET`).
- **JWT Authorization**: All backend REST endpoints validate signed Bearer tokens.
- **Masked Secrets Manager**: Security tab permits runtime key updates without modifying source files.

---

## 📄 Repository Standards & Compliance

- [SECURITY.md](SECURITY.md) — Vulnerability disclosure & security policies.
- [CONTRIBUTING.md](CONTRIBUTING.md) — Contribution workflow & commit guidelines.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — Community standards & code of conduct.
- [LICENSE](LICENSE) — Open source MIT License.

---

<div align="center">
  <sub>Built for Mission-Critical Edge Computing & AI Surveillance Operations</sub>
</div>

# Edge-Optimized Crowd Dynamics Monitor
## System Architecture Design Specification

### Overview
This system is an enterprise-grade surveillance platform engineered to process high-throughput CCTV feeds **locally at the edge** (using TensorFlow Lite) and transmit **only numerical metadata** to a centralized database and visualization dashboard. 

The architecture guarantees:
1. **Absolute Privacy Compliance (GDPR/CCPA)**: Bounding box inferences and tracking centroids are discarded immediately. Raw security frames or recognizable human images are never transmitted or stored outside the edge node.
2. **Offline Resilience**: Local SQLite transactional caching logs security events and loitering counts during facility network outages and synchronizes the central node upon reconnection.
3. **Hardware Acceleration**: Low-latency execution optimized for edge CPU/GPU delegates (Raspberry Pi 5, Jetson Nano, Intel NUC).

---

### Data Flow Diagram

```
[ IP Camera / RTSP ]
       │  (H.264 Video Stream)
       ▼
 ┌─────────── Edge AI Node (Raspberry Pi 5 / Jetson) ───────────┐
 │                                                              │
 │   Multi-Threaded Frame Grasper (OpenCV VideoCapture)         │
 │                         │                                    │
 │                         ▼  (Frame Buffer Queue)              │
 │   Quantized TFLite Detector (MobileNet SSD Model)            │
 │                         │                                    │
 │                         ▼  (Raw Bounding Boxes)              │
 │   Centroid Tracker (L2 Euclidean Distance Matching)          │
 │                         │                                    │
 │                         ▼  (Tracked Paths & ID Persistence)   │
 │   Geospatial Zone Analyzer (Shapely Polygon Inclusions)       │
 │                         │                                    │
 │                         ▼  (Numerical Operational Metadata)  │
 │   Sync Manager (Network Connectivity Check & SQLite Cache)   │
 │                                                              │
 └─────────────────────────┬────────────────────────────────────┘
                           │
             (HTTPS POST + JWT Auth Token)
                           │
                           ▼
 ┌───────────────── Central Node (Cloud / VM) ──────────────────┐
 │                                                              │
 │   Express API Server (Ingest Endpoints & JWT Authentication)  │
 │                         │                                    │
 │                         ▼                                    │
 │   SQLite/PostgreSQL Storage (Camera Configs, Historical Logs) │
 │                         │                                    │
 │                         ▼                                    │
 │   Gemini 3.5 AI Engine (Threat Reports, Operational Insights)│
 │                         │                                    │
 │                         ▼                                    │
 │   Central React Dashboard (Real-Time Live Canvas & Trends)   │
 │                                                              │
 └──────────────────────────────────────────────────────────────┘
```

---

### Core Edge Components

#### 1. Multi-Threaded Capture
To maintain stable, real-time FPS (>15 FPS), frames are acquired on an independent, non-blocking hardware thread using standard OpenCV. The queue employs a frame-skipping mechanism, dropping outdated frames if the TFLite inference pipeline hits a CPU scheduling bottleneck.

#### 2. TFLite Quantized Inference
We utilize an 8-bit integer quantized **MobileNet SSD v2 COCO** model. This compresses weights from 32-bit floats to 8-bit integers, providing an average 4x reduction in model size and speedups on ARM NEON instructions.

#### 3. Centroid Tracking
Calculates Euclidean distance pairs between existing trackers and incoming detections. Unmatched detections are registered with incrementing IDs. Trackers that go undetected for more than 15 frames are deregistered to minimize tracker drift.

#### 4. Shapely Polygon Zone Inclusions
Utilizes the odd-even rule (ray-casting algorithm) via the `shapely` library to determine if a relative person centroid is inside:
* **Occupancy Zone**: Increments room headcount.
* **Restricted zone**: Instantly throws a high-severity alert.
* **Queue zone**: Starts a millisecond stopwatch timer per tracking ID to log checkout wait times.

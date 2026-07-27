# Edge-Optimized Crowd Dynamics Monitor
## Edge and Server Deployment Manual

This guide describes how to deploy the **Centralized API Server** and an **ARM-based Edge Node** (Raspberry Pi 5 / Jetson Nano).

---

### Part 1: Central Surveillance Server Deployment

#### Option A: Quick Docker Orchestration (Recommended)
1. Verify Docker and Docker Compose are installed:
   ```bash
   docker --version
   docker-compose --version
   ```
2. Clone this repository onto your host Linux server or NUC.
3. Configure the env secrets in your command shell:
   ```bash
   export GEMINI_API_KEY="your-actual-api-key-here"
   ```
4. Fire up the orchestration containers:
   ```bash
   docker-compose up -d --build
   ```
5. Check if the services are operational:
   ```bash
   docker-compose ps
   ```
6. Open your browser and navigate to: `http://localhost:3000`

---

### Part 2: Edge Node Deployment (Raspberry Pi 5 / Jetson Nano)

The edge camera node requires Python, OpenCV, and TensorFlow Lite runtime bindings.

#### 1. System Dependencies Setup
SSH into your edge node device and install the native dependencies:
```bash
sudo apt-get update
sudo apt-get install -y python3-pip python3-opencv libatlas-base-dev libprotobuf-dev libshapely-dev
```

#### 2. Virtual Environment Configuration
To isolate package dependencies:
```bash
python3 -m venv edge_env
source edge_env/bin/activate
```

#### 3. Package Installation
Install the required surveillance engine bindings:
```bash
pip install -r edge-device/requirements.txt
```

#### 4. Model Retrieval
For hardware-accelerated CPU execution, download the quantized MobileNet SSD v2 model:
```bash
mkdir -p edge-device/models
wget -O edge-device/models/mobilenet_ssd_v2_coco_quant_postprocess.tflite \
"https://github.com/google-coral/test_data/raw/master/ssd_mobilenet_v2_coco_quant_postprocess.tflite"
```

#### 5. Config File Tailoring
Open `edge-device/config.yaml` using your favorite text editor:
```yaml
camera:
  source: 0  # Set to "rtsp://..." for networked security cams

backend:
  url: "http://<your-server-ip>:3000/api/edge/telemetry"
  token: "jwt-token-copied-from-admin-dashboard"
```

#### 6. Booting the Node Pipeline
Start the camera grabber and inference loop:
```bash
python3 edge-device/main.py
```
To run it persistently in the background as a systemd service:
```bash
sudo cp docs/edge-monitor.service /etc/systemd/system/
sudo systemctl enable edge-monitor.service
sudo systemctl start edge-monitor.service
```

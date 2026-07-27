# Edge-Optimized Crowd Dynamics Monitor
## Central Server REST API Reference

All requests to the backend server (except login/registration) require the following HTTP Header:
`Authorization: Bearer <your-jwt-auth-token>`

---

### Authentication Endpoints

#### 1. User Registration
* **URL**: `/api/auth/register`
* **Method**: `POST`
* **Payload**:
  ```json
  {
    "username": "operator1",
    "email": "ops@surveillance.ai",
    "password": "strong-password-here",
    "role": "operator"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "token": "eyJhbGciOi...",
    "user": {
      "id": "usr-17092301820",
      "username": "operator1",
      "role": "operator"
    }
  }
  ```

#### 2. User Login
* **URL**: `/api/auth/login`
* **Method**: `POST`
* **Payload**:
  ```json
  {
    "username": "operator1",
    "password": "strong-password-here"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "token": "eyJhbGciOi...",
    "user": {
      "id": "usr-17092301820",
      "username": "operator1",
      "role": "operator"
    }
  }
  ```

---

### Camera & Node Configuration

#### 1. Get Camera List
* **URL**: `/api/cameras`
* **Method**: `GET`
* **Response (200 OK)**:
  ```json
  [
    {
      "id": "CAM-01",
      "name": "Lobby Entrance",
      "location": "Building A, Floor 1",
      "status": "online",
      "ipAddress": "192.168.1.101",
      "maxOccupancy": 15,
      "queueThresholdSeconds": 120,
      "loiterThresholdSeconds": 60
    }
  ]
  ```

#### 2. Update Polygons & Thresholds
* **URL**: `/api/cameras/:id`
* **Method**: `PUT`
* **Payload**:
  ```json
  {
    "name": "Updated Entrance Lobby",
    "maxOccupancy": 20,
    "restrictedPolygon": [
      { "x": 10, "y": 10 },
      { "x": 50, "y": 10 },
      { "x": 50, "y": 50 },
      { "x": 10, "y": 50 }
    ]
  }
  ```

---

### Telemetry Ingest Interface

#### 1. Ingest Edge Telemetry Metadata Package
* **URL**: `/api/edge/telemetry`
* **Method**: `POST`
* **Payload**:
  ```json
  {
    "camera_id": "CAM-01",
    "occupancy": 8,
    "avg_wait_time": 42.5,
    "queue_size": 3,
    "fps": 18.2,
    "cpu_usage": 28.5,
    "ram_usage": 44.1,
    "alerts": [
      {
        "type": "LOITERING",
        "severity": "MEDIUM",
        "message": "Person PRSN-0012 loitering in secure zone over limit.",
        "personId": "PRSN-0012"
      }
    ]
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "received": true,
    "status": "online"
  }
  ```

---

### Alerts Management

#### 1. Fetch Incidents & Security Alerts
* **URL**: `/api/alerts`
* **Method**: `GET`
* **Response (200 OK)**:
  ```json
  [
    {
      "id": "alert-170923",
      "camera_id": "CAM-01",
      "camera_name": "Lobby Entrance",
      "type": "RESTRICTED_ACCESS",
      "severity": "CRITICAL",
      "message": "Unauthorized entry detected in vault boundary zone. ID: PRSN-0891",
      "timestamp": "2026-07-16T10:45:00.000Z",
      "resolved": false
    }
  ]
  ```

#### 2. Resolve Alert
* **URL**: `/api/alerts/:id/resolve`
* **Method**: `POST`
* **Response (200 OK)**:
  ```json
  {
    "resolved": true,
    "id": "alert-170923"
  }
  ```

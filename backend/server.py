import os
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from google import genai
from google.genai import types

app = Flask(__name__)
CORS(app)

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///crowd_dynamics.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'secure-jwt-secret-key-90123')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)

db = SQLAlchemy(app)
jwt_manager = JWTManager(app)

# ------------------------------
# MODELS / SCHEMAS
# ------------------------------

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(64), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='operator') # admin, security, operator, viewer

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Camera(db.Model):
    __tablename__ = 'cameras'
    id = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    location = db.Column(db.String(100))
    status = db.Column(db.String(20), default='offline') # online, offline
    ip_address = db.Column(db.String(50))
    max_occupancy = db.Column(db.Integer, default=15)
    queue_threshold_seconds = db.Column(db.Integer, default=120)
    loiter_threshold_seconds = db.Column(db.Integer, default=60)
    last_seen = db.Column(db.DateTime, default=datetime.utcnow)

class Telemetry(db.Model):
    __tablename__ = 'telemetry'
    id = db.Column(db.Integer, primary_key=True)
    camera_id = db.Column(db.String(50), db.ForeignKey('cameras.id'), nullable=False)
    occupancy = db.Column(db.Integer, default=0)
    avg_wait_time = db.Column(db.Float, default=0.0)
    queue_size = db.Column(db.Integer, default=0)
    fps = db.Column(db.Float, default=15.0)
    cpu_usage = db.Column(db.Float, default=0.0)
    ram_usage = db.Column(db.Float, default=0.0)
    timestamp = db.Column(db.DateTime, index=True, default=datetime.utcnow)

class Alert(db.Model):
    __tablename__ = 'alerts'
    id = db.Column(db.Integer, primary_key=True)
    camera_id = db.Column(db.String(50), db.ForeignKey('cameras.id'), nullable=False)
    type = db.Column(db.String(50), nullable=False) # RESTRICTED_ACCESS, LOITERING, OVERCROWDING
    severity = db.Column(db.String(20), default='MEDIUM') # LOW, MEDIUM, CRITICAL
    message = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    resolved = db.Column(db.Boolean, default=False)
    resolved_by = db.Column(db.String(64), nullable=True)

# ------------------------------
# CONTROLLERS / API ROUTES
# ------------------------------

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data or not data.get('username') or not data.get('password') or not data.get('email'):
        return jsonify({"error": "Missing required fields"}), 400
        
    if User.query.filter((User.username == data['username']) | (User.email == data['email'])).first():
        return jsonify({"error": "Username or Email already registered"}), 400

    user = User(username=data['username'], email=data['email'], role=data.get('role', 'operator'))
    user.set_password(data['password'])
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity={"id": user.id, "username": user.username, "role": user.role})
    return jsonify({"token": token, "user": {"id": user.id, "username": user.username, "role": user.role}}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data or not data.get('username') or not data.get('password'):
        return jsonify({"error": "Missing username or password"}), 400

    user = User.query.filter_by(username=data['username']).first()
    if not user or not user.check_password(data['password']):
        return jsonify({"error": "Invalid username or password"}), 401

    token = create_access_token(identity={"id": user.id, "username": user.username, "role": user.role})
    return jsonify({"token": token, "user": {"id": user.id, "username": user.username, "role": user.role}}), 200

@app.route('/api/cameras', methods=['GET'])
@jwt_required()
def get_cameras():
    cameras = Camera.query.all()
    return jsonify([{
        "id": c.id, "name": c.name, "location": c.location, "status": c.status,
        "ipAddress": c.ip_address, "maxOccupancy": c.max_occupancy,
        "queueThresholdSeconds": c.queue_threshold_seconds,
        "loiterThresholdSeconds": c.loiter_threshold_seconds
    } for c in cameras]), 200

@app.route('/api/edge/telemetry', methods=['POST'])
def ingest_telemetry():
    data = request.get_json() or {}
    camera_id = data.get('camera_id')
    if not camera_id:
        return jsonify({"error": "camera_id is required"}), 400

    camera = Camera.query.get(camera_id)
    if not camera:
        # Auto-provision camera if not exists
        camera = Camera(id=camera_id, name=f"Auto Edge {camera_id}", location="Auto assigned")
        db.session.add(camera)

    camera.status = "online"
    camera.last_seen = datetime.utcnow()

    telemetry = Telemetry(
        camera_id=camera_id,
        occupancy=data.get('occupancy', 0),
        avg_wait_time=data.get('avg_wait_time', 0.0),
        queue_size=data.get('queue_size', 0),
        fps=data.get('fps', 15.0),
        cpu_usage=data.get('cpu_usage', 0.0),
        ram_usage=data.get('ram_usage', 0.0)
    )
    db.session.add(telemetry)

    # Ingest edge-generated alerts
    alerts = data.get('alerts', [])
    for a in alerts:
        alert = Alert(
            camera_id=camera_id,
            type=a.get('type', 'RESTRICTED_ACCESS'),
            severity=a.get('severity', 'CRITICAL'),
            message=a.get('message', 'Threat detected by local edge AI node.')
        )
        db.session.add(alert)

    # Run Overcrowd Threshold check
    if telemetry.occupancy > camera.max_occupancy:
        existing_alert = Alert.query.filter_by(camera_id=camera_id, type="OVERCROWDING", resolved=False).first()
        if not existing_alert:
            db.session.add(Alert(
                camera_id=camera_id,
                type="OVERCROWDING",
                severity="MEDIUM",
                message=f"Overcrowding alert: Occupancy of {telemetry.occupancy} exceeds safety limit of {camera.max_occupancy}."
            ))

    db.session.commit()
    return jsonify({"received": True, "status": "online"}), 200

@app.route('/api/alerts', methods=['GET'])
@jwt_required()
def get_alerts():
    alerts = Alert.query.order_by(Alert.timestamp.desc()).all()
    return jsonify([{
        "id": a.id, "camera_id": a.camera_id, "type": a.type,
        "severity": a.severity, "message": a.message, "timestamp": a.timestamp.isoformat(),
        "resolved": a.resolved, "resolvedBy": a.resolved_by
    } for a in alerts]), 200

@app.route('/api/alerts/<int:alert_id>/resolve', methods=['POST'])
@jwt_required()
def resolve_alert(alert_id):
    current_user = get_jwt_identity()
    alert = Alert.query.get(alert_id)
    if not alert:
        return jsonify({"error": "Alert not found"}), 404

    alert.resolved = True
    alert.resolved_by = current_user['username']
    db.session.commit()
    return jsonify({"resolved": True, "id": alert_id}), 200

@app.route('/api/reports/ai-summary', methods=['POST'])
@jwt_required()
def generate_ai_report():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return jsonify({"summary": "Gemini API key is not configured inside server environment variables."})

    # Pull stats
    unresolved_count = Alert.query.filter_by(resolved=False).count()
    cameras = Camera.query.all()
    
    # Query Gemini 3.5 Flash
    client = genai.Client(api_key=api_key)
    prompt = f"Summarize security operational metrics. Currently we have {len(cameras)} surveillance cameras and {unresolved_count} unresolved security/loitering alerts. Write a concise, 3-point bullet operational intelligence summary."
    response = client.models.generate_content(
        model="gemini-3.5-flash",
        contents=prompt
    )
    return jsonify({"summary": response.text}), 200

# ------------------------------
# DB SEED & RUN
# ------------------------------

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        # Seed initial admin user if not exists
        if not User.query.filter_by(username='admin').first():
            admin = User(username='admin', email='admin@crowdmonitor.ai', role='admin')
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.commit()
            print("[DB] Created initial administrator seed user ('admin' / 'admin123')")
            
    app.run(host='0.0.0.0', port=int(os.getenv('PORT', 5000)))

#!/usr/bin/env python3
import cv2
import yaml
import time
import queue
import threading
import os
from engine.detector import TFLiteDetector
from engine.tracker import CentroidTracker
from engine.analyzer import CrowdAnalyzer
from utils.sync_manager import LocalSyncManager

class EdgeCameraNode:
    """
    Surveillance Edge AI Client running local MobileNet SSD / EfficientDet TFLite models.
    Supports multi-threaded frame grasping, skipping frames to maintain 15+ FPS, and SQLite caching.
    """
    def __init__(self, config_path: str = "config.yaml"):
        # Load yaml config
        with open(config_path, 'r') as f:
            self.config = yaml.safe_load(f)

        # Thread-safe queue for frame ingestion
        self.frame_queue = queue.Queue(maxsize=4)
        self.is_running = False
        
        # Initialize sub-modules
        self.detector = TFLiteDetector(
            model_path=self.config['model']['path'],
            confidence_threshold=self.config['model']['confidence_threshold']
        )
        
        self.tracker = CentroidTracker(max_disappeared=15)
        
        self.analyzer = CrowdAnalyzer(
            occupancy_coords=[tuple(c) for c in self.config['analytics']['occupancy_zone']],
            restricted_coords=[tuple(c) for c in self.config['analytics']['restricted_zone']],
            queue_coords=[tuple(c) for c in self.config['analytics']['queue_zone']],
            loiter_limit=self.config['analytics']['loiter_threshold_seconds']
        )
        
        self.sync_manager = LocalSyncManager()

    def capture_loop(self):
        """
        Thread for grasping frames from IP Cam, Rtsp Stream, USB Cam, or Local Webcams.
        """
        source = self.config['camera']['source']
        cap = cv2.VideoCapture(source)
        
        # Set frame dims
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.config['camera']['width'])
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.config['camera']['height'])
        
        print(f"[CAPTURE] Initialized video capture from source: {source}")

        while self.is_running:
            ret, frame = cap.read()
            if not ret:
                print("[CAPTURE] Frame drop/disconnection from surveillance camera.")
                time.sleep(2)
                cap = cv2.VideoCapture(source) # Reconnect loop
                continue

            # Skip frame if queue is full to preserve memory and latency
            if not self.frame_queue.full():
                self.frame_queue.put(frame)
            else:
                try:
                    self.frame_queue.get_nowait() # drop oldest frame
                    self.frame_queue.put(frame)
                except queue.Empty:
                    pass

        cap.release()

    def processing_loop(self):
        """
        Thread for model inference, loitering calculations, queue wait times, and server syncing.
        """
        print("[AI] Quantized TFLite Model warming up...")
        # Feed mock empty image to warm-up CPU delegates
        warmup_img = np.zeros((self.config['camera']['height'], self.config['camera']['width'], 3), dtype="uint8")
        import numpy as np
        self.detector.detect(warmup_img)
        print("[AI] Warm-up complete. Detection pipeline active.")

        last_sync = time.time()
        fps_start = time.time()
        frame_counter = 0
        fps = 15.0

        while self.is_running:
            try:
                frame = self.frame_queue.get(timeout=1)
            except queue.Empty:
                continue

            frame_counter += 1
            if frame_counter % 30 == 0:
                elapsed = time.time() - fps_start
                fps = 30.0 / elapsed
                fps_start = time.time()

            # 1. Run local quantized inference
            detections = self.detector.detect(frame)
            
            # Extract bounding rectangles for tracking: [startX, startY, endX, endY]
            rects = [d['box'] for d in detections]
            
            # 2. Update object tracking IDs
            tracked_objects = self.tracker.update(rects)
            
            # 3. Analyze zones, queue times, and loitering
            h, w, _ = frame.shape
            analytics = self.analyzer.analyze(tracked_objects, w, h)
            
            # 4. Check if we need to post telemetry
            now = time.time()
            if now - last_sync >= self.config['backend']['sync_interval_seconds']:
                last_sync = now
                
                # Fetch local system diagnostics
                cpu_usage = 0.0
                ram_usage = 0.0
                try:
                    import psutil
                    cpu_usage = psutil.cpu_percent()
                    ram_usage = psutil.virtual_memory().percent
                except ImportError:
                    pass

                payload = {
                    "camera_id": self.config['camera']['id'],
                    "occupancy": analytics["occupancy"],
                    "avg_wait_time": analytics["avg_wait_time"],
                    "queue_size": analytics["queue_size"],
                    "fps": round(fps, 1),
                    "cpu_usage": cpu_usage,
                    "ram_usage": ram_usage,
                    "alerts": analytics["alerts"] # RESTRICTED_ACCESS or LOITERING incidents
                }

                # Secure synchronization (using local SQLite cache buffer if offline)
                self.sync_manager.send_or_cache(
                    backend_url=self.config['backend']['url'],
                    token=self.config['backend']['token'],
                    payload=payload
                )

    def start(self):
        self.is_running = True
        self.cap_thread = threading.Thread(target=self.capture_loop)
        self.cap_thread.daemon = True
        self.cap_thread.start()

        self.proc_thread = threading.Thread(target=self.processing_loop)
        self.proc_thread.daemon = True
        self.proc_thread.start()

        print("[SYSTEM] Edge node crowd dynamics tracking server online. Press Ctrl+C to terminate.")
        try:
            while self.is_running:
                time.sleep(1)
        except KeyboardInterrupt:
            print("[SYSTEM] Halting surveillance pipeline...")
            self.is_running = False
            self.cap_thread.join()
            self.proc_thread.join()

if __name__ == "__main__":
    node = EdgeCameraNode("config.yaml")
    node.start()

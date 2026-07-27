import cv2
import numpy as np
import tensorflow as tf
from typing import List, Dict, Any

class TFLiteDetector:
    """
    Local TFLite Inference Client optimized for Raspberry Pi 5, Jetson Nano, & NUCs.
    Loads quantized MobileNet SSD models and processes CCTV frames locally.
    """
    def __init__(self, model_path: str, confidence_threshold: float = 0.5):
        self.model_path = model_path
        self.threshold = confidence_threshold
        
        # Initialize Interpreter
        self.interpreter = tf.lite.Interpreter(model_path=model_path, num_threads=4)
        self.interpreter.allocate_tensors()
        
        # Details
        self.input_details = self.interpreter.get_input_details()
        self.output_details = self.interpreter.get_output_details()
        self.input_shape = self.input_details[0]['shape']
        self.is_quantized = self.input_details[0]['dtype'] == np.uint8

    def preprocess(self, frame: np.ndarray) -> np.ndarray:
        # Resize frame to model specifications
        _, height, width, _ = self.input_shape
        resized = cv2.resize(frame, (width, height))
        
        if not self.is_quantized:
            # Normalize to [-1, 1] for float models
            resized = (np.float32(resized) - 127.5) / 127.5
            
        return np.expand_dims(resized, axis=0)

    def detect(self, frame: np.ndarray) -> List[Dict[str, Any]]:
        input_data = self.preprocess(frame)
        self.interpreter.set_tensor(self.input_details[0]['index'], input_data)
        self.interpreter.invoke()

        # Extract output tensors
        # Typical SSD Output structures:
        # 0: Detection Boxes, 1: Detection Classes, 2: Detection Scores, 3: Number of Detections
        boxes = self.interpreter.get_tensor(self.output_details[0]['index'])[0]
        classes = self.interpreter.get_tensor(self.output_details[1]['index'])[0]
        scores = self.interpreter.get_tensor(self.output_details[2]['index'])[0]
        num_detections = int(self.interpreter.get_tensor(self.output_details[3]['index'])[0])

        height, width, _ = frame.shape
        detections = []

        for i in range(num_detections):
            score = scores[i]
            if score < self.threshold:
                continue
                
            class_id = int(classes[i])
            # COCO class 0 is 'person'
            if class_id == 0:
                # Box coordinates are normalized: [ymin, xmin, ymax, xmax]
                ymin, xmin, ymax, xmax = boxes[i]
                
                # Convert to pixel space
                x_start = int(xmin * width)
                y_start = int(ymin * height)
                x_end = int(xmax * width)
                y_end = int(ymax * height)
                
                detections.append({
                    "class_id": class_id,
                    "label": "person",
                    "confidence": float(score),
                    "box": [x_start, y_start, x_end, y_end],
                    "centroid": (int((x_start + x_end) / 2), int((y_start + y_end) / 2))
                })

        return detections

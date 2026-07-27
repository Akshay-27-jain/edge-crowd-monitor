import time
from shapely.geometry import Point, Polygon
from typing import List, Tuple, Dict, Any

class CrowdAnalyzer:
    """
    Geospatial engine that applies polygon zones for:
    - Current area occupancy
    - Loitering violations (longer than configured limits)
    - Queue line analytics (calculates stay/wait times)
    - Restricted zone intrusions (trips high-priority alert immediately)
    """
    def __init__(self, occupancy_coords: List[Tuple[float, float]], 
                 restricted_coords: List[Tuple[float, float]], 
                 queue_coords: List[Tuple[float, float]],
                 loiter_limit: float = 60.0):
                 
        self.occupancy_poly = Polygon(occupancy_coords) if len(occupancy_coords) >= 3 else None
        self.restricted_poly = Polygon(restricted_coords) if len(restricted_coords) >= 3 else None
        self.queue_poly = Polygon(queue_coords) if len(queue_coords) >= 3 else None
        
        self.loiter_limit = loiter_limit
        
        # State caches: ID -> timestamp when first entered a specific region
        self.loiter_cache: Dict[int, float] = {}
        self.queue_cache: Dict[int, float] = {}
        
        # Queue history logs for tracking historical queue metrics in this batch
        self.completed_wait_times: List[float] = []

    def analyze(self, tracked_objects: Dict[int, Tuple[int, int]], frame_width: int, frame_height: int) -> Dict[str, Any]:
        """
        Processes list of current ID -> Centroid (x, y) coordinates.
        Converts coordinate space to relative coordinates matching polygon scales (0-100%).
        """
        results = {
            "occupancy": 0,
            "queue_size": 0,
            "avg_wait_time": 0.0,
            "alerts": []
        }
        
        current_time = time.time()
        active_ids = set(tracked_objects.keys())
        
        # Keep track of wait times for actively waiting people in this frame
        current_wait_times = []

        for obj_id, centroid in tracked_objects.items():
            cx, cy = centroid
            
            # Convert centroid into relative percent coordinates (0 - 100) to match poly definition
            rx = (cx / frame_width) * 100.0
            ry = (cy / frame_height) * 100.0
            p = Point(rx, ry)
            
            # 1. Zone Occupancy Counting
            if self.occupancy_poly and self.occupancy_poly.contains(p):
                results["occupancy"] += 1
                
            # 2. Restricted Zone Violations
            if self.restricted_poly and self.restricted_poly.contains(p):
                results["alerts"].append({
                    "type": "RESTRICTED_ACCESS",
                    "severity": "CRITICAL",
                    "message": f"Security Alert: Person PRSN-{obj_id:04d} breached restricted border protection polygon.",
                    "personId": f"PRSN-{obj_id:04d}"
                })
                
            # 3. Queue Analytics
            if self.queue_poly and self.queue_poly.contains(p):
                results["queue_size"] += 1
                if obj_id not in self.queue_cache:
                    self.queue_cache[obj_id] = current_time
                else:
                    wait_duration = current_time - self.queue_cache[obj_id]
                    current_wait_times.append(wait_duration)
            else:
                # If they left the queue, save their completed wait duration
                if obj_id in self.queue_cache:
                    completed_wait = current_time - self.queue_cache[obj_id]
                    self.completed_wait_times.append(completed_wait)
                    del self.queue_cache[obj_id]

            # 4. Loitering Detection
            if self.occupancy_poly and self.occupancy_poly.contains(p):
                if obj_id not in self.loiter_cache:
                    self.loiter_cache[obj_id] = current_time
                else:
                    stay_duration = current_time - self.loiter_cache[obj_id]
                    if stay_duration > self.loiter_limit:
                        results["alerts"].append({
                            "type": "LOITERING",
                            "severity": "MEDIUM",
                            "message": f"Operational Alert: Person PRSN-{obj_id:04d} loitering in secure lobby area for over {int(stay_duration)} seconds.",
                            "personId": f"PRSN-{obj_id:04d}"
                        })
            else:
                if obj_id in self.loiter_cache:
                    del self.loiter_cache[obj_id]

        # Cleanup caches for items no longer in camera frame
        for inactive_id in list(self.loiter_cache.keys()):
            if inactive_id not in active_ids:
                del self.loiter_cache[inactive_id]
                
        for inactive_id in list(self.queue_cache.keys()):
            if inactive_id not in active_ids:
                del self.queue_cache[inactive_id]

        # Calculate queue stats
        all_wait_times = current_wait_times + self.completed_wait_times[-20:] # include active + recent historical
        if all_wait_times:
            results["avg_wait_time"] = sum(all_wait_times) / len(all_wait_times)
            
        return results

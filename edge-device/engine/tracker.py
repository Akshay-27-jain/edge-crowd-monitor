import numpy as np
from collections import OrderedDict
from typing import Dict, Tuple

class CentroidTracker:
    """
    Centroid tracking engine used to retain person ID persistence locally.
    Calculates L2 Euclidean distance between existing and new centroids.
    """
    def __init__(self, max_disappeared: int = 15):
        self.next_id = 1
        self.objects = OrderedDict() # id -> centroid (x,y)
        self.disappeared = OrderedDict() # id -> consecutive frames missing
        self.max_disappeared = max_disappeared

    def register(self, centroid: Tuple[int, int]):
        self.objects[self.next_id] = centroid
        self.disappeared[self.next_id] = 0
        self.next_id += 1

    def deregister(self, object_id: int):
        if object_id in self.objects:
            del self.objects[object_id]
            del self.disappeared[object_id]

    def update(self, rects: list) -> Dict[int, Tuple[int, int]]:
        # If no rectangles detected, increment disappeared counters
        if len(rects) == 0:
            for object_id in list(self.disappeared.keys()):
                self.disappeared[object_id] += 1
                if self.disappeared[object_id] > self.max_disappeared:
                    self.deregister(object_id)
            return self.objects

        # Initialize input centroids for current frame
        input_centroids = np.zeros((len(rects), 2), dtype="int")
        for i, (startX, startY, endX, endY) in enumerate(rects):
            cX = int((startX + endX) / 2.0)
            cY = int((startY + endY) / 2.0)
            input_centroids[i] = (cX, cY)

        # If we have no active tracked items, register all inputs
        if len(self.objects) == 0:
            for i in range(len(input_centroids)):
                self.register(tuple(input_centroids[i]))
        else:
            object_ids = list(self.objects.keys())
            object_centroids = list(self.objects.values())

            # Compute pairwise distances between active centroids and input centroids
            D = np.linalg.norm(np.array(object_centroids)[:, np.newaxis] - input_centroids, axis=2)

            # Find smallest distance for coordinates
            rows = D.min(axis=1).argsort()
            cols = D.argmin(axis=1)[rows]

            used_rows = set()
            used_cols = set()

            for row, col in zip(rows, cols):
                if row in used_rows or col in used_cols:
                    continue

                object_id = object_ids[row]
                self.objects[object_id] = tuple(input_centroids[col])
                self.disappeared[object_id] = 0

                used_rows.add(row)
                used_cols.add(col)

            unused_rows = set(range(0, len(object_centroids))).difference(used_rows)
            unused_cols = set(range(0, len(input_centroids))).difference(used_cols)

            # Mark missing trackers
            for row in unused_rows:
                object_id = object_ids[row]
                self.disappeared[object_id] += 1
                if self.disappeared[object_id] > self.max_disappeared:
                    self.deregister(object_id)

            # Register new centroids
            for col in unused_cols:
                self.register(tuple(input_centroids[col]))

        return self.objects

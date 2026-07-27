import os
import json
import sqlite3
import requests
from typing import Dict, Any

class LocalSyncManager:
    """
    Local Offline Cache & Synchronizer.
    If the surveillance site's internet connection drops, the local SQLite database
    stores telemetry metadata packages and automatically offloads the queue once restored.
    """
    def __init__(self, db_path: str = "edge_cache.db"):
        self.db_path = db_path
        self.init_sqlite()

    def init_sqlite(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS telemetry_queue (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                payload TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        conn.close()

    def cache_offline_payload(self, payload: Dict[str, Any]):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO telemetry_queue (payload) VALUES (?)",
            (json.dumps(payload),)
        )
        conn.commit()
        conn.close()
        print("[CACHE] Network offline. Metadata cached locally in SQLite database.")

    def sync_backlog(self, backend_url: str, token: str) -> bool:
        """
        Attempts to read backlog from SQLite database and post to central server.
        Returns True if successful, False if network is still down.
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT id, payload FROM telemetry_queue ORDER BY id ASC LIMIT 50")
        rows = cursor.fetchall()
        
        if not rows:
            conn.close()
            return True

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        }

        print(f"[SYNC] Restoring connection... Uploading {len(rows)} backlogged frames to cloud.")

        for row_id, payload_str in rows:
            try:
                payload = json.loads(payload_str)
                response = requests.post(backend_url, json=payload, headers=headers, timeout=3)
                if response.status_code == 200:
                    cursor.execute("DELETE FROM telemetry_queue WHERE id = ?", (row_id,))
                    conn.commit()
                else:
                    print(f"[SYNC] Server rejected frame: {response.text}")
                    conn.close()
                    return False
            except requests.RequestException:
                print("[SYNC] Network still offline. Postponing backlog clearance.")
                conn.close()
                return False

        conn.close()
        return True

    def send_or_cache(self, backend_url: str, token: str, payload: Dict[str, Any]):
        """
        Main interface to emit crowd analytics metadata.
        """
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}"
        }
        
        # Always attempt to clear SQLite backlog first if we're online
        try:
            # Sync backlog
            has_backlog = sqlite3.connect(self.db_path).cursor().execute("SELECT COUNT(*) FROM telemetry_queue").fetchone()[0] > 0
            if has_backlog:
                online = self.sync_backlog(backend_url, token)
                if not online:
                    self.cache_offline_payload(payload)
                    return

            # Post current payload
            response = requests.post(backend_url, json=payload, headers=headers, timeout=2.5)
            if response.status_code == 200:
                print(f"[NODE] Upload successful. Occupancy: {payload['occupancy']}, Queue Wait: {payload['avg_wait_time']:.1f}s")
            else:
                print(f"[NODE] Ingestion endpoint error {response.status_code}: caching payload.")
                self.cache_offline_payload(payload)
        except requests.RequestException:
            self.cache_offline_payload(payload)

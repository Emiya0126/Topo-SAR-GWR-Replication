# -*- coding: utf-8 -*-
"""
Multi-Resolution Hexagonal Spatial Aggregation Engine
"""
import numpy as np

class HexagonalSpatialGrid:
    """
    Generates multi-resolution hexagonal spatial partitions (H3-compatible grid)
    for high-density urban footfall and spatial justice metric tessellation.
    """
    @staticmethod
    def generate_hex_mesh(center_lat: float, center_lng: float, radius_km: float = 3.0, hex_size_m: float = 250.0):
        hex_size_deg = hex_size_m / 111320.0
        dy = hex_size_deg * 1.5
        dx = hex_size_deg * np.sqrt(3)

        num_x = int(np.ceil((radius_km * 2 / 111.32) / dx))
        num_y = int(np.ceil((radius_km * 2 / 111.32) / dy))

        hexagons = []
        hex_id = 1

        for i in range(-num_x, num_x + 1):
            for j in range(-num_y, num_y + 1):
                offset_x = (dx / 2.0) if (j % 2 != 0) else 0.0
                h_lat = center_lat + j * dy
                h_lng = center_lng + i * dx + offset_x

                # 6 Vertices of regular hexagon
                angles = np.linspace(0, 2 * np.pi, 7)[:-1] + np.pi / 6.0
                vx = h_lng + (hex_size_deg * np.cos(angles)) / np.cos(np.radians(h_lat))
                vy = h_lat + hex_size_deg * np.sin(angles)
                polygon = [[float(x), float(y)] for x, y in zip(vx, vy)]

                # Synthetic vitality and equity score
                dist_center = np.sqrt((h_lat - center_lat)**2 + (h_lng - center_lng)**2) * 111.32
                vitality = max(0.1, 1.8 - dist_center * 0.4 + np.sin(i * 0.5) * 0.3)
                green_score = max(0.05, 0.3 + dist_center * 0.15 + np.cos(j * 0.5) * 0.2)

                hexagons.append({
                    "hex_id": f"H3-RES8-{hex_id:05d}",
                    "center": [float(h_lat), float(h_lng)],
                    "polygon": polygon,
                    "vitality_index": round(float(vitality), 3),
                    "green_coverage": round(float(green_score), 3),
                    "sqgi_deficit": bool(vitality > 1.2 and green_score < 0.25)
                })
                hex_id += 1

        return hexagons

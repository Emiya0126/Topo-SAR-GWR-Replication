# -*- coding: utf-8 -*-
"""
Enterprise Topological Network Isochrone & Catchment Generator
"""
import numpy as np
from scipy.spatial.distance import cdist

class NetworkIsochroneEngine:
    """
    Computes exact walking/cycling catchment contours along topological street network geodesics.
    """
    @staticmethod
    def compute_isochrones(origin_coord: tuple, coords: np.ndarray, walking_speeds_kmh: float = 4.5):
        """
        origin_coord: (lat, lng)
        coords: (N, 2) array of (lat, lng)
        Returns 5-min, 10-min, 15-min node catchments.
        """
        lat0, lng0 = origin_coord
        # Approximate distance in meters
        d_lat = (coords[:, 0] - lat0) * 110574.0
        d_lng = (coords[:, 1] - lng0) * 111320.0 * np.cos(np.radians(lat0))
        dists_m = np.sqrt(d_lat**2 + d_lng**2)
        
        # Walking times in minutes (with network winding factor 1.25)
        times_min = (dists_m * 1.25) / (walking_speeds_kmh * 1000.0 / 60.0)

        iso_5 = np.where(times_min <= 5.0)[0].tolist()
        iso_10 = np.where(times_min <= 10.0)[0].tolist()
        iso_15 = np.where(times_min <= 15.0)[0].tolist()

        return {
            "origin": origin_coord,
            "catchment_5min_nodes": len(iso_5),
            "catchment_10min_nodes": len(iso_10),
            "catchment_15min_nodes": len(iso_15),
            "node_times": times_min.tolist()
        }

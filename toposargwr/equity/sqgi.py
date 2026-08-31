# -*- coding: utf-8 -*-
"""
Spatial Quality Gini Index (SQGI) & Lorenz Curve Integrator
"""
import numpy as np

class SpatialQualityGini:
    """Compute Spatial Quality Gini Index (SQGI) and Lorenz Distribution."""
    @staticmethod
    def compute(amenity_scores: np.ndarray):
        y = np.sort(np.maximum(amenity_scores, 1e-6))
        n = len(y)
        index = np.arange(1, n + 1)
        gini = float((2 * np.sum(index * y) - (n + 1) * np.sum(y)) / (n * np.sum(y)))
        
        cum_x = np.linspace(0, 100, 11).tolist()
        cum_y = [0.0]
        total_y = np.sum(y)
        for pct in np.linspace(10, 100, 10):
            idx = int(np.round((pct / 100.0) * n)) - 1
            cum_y.append(float(np.sum(y[:idx+1]) / total_y * 100.0))

        return {
            "sqgi": gini,
            "lorenz_x": cum_x,
            "lorenz_y": cum_y
        }

    @classmethod
    def calculate_sqgi(cls, amenity_scores: np.ndarray, q_scores: np.ndarray = None):
        res = cls.compute(amenity_scores)
        return res["sqgi"]

calculate_sqgi = SpatialQualityGini.calculate_sqgi

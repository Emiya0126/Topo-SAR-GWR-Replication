# -*- coding: utf-8 -*-
import numpy as np

class BivariateLISA:
    """
    Compute Bivariate Local Indicators of Spatial Association (LISA) for Vitality vs Amenity.
    """
    @staticmethod
    def compute(x: np.ndarray, y: np.ndarray, W: np.ndarray):
        z_x = (x - np.mean(x)) / (np.std(x) + 1e-8)
        z_y = (y - np.mean(y)) / (np.std(y) + 1e-8)
        lag_z_y = W @ z_y
        
        local_moran = z_x * lag_z_y
        quadrants = []
        is_deficit = []

        for i in range(len(x)):
            if z_x[i] >= 0 and lag_z_y[i] >= 0:
                quadrants.append("High-High (Synergy Core)")
                is_deficit.append(False)
            elif z_x[i] >= 0 and lag_z_y[i] < 0:
                quadrants.append("High-Low (Deficit Hotspot)")
                is_deficit.append(True)
            elif z_x[i] < 0 and lag_z_y[i] >= 0:
                quadrants.append("Low-High (Amenity Oasis)")
                is_deficit.append(False)
            else:
                quadrants.append("Low-Low (Depressed Fabric)")
                is_deficit.append(False)

        global_moran = float(np.mean(local_moran))
        return {
            "global_moran": global_moran,
            "local_moran": local_moran,
            "quadrants": quadrants,
            "is_deficit": is_deficit
        }

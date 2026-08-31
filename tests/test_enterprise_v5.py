# -*- coding: utf-8 -*-
"""
Unit Tests for UrbanTopo-Enterprise 5.0 Features
"""
import unittest
import numpy as np
from toposargwr.core.trace import HutchinsonTraceEstimator
from toposargwr.spatial.h3_grid import HexagonalSpatialGrid
from toposargwr.engine import UrbanTopoEngine

class TestEnterpriseV5(unittest.TestCase):

    def test_hutchinson_trace_estimator(self):
        n_dim = 50
        diag_weights = np.linspace(1.0, 5.0, n_dim)
        def op(v):
            return diag_weights * v
            
        res = HutchinsonTraceEstimator.estimate_trace(op, n_dim=n_dim, n_samples=250)
        expected_trace = float(np.sum(diag_weights))
        self.assertAlmostEqual(res["trace_estimate"], expected_trace, delta=15.0)
        self.assertGreaterEqual(res["std_error"], 0.0)

    def test_hexagonal_spatial_grid(self):
        hexagons = HexagonalSpatialGrid.generate_hex_mesh(31.2304, 121.4737, radius_km=2.0, hex_size_m=300.0)
        self.assertGreater(len(hexagons), 20)
        first_hex = hexagons[0]
        self.assertIn("hex_id", first_hex)
        self.assertEqual(len(first_hex["polygon"]), 6)
        self.assertIn("vitality_index", first_hex)

    def test_urban_topo_pipeline_engine(self):
        engine = UrbanTopoEngine("shanghai")
        res = engine.run_full_pipeline(gamma=0.25, bandwidth=90, k_spatial=8)
        self.assertIn("metrics", res)
        self.assertIn("r2", res["metrics"])
        self.assertIn("deficit_tracts", res["metrics"])
        self.assertGreater(len(res["nodes"]), 1000)
        self.assertGreater(len(res["buildings"]), 500)

if __name__ == "__main__":
    unittest.main()

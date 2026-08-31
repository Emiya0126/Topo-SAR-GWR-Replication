# -*- coding: utf-8 -*-
"""
Unit & Integration Tests for toposargwr Core Engineering Stack
"""
import unittest
import numpy as np
from toposargwr.core.manifold import build_symmetrized_laplacian, build_knn_spatial_weights
from toposargwr.core.solver import TopoSARGWREstimator
from toposargwr.spatial.lisa import BivariateLISA
from toposargwr.equity.sqgi import SpatialQualityGini

class TestTopoSARGWR(unittest.TestCase):

    def test_laplacian_symmetry_and_psd(self):
        coords = np.random.rand(50, 2) * 1000.0
        L = build_symmetrized_laplacian(coords, sigma=500.0, k_neighbors=6).toarray()
        
        # Symmetry test
        np.testing.assert_allclose(L, L.T, atol=1e-10)
        
        # Zero row sum test (Laplacian property)
        np.testing.assert_allclose(np.sum(L, axis=1), np.zeros(50), atol=1e-10)
        
        # Positive semi-definite eigenvalues
        eigvals = np.linalg.eigvalsh(L)
        self.assertTrue(np.min(eigvals) >= -1e-8)

    def test_knn_spatial_weights_row_standardized(self):
        coords = np.random.rand(40, 2) * 500.0
        W = build_knn_spatial_weights(coords, k=5)
        
        self.assertEqual(W.shape, (40, 40))
        # Row sum must equal 1
        np.testing.assert_allclose(np.sum(W, axis=1), np.ones(40), atol=1e-10)

    def test_toposargwr_solver_convergence(self):
        np.random.seed(123)
        N = 100
        coords = np.random.rand(N, 2) * 2000.0
        X = np.column_stack([np.ones(N), np.random.rand(N, 3)])
        y = 5.0 + 2.0 * X[:, 1] - 1.5 * X[:, 2] + np.random.normal(0, 0.5, N)
        
        solver = TopoSARGWREstimator(coords, k_spatial=6, bandwidth=30, gamma=0.2)
        res = solver.fit(y, X)
        
        self.assertIn("r2", res)
        self.assertIn("rho", res)
        self.assertIn("beta_matrix", res)
        self.assertEqual(res["beta_matrix"].shape, (N, 4))
        self.assertTrue(res["r2"] > 0.0)

    def test_lisa_and_sqgi(self):
        x = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
        y = np.array([5.0, 4.0, 3.0, 2.0, 1.0])
        W = np.eye(5)
        
        lisa = BivariateLISA.compute(x, y, W)
        self.assertEqual(len(lisa["quadrants"]), 5)
        
        sqgi = SpatialQualityGini.compute(x)
        self.assertTrue(0.0 <= sqgi["sqgi"] <= 1.0)
        self.assertEqual(len(sqgi["lorenz_x"]), len(sqgi["lorenz_y"]))

if __name__ == "__main__":
    unittest.main()

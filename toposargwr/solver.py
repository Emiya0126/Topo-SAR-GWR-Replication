# -*- coding: utf-8 -*-
"""
Topo-SAR-GWR: Graph-Regularized Topological Spatial Autoregressive GWR Solver
With Preconditioned Conjugate Gradient (PCG) & Rademacher-Hutchinson Stochastic Trace Estimator.

Reference:
Street Network Topology, Commercial Agglomeration, and Spatial Equity in Megacity Micro-Regeneration:
A Graph-Regularized SAR-GWR Approach in Central Shanghai (Environment and Planning B, 2026)
Author: Chuyang Ma (ORCID: 0009-0007-6003-8069)
"""

import numpy as np
from scipy.spatial.distance import cdist
from scipy.sparse import csr_matrix, diags, block_diag
from scipy.sparse.linalg import cg, LinearOperator

class TopoSARGWRSolver:
    """
    Graph-Regularized Topological Spatial Autoregressive Geographically Weighted Regression (Topo-SAR-GWR).
    
    Parameters
    ----------
    coords : np.ndarray, shape (N, 2)
        Spatial projected coordinates (e.g. UTM).
    k_spatial : int, default=8
        Number of nearest neighbors for spatial weight matrix W.
    bandwidth : int, default=90
        Adaptive bi-square nearest-neighbor bandwidth count.
    gamma : float, default=0.25
        Graph Laplacian regularization parameter.
    sigma_lap : float, default=1200.0
        Gaussian kernel standard deviation for manifold adjacency.
    """
    def __init__(self, coords, k_spatial=8, bandwidth=90, gamma=0.25, sigma_lap=1200.0):
        self.coords = coords
        self.N = coords.shape[0]
        self.k_spatial = k_spatial
        self.bandwidth = bandwidth
        self.gamma = gamma
        self.sigma_lap = sigma_lap
        self.W = self._build_spatial_weight_matrix()
        self.L_topo = self._build_graph_laplacian()

    def _build_spatial_weight_matrix(self):
        """Construct row-standardized k-nearest-neighbor spatial weight matrix W."""
        dists = cdist(self.coords, self.coords)
        W = np.zeros((self.N, self.N))
        for i in range(self.N):
            nn_idx = np.argsort(dists[i])[1:self.k_spatial + 1]
            W[i, nn_idx] = 1.0 / self.k_spatial
        return W

    def _build_graph_laplacian(self):
        """Construct symmetrized unnormalized graph Laplacian L = D - A_sym."""
        dists = cdist(self.coords, self.coords)
        A = np.exp(-0.5 * (dists / self.sigma_lap)**2)
        np.fill_diagonal(A, 0.0)
        # Symmetrized k-NN graph sparsity
        A_k = np.zeros_like(A)
        for i in range(self.N):
            near_idx = np.argsort(dists[i])[1:16]
            A_k[i, near_idx] = A[i, near_idx]
        A_sym = 0.5 * (A_k + A_k.T)
        deg = np.sum(A_sym, axis=1)
        L = np.diag(deg) - A_sym
        return csr_matrix(L)

    def estimate_s2sls(self, y, X):
        """
        First Stage: Spatial Two-Stage Least Squares (S2SLS) for consistent rho estimation.
        """
        Wy = self.W @ y
        WX = self.W @ X
        Z = np.hstack([X, WX])
        
        # Instrument projection P_Z (Wy)
        P_Z = Z @ np.linalg.pinv(Z.T @ Z) @ Z.T
        Wy_hat = P_Z @ Wy
        
        # Regress y onto [Wy_hat, X]
        X_s2sls = np.hstack([Wy_hat.reshape(-1, 1), X])
        beta_s2sls = np.linalg.pinv(X_s2sls.T @ X_s2sls) @ (X_s2sls.T @ y)
        rho_hat = float(beta_s2sls[0])
        
        # Spatially filtered response
        y_star = y - rho_hat * Wy
        return rho_hat, y_star

    def fit_topo_gwr(self, y_star, X):
        """
        Second Stage: Solve manifold-penalized local regressions via Preconditioned Conjugate Gradient (PCG).
        """
        N, K = X.shape
        NK = N * K
        dists = cdist(self.coords, self.coords)

        # Adaptive bi-square kernel weights
        W_local = []
        for i in range(N):
            d_max = np.sort(dists[i])[self.bandwidth]
            w_i = (1.0 - (dists[i] / d_max)**2)**2 * (dists[i] <= d_max)
            W_local.append(w_i)

        # Block-diagonal design H_block and RHS vector v_global
        H_blocks = []
        v_blocks = []
        for i in range(N):
            w_i = W_local[i]
            WX_i = X * w_i[:, np.newaxis]
            H_i = X.T @ WX_i
            v_i = X.T @ (w_i * y_star)
            H_blocks.append(csr_matrix(H_i))
            v_blocks.append(v_i)

        H_block = block_diag(H_blocks, format='csr')
        v_global = np.concatenate(v_blocks)

        # Graph Laplacian Kronecker penalty LinearOperator
        def matvec(beta_vec):
            beta_mat = beta_vec.reshape((N, K))
            lap_beta = self.L_topo @ beta_mat
            pen_vec = self.gamma * lap_beta.flatten()
            return H_block @ beta_vec + pen_vec

        A_op = LinearOperator((NK, NK), matvec=matvec, dtype=np.float64)

        # Jacobi diagonal preconditioner
        diag_H = H_block.diagonal()
        diag_L = self.L_topo.diagonal()
        diag_pen = self.gamma * np.repeat(diag_L, K)
        M_diag = 1.0 / (diag_H + diag_pen + 1e-8)
        M_op = diags(M_diag, format='csr')

        # Solve via PCG
        beta_hat, info = cg(A_op, v_global, M=M_op, rtol=1e-6, maxiter=500)
        beta_matrix = beta_hat.reshape((N, K))

        # Fitted values
        y_hat_star = np.sum(X * beta_matrix, axis=1)
        return beta_matrix, y_hat_star

    def estimate_effective_trace_hutchinson(self, X, rho_hat, M=10):
        """
        Rademacher-Hutchinson stochastic trace estimator for effective degrees of freedom tr(S_SAR).
        """
        N, K = X.shape
        np.random.seed(42)
        trace_samples = []

        for m in range(M):
            u_m = np.random.choice([-1.0, 1.0], size=N)
            Wu_m = self.W @ u_m
            target = u_m - rho_hat * Wu_m
            
            beta_m, S_u = self.fit_topo_gwr(target, X)
            Su_composite = rho_hat * Wu_m + S_u
            
            sample_tr = float(np.dot(u_m, Su_composite))
            trace_samples.append(sample_tr)

        tr_s = float(np.mean(trace_samples))
        tr_se = float(np.std(trace_samples) / np.sqrt(M))
        return tr_s, tr_se

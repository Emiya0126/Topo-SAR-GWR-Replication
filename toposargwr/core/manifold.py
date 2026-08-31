# -*- coding: utf-8 -*-
import numpy as np
from scipy.spatial.distance import cdist
from scipy.sparse import csr_matrix

def build_symmetrized_laplacian(coords: np.ndarray, sigma: float = 1200.0, k_neighbors: int = 15) -> csr_matrix:
    """
    Construct a symmetric, positive semi-definite Graph Laplacian L_topo = D - A_sym.
    """
    N = coords.shape[0]
    dists = cdist(coords, coords)
    A = np.exp(-0.5 * (dists / sigma)**2)
    np.fill_diagonal(A, 0.0)

    # Enforce k-NN sparsity and symmetry
    A_sparse = np.zeros_like(A)
    for i in range(N):
        nearest = np.argsort(dists[i])[1:k_neighbors + 1]
        A_sparse[i, nearest] = A[i, nearest]

    A_sym = 0.5 * (A_sparse + A_sparse.T)
    degrees = np.sum(A_sym, axis=1)
    L = np.diag(degrees) - A_sym
    return csr_matrix(L)

def build_knn_spatial_weights(coords: np.ndarray, k: int = 8) -> np.ndarray:
    """
    Construct row-standardized k-nearest neighbors spatial weight matrix W.
    """
    N = coords.shape[0]
    dists = cdist(coords, coords)
    W = np.zeros((N, N), dtype=np.float64)
    for i in range(N):
        nn = np.argsort(dists[i])[1:k + 1]
        W[i, nn] = 1.0 / float(k)
    return W

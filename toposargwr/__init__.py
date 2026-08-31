# -*- coding: utf-8 -*-
"""
Topo-SAR-GWR: Graph-Regularized Spatial Autoregressive Geographically Weighted Regression
"""
from toposargwr.core.manifold import (
    build_symmetrized_laplacian,
    build_knn_spatial_weights,
    compute_graph_laplacian,
    compute_spatial_weights
)
from toposargwr.core.solver import TopoSARGWREstimator, TopoSARGWRSolver
from toposargwr.spatial.lisa import BivariateLISA
from toposargwr.equity.sqgi import SpatialQualityGini
from toposargwr.equity.statutory_cad import StatutoryZoningEngine

__version__ = "4.5.0"
__all__ = [
    "build_symmetrized_laplacian",
    "build_knn_spatial_weights",
    "compute_graph_laplacian",
    "compute_spatial_weights",
    "TopoSARGWREstimator",
    "TopoSARGWRSolver",
    "BivariateLISA",
    "SpatialQualityGini",
    "StatutoryZoningEngine"
]

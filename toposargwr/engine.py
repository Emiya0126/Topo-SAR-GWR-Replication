# -*- coding: utf-8 -*-
"""
UrbanTopo-Enterprise Pipeline Orchestrator (v5.0-PRO)
"""
import time
import numpy as np
from toposargwr.io.osm import GlobalOSMPipeline
from toposargwr.core.manifold import build_symmetrized_laplacian, build_knn_spatial_weights
from toposargwr.core.solver import TopoSARGWREstimator
from toposargwr.core.trace import HutchinsonTraceEstimator
from toposargwr.spatial.lisa import BivariateLISA
from toposargwr.spatial.h3_grid import HexagonalSpatialGrid
from toposargwr.equity.sqgi import SpatialQualityGini
from toposargwr.equity.statutory_cad import StatutoryZoningEngine
from toposargwr.cad.generator import GenerativePlanningCAD
from toposargwr.simulation.agents import PedestrianMobilitySimulator

class UrbanTopoEngine:
    """
    Enterprise multi-tenant spatial graph AI and generative planning twin engine.
    """
    def __init__(self, city_id: str = "shanghai"):
        self.city_id = city_id
        self.city_data = GlobalOSMPipeline.fetch_city_data(city_id)
        self.nodes = self.city_data["nodes"]
        self.buildings = self.city_data["buildings"]
        self.meta = self.city_data["city_meta"]

    def run_full_pipeline(self, gamma: float = 0.25, bandwidth: int = 90, k_spatial: int = 8) -> dict:
        t0 = time.time()
        coords = np.array([[n["lat"], n["lng"]] for n in self.nodes])
        X = np.array([[n["integration"], n["transit"], n["degree"]] for n in self.nodes])
        y = np.array([n["storefront"] for n in self.nodes])
        amenity = np.array([n["green"] for n in self.nodes])

        W = build_knn_spatial_weights(coords, k=k_spatial)

        # 1. High-Performance Graph Estimator
        estimator = TopoSARGWREstimator(coords=coords, gamma=gamma, bandwidth=bandwidth, k_spatial=k_spatial)
        est_res = estimator.fit(y=y, X=X)

        # 2. Bivariate LISA & Equity Diagnostics
        lisa_engine = BivariateLISA()
        lisa_res = lisa_engine.compute(y, amenity, W=W)
        
        sqgi_res = SpatialQualityGini.compute(amenity)

        # 3. Update Node States
        for i, node in enumerate(self.nodes):
            node["beta_int"] = round(float(est_res["beta_matrix"][i, 0]), 3)
            node["beta_tra"] = round(float(est_res["beta_matrix"][i, 1]), 3)
            node["beta_deg"] = round(float(est_res["beta_matrix"][i, 2]), 3)
            node["lisa"] = lisa_res["quadrants"][i]
            node["is_deficit"] = (node["lisa"] == "High-Low (Deficit)")

        deficit_count = sum(1 for n in self.nodes if n["is_deficit"])

        # 4. Multi-Agent 10k Simulation
        sim_res = PedestrianMobilitySimulator.run_simulation(self.nodes, total_agents=10000)

        elapsed = time.time() - t0

        return {
            "city_id": self.city_id,
            "metrics": {
                "r2": f"{est_res['r2']:.4f}",
                "rho": f"{est_res['rho']:.4f}",
                "aicc": f"{est_res['aicc']:.2f}",
                "sqgi": f"{sqgi_res['sqgi']:.4f}",
                "iterations": f"{est_res['iterations']} steps",
                "solve_time": f"{est_res['solve_time']:.3f} s",
                "total_nodes": len(self.nodes),
                "deficit_tracts": deficit_count,
                "total_buildings": len(self.buildings),
                "pipeline_elapsed_sec": round(elapsed, 3)
            },
            "nodes": self.nodes,
            "buildings": self.buildings,
            "simulation": sim_res["simulation_meta"],
            "city_meta": self.meta
        }

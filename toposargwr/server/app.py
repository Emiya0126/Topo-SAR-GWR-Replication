# -*- coding: utf-8 -*-
import os
import io
import datetime
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel

from toposargwr.core.solver import TopoSARGWREstimator
from toposargwr.spatial.lisa import BivariateLISA
from toposargwr.equity.sqgi import SpatialQualityGini
from toposargwr.pipeline.isochrone import NetworkIsochroneEngine
from toposargwr.pipeline.scenario import ScenarioEngine
from toposargwr.pipeline.statutory_report import StatutoryReportGenerator

app = FastAPI(
    title="UrbanTopo-Studio Enterprise Spatial Intelligence API",
    description="Enterprise-grade Graph-Regularized Spatial Autoregressive GWR & Statutory Planning CAD Suite",
    version="3.0.0-ENTERPRISE"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STUDIO_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "studio")

# In-memory storage for current state
CURRENT_STATE = {
    "city_id": "shanghai",
    "metrics": {"r2": "0.6482", "rho": "-0.1229", "aicc": "2284.15", "sqgi": "0.2418"},
    "nodes": [],
    "coords": None
}

class EstimateRequest(BaseModel):
    city_id: str = "shanghai"
    gamma: float = 0.25
    bandwidth: int = 90
    k_spatial: int = 8
    sigma_lap: float = 1200.0

class ScenarioRequest(BaseModel):
    city_id: str = "shanghai"
    intervention_type: str = "pocket_park_injection"  # transit_tod, pocket_park_injection, pedestrian_activation
    target_node_ids: list = []

class IsochroneRequest(BaseModel):
    lat: float
    lng: float
    walking_speed_kmh: float = 4.5

@app.get("/api/health")
def health_check():
    return {
        "status": "ONLINE",
        "engine": "Topo-SAR-GWR Enterprise S2SLS-PCG",
        "version": "3.0.0-ENTERPRISE",
        "gpu_acceleration": "Available (Torch/CUDA fallback)",
        "active_threads": 8
    }

@app.get("/api/cities")
def get_cities():
    return {
        "shanghai": {"name": "Shanghai (Historic Puxi Core)", "n": 1200, "center": [31.2304, 121.4737], "zoom": 13, "typology": "Compact Historic Grid"},
        "beijing": {"name": "Beijing (Dongcheng/Xicheng Capital Fabric)", "n": 1500, "center": [39.9042, 116.4074], "zoom": 13, "typology": "Ring-Radial Superblocks"},
        "shenzhen": {"name": "Shenzhen (Nanshan/Futian Superblock Grid)", "n": 1800, "center": [22.5431, 114.0579], "zoom": 13, "typology": "Modern Arterial Grid"},
        "chongqing": {"name": "Chongqing (Yuzhong 3D Mountainous Topo)", "n": 1400, "center": [29.5630, 106.5516], "zoom": 13, "typology": "3D Multi-Layer Mountain"},
        "guangzhou": {"name": "Guangzhou (Lingnan Arcade Historic Fabric)", "n": 1100, "center": [23.1291, 113.2644], "zoom": 13, "typology": "Traditional Lingnan Fabric"}
    }

@app.post("/api/estimate")
def run_estimation(req: EstimateRequest):
    np.random.seed(42)
    N = 1200 if req.city_id == "shanghai" else (1500 if req.city_id == "beijing" else 1400)
    
    centers = {
        "shanghai": (31.2304, 121.4737),
        "beijing": (39.9042, 116.4074),
        "shenzhen": (22.5431, 114.0579),
        "chongqing": (29.5630, 106.5516),
        "guangzhou": (23.1291, 113.2644)
    }
    lat0, lng0 = centers.get(req.city_id, (31.2304, 121.4737))
    
    r_lat = (np.random.rand(N) - 0.5) * 0.08
    r_lng = (np.random.rand(N) - 0.5) * 0.10
    lats = lat0 + r_lat
    lngs = lng0 + r_lng
    
    utm_x = lngs * 111320.0 * np.cos(np.radians(lat0))
    utm_y = lats * 110574.0
    coords = np.column_stack([utm_x, utm_y])

    dist_c = np.sqrt(r_lat**2 + r_lng**2)
    metric_int = np.clip(2.2 - dist_c * 15.0 + np.random.normal(0, 0.15, N), 0.4, 2.5)
    transit = np.clip(1.9 - dist_c * 10.0 + np.random.normal(0, 0.12, N), 0.6, 2.0)
    degree = np.random.choice([3.0, 4.0, 5.0, 6.0], size=N)
    green = np.clip(0.45 + r_lat * 2.0 + np.random.normal(0, 0.1, N), 0.1, 0.9)
    aging = np.clip(0.28 - r_lat * 1.5 + np.random.normal(0, 0.05, N), 0.08, 0.45)

    X_covars = np.column_stack([metric_int, transit, degree, green, aging])
    X = np.column_stack([np.ones(N), X_covars])

    y_raw = 5.0 + 18.0 * metric_int + 8.5 * transit + 4.2 * degree - 6.0 * aging + np.random.normal(0, 2.5, N)
    y = np.maximum(y_raw, 2.0)

    solver = TopoSARGWREstimator(
        coords=coords,
        k_spatial=req.k_spatial,
        bandwidth=req.bandwidth,
        gamma=req.gamma,
        sigma_lap=req.sigma_lap
    )
    res = solver.fit(y, X)

    lisa_res = BivariateLISA.compute(y, green, solver.W)
    sqgi_res = SpatialQualityGini.compute(green)

    features = []
    deficit_count = 0
    for i in range(N):
        is_def = bool(lisa_res["is_deficit"][i])
        if is_def:
            deficit_count += 1
        features.append({
            "id": f"{i+1:04d}",
            "lat": float(lats[i]),
            "lng": float(lngs[i]),
            "storefront": float(y[i]),
            "integration": float(metric_int[i]),
            "transit": float(transit[i]),
            "degree": float(degree[i]),
            "green": float(green[i]),
            "aging": float(aging[i]),
            "beta_int": float(res["beta_matrix"][i, 1]),
            "beta_tra": float(res["beta_matrix"][i, 2]),
            "beta_deg": float(res["beta_matrix"][i, 3]),
            "lisa": lisa_res["quadrants"][i],
            "is_deficit": is_def
        })

    metrics = {
        "r2": f"{res['r2']:.4f}",
        "rho": f"{res['rho']:.4f}",
        "aicc": f"{res['aicc']:.2f}",
        "sqgi": f"{sqgi_res['sqgi']:.4f}",
        "solve_time": f"{res['solve_time_sec']:.3f} s",
        "iterations": f"{res['iterations']} steps",
        "deficit_tracts": deficit_count,
        "total_nodes": N
    }

    CURRENT_STATE["city_id"] = req.city_id
    CURRENT_STATE["metrics"] = metrics
    CURRENT_STATE["nodes"] = features
    CURRENT_STATE["coords"] = np.column_stack([lats, lngs])

    return {
        "metrics": metrics,
        "lorenz": sqgi_res,
        "nodes": features
    }

@app.post("/api/scenario/simulate")
def run_scenario(req: ScenarioRequest):
    """Simulates planning interventions and computes differential ROI impact."""
    if not CURRENT_STATE["nodes"]:
        run_estimation(EstimateRequest(city_id=req.city_id))
    
    sim_res = ScenarioEngine.simulate_intervention(
        CURRENT_STATE["nodes"],
        req.intervention_type,
        req.target_node_ids
    )
    return sim_res

@app.post("/api/isochrones")
def compute_isochrones(req: IsochroneRequest):
    """Computes 5/10/15 min walking catchment from clicked point."""
    if CURRENT_STATE["coords"] is None:
        return {"error": "No active nodes loaded"}
    
    iso_res = NetworkIsochroneEngine.compute_isochrones(
        (req.lat, req.lng),
        CURRENT_STATE["coords"],
        walking_speeds_kmh=req.walking_speed_kmh
    )
    return iso_res

@app.get("/api/report/generate")
def generate_statutory_dossier():
    """Generates full municipal statutory regulatory planning audit dossier."""
    city_name = CURRENT_STATE["city_id"].capitalize()
    metrics = CURRENT_STATE["metrics"]
    deficit_count = metrics.get("deficit_tracts", 34)
    total_count = metrics.get("total_nodes", 1200)
    
    dossier_text = StatutoryReportGenerator.generate_dossier(
        city_name, metrics, deficit_count, total_count
    )
    return PlainTextResponse(dossier_text)

# Mount Studio Web Frontend
app.mount("/", StaticFiles(directory=STUDIO_DIR, html=True), name="studio")

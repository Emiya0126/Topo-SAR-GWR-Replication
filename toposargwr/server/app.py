# -*- coding: utf-8 -*-
"""
UrbanTopo-Enterprise 5.0 High-Throughput Spatial Graph REST API Server
"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import numpy as np

from toposargwr.engine import UrbanTopoEngine
from toposargwr.spatial.h3_grid import HexagonalSpatialGrid
from toposargwr.cad.generator import GenerativePlanningCAD
from toposargwr.simulation.agents import PedestrianMobilitySimulator
from toposargwr.equity.statutory_cad import StatutoryZoningEngine
from toposargwr.pipeline.scenario import ScenarioEngine
from toposargwr.pipeline.statutory_report import StatutoryReportGenerator

app = FastAPI(
    title="UrbanTopo::Enterprise Pro API",
    description="Mission-Critical Spatial Graph AI, 3D Digital Twin & Statutory CAD Suite",
    version="5.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Active State Memory Cache
ENGINES = {
    "shanghai": UrbanTopoEngine("shanghai")
}
CURRENT_ENGINE = ENGINES["shanghai"]
CURRENT_STATE = CURRENT_ENGINE.run_full_pipeline()

class EstimateRequest(BaseModel):
    city_id: str = "shanghai"
    gamma: float = 0.25
    bandwidth: int = 90
    k_spatial: int = 8

class CadTransitRequest(BaseModel):
    lat: float
    lng: float
    catchment_radius_m: float = 500.0

class ScenarioRequest(BaseModel):
    city_id: str = "shanghai"
    intervention_type: str = "pocket_park_injection"

class AgentSimRequest(BaseModel):
    total_agents: int = 10000
    peak_period: str = "Evening Peak"

class ParcelAuditRequest(BaseModel):
    land_use_code: str = "B/R"
    target_far: float = 3.2
    contributed_green_sqm: float = 300.0
    total_site_sqm: float = 1500.0

@app.post("/api/estimate")
def run_model_estimation(req: EstimateRequest):
    global CURRENT_ENGINE, CURRENT_STATE
    if req.city_id not in ENGINES:
        ENGINES[req.city_id] = UrbanTopoEngine(req.city_id)
    CURRENT_ENGINE = ENGINES[req.city_id]
    
    CURRENT_STATE = CURRENT_ENGINE.run_full_pipeline(
        gamma=req.gamma, bandwidth=req.bandwidth, k_spatial=req.k_spatial
    )
    return JSONResponse(CURRENT_STATE)

@app.get("/api/spatial/h3-grid")
def get_h3_grid(city_id: str = "shanghai"):
    meta = CURRENT_STATE.get("city_meta", {})
    center = meta.get("center", [31.2304, 121.4737])
    hexagons = HexagonalSpatialGrid.generate_hex_mesh(center[0], center[1], radius_km=2.5, hex_size_m=250.0)
    return JSONResponse({"city_id": city_id, "hexagons": hexagons, "total_hexagons": len(hexagons)})

@app.post("/api/cad/add-transit")
def cad_add_transit_station(req: CadTransitRequest):
    global CURRENT_STATE
    res = GenerativePlanningCAD.add_transit_station(
        CURRENT_STATE["nodes"], req.lat, req.lng, req.catchment_radius_m
    )
    CURRENT_STATE["nodes"] = res["nodes"]
    return JSONResponse(res)

@app.post("/api/simulation/pedestrian")
def simulate_pedestrian_agents(req: AgentSimRequest):
    res = PedestrianMobilitySimulator.run_simulation(
        CURRENT_STATE["nodes"], total_agents=req.total_agents
    )
    return JSONResponse(res)

@app.post("/api/cad/audit-parcel")
def audit_parcel_compliance(req: ParcelAuditRequest):
    audit = StatutoryZoningEngine.audit_parcel_compliance(
        land_use_code=req.land_use_code,
        target_far=req.target_far,
        contributed_green_sqm=req.contributed_green_sqm,
        total_site_sqm=req.total_site_sqm
    )
    return JSONResponse(audit)

@app.post("/api/scenario/simulate")
def simulate_planning_scenario(req: ScenarioRequest):
    res = ScenarioEngine.simulate_intervention(CURRENT_STATE["nodes"], req.intervention_type)
    return JSONResponse(res)

@app.get("/api/report/generate")
def generate_statutory_dossier(lang: str = "en"):
    city_name = CURRENT_STATE.get("city_meta", {}).get("name", "Shanghai")
    metrics = CURRENT_STATE["metrics"]
    deficit_count = metrics.get("deficit_tracts", 34)
    total_count = metrics.get("total_nodes", 1200)
    
    dossier_text = StatutoryReportGenerator.generate_dossier(
        city_name, metrics, deficit_count, total_count, lang=lang
    )
    return PlainTextResponse(dossier_text)

# Mount Static Frontend Files
STUDIO_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "studio")
if os.path.exists(STUDIO_DIR):
    app.mount("/", StaticFiles(directory=STUDIO_DIR, html=True), name="studio")

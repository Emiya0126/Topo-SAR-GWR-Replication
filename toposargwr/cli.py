# -*- coding: utf-8 -*-
"""
UrbanTopo-Enterprise Command-Line Interface (CLI)
"""
import sys
import argparse
import uvicorn
from toposargwr.engine import UrbanTopoEngine
from toposargwr.equity.statutory_cad import StatutoryZoningEngine

def main():
    parser = argparse.ArgumentParser(
        prog="urbantopo",
        description="UrbanTopo::Enterprise Pro - Mission-Critical Spatial Graph AI & Statutory CAD CLI"
    )
    subparsers = parser.add_subparsers(dest="command", help="Available subcommands")

    # Command 1: studio
    studio_parser = subparsers.add_parser("studio", help="Launch the interactive 3D Web Studio server")
    studio_parser.add_argument("--port", type=int, default=8899, help="Port to listen on (default: 8899)")
    studio_parser.add_argument("--host", type=str, default="0.0.0.0", help="Host address (default: 0.0.0.0)")

    # Command 2: estimate
    estimate_parser = subparsers.add_parser("estimate", help="Run spatial econometric estimation for a city")
    estimate_parser.add_argument("--city", type=str, default="shanghai", help="City key (shanghai, beijing, tokyo, etc.)")
    estimate_parser.add_argument("--gamma", type=float, default=0.25, help="Manifold stiffness gamma (default: 0.25)")
    estimate_parser.add_argument("--bandwidth", type=int, default=90, help="Adaptive bandwidth b (default: 90)")
    estimate_parser.add_argument("--k-spatial", type=int, default=8, help="k-NN spatial lag neighbors (default: 8)")

    # Command 3: audit-parcel
    audit_parser = subparsers.add_parser("audit-parcel", help="Audit parcel statutory planning compliance (GB 50137-2011)")
    audit_parser.add_argument("--land-use", type=str, default="B/R", help="Land use code (B1, R2, B/R, A3, G1)")
    audit_parser.add_argument("--target-far", type=float, default=3.2, help="Proposed Floor Area Ratio (FAR)")
    audit_parser.add_argument("--site-sqm", type=float, default=1500.0, help="Total parcel site area in m2")
    audit_parser.add_argument("--green-sqm", type=float, default=300.0, help="Contributed pocket park green space area in m2")

    args = parser.parse_args()

    if args.command == "studio":
        print(f"[*] Launching UrbanTopo-Enterprise 3D Web Studio on http://{args.host}:{args.port}...")
        uvicorn.run("toposargwr.server.app:app", host=args.host, port=args.port, reload=False)

    elif args.command == "estimate":
        print(f"[*] Initializing UrbanTopo Engine for {args.city.upper()}...")
        engine = UrbanTopoEngine(args.city)
        res = engine.run_full_pipeline(gamma=args.gamma, bandwidth=args.bandwidth, k_spatial=args.k_spatial)
        metrics = res["metrics"]
        print("=" * 80)
        print(f"  UrbanTopo-Enterprise Estimation Results: {args.city.upper()}")
        print("=" * 80)
        print(f"  R-squared (R2):            {metrics['r2']}")
        print(f"  Spatial Autoregression rho: {metrics['rho']}")
        print(f"  AICc Information Metric:   {metrics['aicc']}")
        print(f"  SQGI Spatial Gini Index:   {metrics['sqgi']}")
        print(f"  PCG Solver Convergence:    {metrics['iterations']} in {metrics['solve_time']}")
        print(f"  Deficit Hotspot Tracts:    {metrics['deficit_tracts']} / {metrics['total_nodes']}")
        print(f"  3D Building Massings:      {metrics['total_buildings']} LOD1 structures")
        print("=" * 80)

    elif args.command == "audit-parcel":
        audit = StatutoryZoningEngine.audit_parcel_compliance(
            land_use_code=args.land_use,
            target_far=args.target_far,
            contributed_green_sqm=args.green_sqm,
            total_site_sqm=args.site_sqm
        )
        print("=" * 80)
        print("  Municipal Statutory Zoning Compliance Report (GB 50137-2011)")
        print("=" * 80)
        print(f"  Land Use Code:        {audit['land_use_code']} ({audit['standard_name']})")
        print(f"  Target Proposed FAR:  {audit['target_far']}")
        print(f"  Allowable FAR Limit:  {audit['allowable_far']}")
        print(f"  Earned FAR Bonus:     +{audit['earned_far_bonus']} (Green Ratio: {audit['green_ratio_pct']}%)")
        print(f"  Compliance Status:    {'[PASS] Compliant' if audit['is_compliant'] else '[FAIL] Violation'}")
        print("=" * 80)

    else:
        parser.print_help()

if __name__ == "__main__":
    main()

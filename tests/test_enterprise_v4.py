# -*- coding: utf-8 -*-
"""
Unit Tests for UrbanTopo-Enterprise 4.0 Modules
"""
import unittest
import numpy as np
from toposargwr.io.osm import GlobalOSMPipeline
from toposargwr.cad.generator import GenerativePlanningCAD
from toposargwr.simulation.agents import PedestrianMobilitySimulator
from toposargwr.equity.statutory_cad import StatutoryZoningEngine

class TestEnterpriseV4(unittest.TestCase):

    def test_global_osm_pipeline(self):
        data = GlobalOSMPipeline.fetch_city_data("tokyo")
        self.assertIn("nodes", data)
        self.assertIn("buildings", data)
        self.assertGreater(len(data["nodes"]), 1000)
        self.assertGreater(len(data["buildings"]), 500)
        self.assertEqual(data["city_meta"]["name"], "Tokyo (Shinjuku/Shibuya High-Density)")

    def test_cad_transit_injection(self):
        data = GlobalOSMPipeline.fetch_city_data("shanghai")
        nodes = data["nodes"]
        res = GenerativePlanningCAD.add_transit_station(nodes, 31.2304, 121.4737, catchment_radius_m=600.0)
        self.assertIn("affected_nodes", res)
        self.assertGreater(res["affected_nodes"], 0)
        self.assertEqual(len(res["nodes"]), len(nodes))

    def test_pedestrian_agent_simulation(self):
        data = GlobalOSMPipeline.fetch_city_data("shanghai")
        sim_res = PedestrianMobilitySimulator.run_simulation(data["nodes"], total_agents=10000)
        self.assertIn("simulation_meta", sim_res)
        self.assertGreater(sim_res["simulation_meta"]["total_monthly_gmv_wan"], 0)
        self.assertEqual(len(sim_res["node_metrics"]), len(data["nodes"]))

    def test_statutory_zoning_audit(self):
        audit = StatutoryZoningEngine.audit_parcel_compliance(
            land_use_code="B/R",
            target_far=3.6,
            contributed_green_sqm=300.0,
            total_site_sqm=1500.0
        )
        self.assertEqual(audit["land_use_code"], "B/R")
        self.assertGreater(audit["earned_far_bonus"], 0.0)
        self.assertTrue(audit["is_compliant"])
        self.assertIn("GB 50137-2011", audit["statutory_clause"])

if __name__ == "__main__":
    unittest.main()

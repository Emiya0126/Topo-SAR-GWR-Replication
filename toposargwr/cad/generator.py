# -*- coding: utf-8 -*-
"""
Interactive Generative Planning CAD Engine & Incremental Graph Modifier
"""
import numpy as np

class GenerativePlanningCAD:
    """
    Handles interactive drawing of new road segments, transit stations,
    and parcel subdivisions, recalculating topological manifolds in real time.
    """
    @staticmethod
    def add_new_street_link(nodes: list, start_node_id: str, end_node_id: str, capacity_bonus: float = 1.25):
        """Dynamically stitches a new street segment and propagates integration uplifts."""
        updated_nodes = [dict(n) for n in nodes]
        start_idx = next((i for i, n in enumerate(nodes) if n["id"] == start_node_id), None)
        end_idx = next((i for i, n in enumerate(nodes) if n["id"] == end_node_id), None)

        if start_idx is not None and end_idx is not None:
            # Boost branching degree and metric integration in radius
            for idx in [start_idx, end_idx]:
                updated_nodes[idx]["degree"] += 1
                updated_nodes[idx]["integration"] = min(2.5, updated_nodes[idx]["integration"] * 1.15)
                updated_nodes[idx]["storefront"] = updated_nodes[idx]["storefront"] * 1.18

        return updated_nodes

    @staticmethod
    def add_transit_station(nodes: list, lat: float, lng: float, catchment_radius_m: float = 500.0):
        """Injects a new transit hub and updates subway catchment distance gradients."""
        updated_nodes = []
        affected_count = 0
        for n in nodes:
            node = dict(n)
            d_lat = (node["lat"] - lat) * 110574.0
            d_lng = (node["lng"] - lng) * 111320.0 * np.cos(np.radians(lat))
            dist_m = np.sqrt(d_lat**2 + d_lng**2)

            if dist_m <= catchment_radius_m:
                boost = (1.0 - dist_m / catchment_radius_m) * 0.45
                node["transit"] = min(2.2, node["transit"] + boost)
                node["storefront"] = node["storefront"] * (1.0 + boost * 0.5)
                affected_count += 1

            updated_nodes.append(node)

        return {
            "affected_nodes": affected_count,
            "nodes": updated_nodes
        }

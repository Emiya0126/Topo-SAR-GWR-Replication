# -*- coding: utf-8 -*-
"""
10,000 Micro-Agent Pedestrian & Mobility Simulation Engine
"""
import numpy as np

class PedestrianMobilitySimulator:
    """
    Simulates 10,000 synthetic pedestrian agents traversing the street graph
    evaluating hourly footfall volume, storefront vacancy rates, and retail GMV.
    """
    @staticmethod
    def run_simulation(nodes: list, total_agents: int = 10000, peak_hour: str = "Evening Peak (18:00-20:00)"):
        N = len(nodes)
        integrations = np.array([n["integration"] for n in nodes])
        transits = np.array([n["transit"] for n in nodes])

        # Agent attraction weights
        attraction_probs = (integrations * 1.8 + transits * 1.2) ** 2
        attraction_probs /= np.sum(attraction_probs)

        # Distribute agents across nodes
        agent_counts = np.random.multinomial(total_agents, attraction_probs)

        total_gmv_wan = 0.0
        node_sim_metrics = []

        for i, n in enumerate(nodes):
            footfall = int(agent_counts[i] * 3.8 + np.random.randint(10, 50))
            # Vacancy inversely proportional to footfall
            vacancy_rate = max(0.01, round(0.28 - (footfall / 800.0) * 0.22, 3))
            # GMV estimation (¥10,000 RMB / month)
            monthly_gmv = round(footfall * 0.045 * (1.0 - vacancy_rate) * 28.0, 1)
            total_gmv_wan += monthly_gmv

            node_sim_metrics.append({
                "id": n["id"],
                "hourly_footfall": footfall,
                "vacancy_rate_pct": f"{vacancy_rate * 100:.1f}%",
                "monthly_gmv_wan": monthly_gmv
            })

        return {
            "simulation_meta": {
                "total_agents": total_agents,
                "peak_period": peak_hour,
                "total_monthly_gmv_wan": round(total_gmv_wan, 1),
                "avg_corridor_vacancy_rate": f"{np.mean([float(m['vacancy_rate_pct'].replace('%','')) for m in node_sim_metrics]):.1f}%"
            },
            "node_metrics": node_sim_metrics
        }

# -*- coding: utf-8 -*-
"""
National Spatial Master Planning Regulatory Compliance Engine (GB 50137-2011)
"""
class StatutoryZoningEngine:
    """
    Translates econometric topological elasticities into Chinese National Standard
    Statutory Detailed Regulatory Planning (控规单元附加图则与指标核定表).
    """
    GB_STANDARDS = {
        "R2": {"name": "二类居住用地 (Residential)", "max_far": 2.8, "min_green_ratio": 0.35, "building_density_cap": 0.28},
        "B1": {"name": "商业设施用地 (Commercial)", "max_far": 4.5, "min_green_ratio": 0.20, "building_density_cap": 0.45},
        "B/R": {"name": "商住混合用地 (Mixed-Use)", "max_far": 3.8, "min_green_ratio": 0.25, "building_density_cap": 0.38},
        "G1": {"name": "公园绿地 (Park Green Space)", "max_far": 0.05, "min_green_ratio": 0.85, "building_density_cap": 0.05}
    }

    @classmethod
    def audit_parcel_compliance(cls, land_use_code: str, target_far: float, contributed_green_sqm: float, total_site_sqm: float):
        std = cls.GB_STANDARDS.get(land_use_code, cls.GB_STANDARDS["B/R"])
        green_ratio = contributed_green_sqm / max(1.0, total_site_sqm)
        
        # FAR Bonus Calculation
        far_bonus = 0.0
        if green_ratio >= 0.15:
            far_bonus = round(min(0.6, (green_ratio - 0.10) * 2.0), 2)

        approved_max_far = std["max_far"] + far_bonus
        is_compliant = target_far <= approved_max_far

        return {
            "land_use_code": land_use_code,
            "standard_name": std["name"],
            "target_far": round(target_far, 2),
            "base_far_cap": std["max_far"],
            "earned_far_bonus": far_bonus,
            "allowable_far": approved_max_far,
            "approved_total_far": approved_max_far,
            "green_ratio_pct": round(green_ratio * 100, 1),
            "is_compliant": is_compliant,
            "statutory_clause": f"依据《城市规划编制办法》与GB 50137-2011，该地块贡献公共微绿地(比例{green_ratio*100:.1f}%)，核准容积率奖励+{far_bonus}，最终核准总容积率上限为{approved_max_far}。"
        }

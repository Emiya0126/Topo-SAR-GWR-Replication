# Topo-SAR-GWR: Graph-Regularized Topological Spatial Autoregressive GWR

[![Python 3.8+](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/downloads/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![ORCID](https://img.shields.io/badge/ORCID-0009--0007--6003--8069-green.svg)](https://orcid.org/0009-0007-6003-8069)

Open-access replication package and computational toolkit for:

> **Street Network Topology, Commercial Agglomeration, and Spatial Equity in Megacity Micro-Regeneration: A Graph-Regularized SAR-GWR Approach in Central Shanghai**  
> *Environment and Planning B: Urban Analytics and City Science* (2026)  
> Author: **Chuyang Ma** (Independent Researcher, Shanghai, China, ORCID: [0009-0007-6003-8069](https://orcid.org/0009-0007-6003-8069))

---

## 🌟 Overview

`Topo-SAR-GWR` integrates spatial autoregression, localized geographically weighted regression, and graph Laplacian manifold regularization to address three fundamental econometric challenges in high-density megacities:
1. **Spatial Boundary Truncation & Topological Geodesics**: Evaluates shortest-path metrics along actual road networks rather than Euclidean lines.
2. **Spatial Endogeneity**: Employs concentrated Profile Spatial Two-Stage Least Squares (Profile S2SLS) with spatial lag filtering ($\hat{\rho} = -0.1229$).
3. **Local Parameter Collinearity**: Solves manifold-penalized regressions via Preconditioned Conjugate Gradient (PCG) on a symmetrized graph Laplacian $\mathbf{L}_{topo}$.
4. **Stochastic Trace Degrees of Freedom**: Estimates effective model degrees of freedom via Rademacher-Hutchinson stochastic trace probing in seconds.

---

## 🚀 Quick Start

### 1. Installation

Clone this repository and install dependencies:

```bash
git clone https://github.com/Emiya0126/Topo-SAR-GWR-Replication.git
cd Topo-SAR-GWR-Replication
pip install -r requirements.txt
```

### 2. One-Click Empirical Replication

Run the replication script on the central Shanghai empirical dataset ($N=1,200$ nodes):

```bash
python demo_replication.py
```

### 3. Usage as a Python Library

```python
import numpy as np
from toposargwr import TopoSARGWRSolver

# Initialize solver with projected coordinates (UTM)
solver = TopoSARGWRSolver(coords=coords, k_spatial=8, bandwidth=90, gamma=0.25)

# Stage 1: S2SLS Spatial Lag
rho_hat, y_star = solver.estimate_s2sls(y, X)

# Stage 2: PCG Graph-Regularized GWR
beta_matrix, y_hat_star = solver.fit_topo_gwr(y_star, X)

# Stage 3: Hutchinson Trace Estimator
tr_s, tr_se = solver.estimate_effective_trace_hutchinson(X, rho_hat, M=10)
```

---

## 📁 Repository Structure

```
Topo-SAR-GWR-Replication/
├── data/
│   └── sample_shanghai_1200.csv     # Anonymized empirical spatial dataset (1,200 nodes)
├── toposargwr/
│   ├── __init__.py                  # Package initialization
│   └── solver.py                    # Core TopoSARGWRSolver implementation
├── demo_replication.py              # One-click standalone replication script
├── requirements.txt                 # Dependency specifications
├── LICENSE                          # MIT Open-Source License
└── README.md                        # Documentation and replication guide
```

---

## 📜 Citation

If you utilize this code or empirical methodology in your research, please cite:

```bibtex
@article{ma2026toposargwr,
  title={Street Network Topology, Commercial Agglomeration, and Spatial Equity in Megacity Micro-Regeneration: A Graph-Regularized SAR-GWR Approach in Central Shanghai},
  author={Ma, Chuyang},
  journal={Environment and Planning B: Urban Analytics and City Science},
  year={2026},
  publisher={SAGE Publications}
}
```

---

## ⚖️ License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

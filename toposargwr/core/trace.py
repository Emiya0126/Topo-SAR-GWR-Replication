# -*- coding: utf-8 -*-
"""
Rademacher-Hutchinson Stochastic Trace Estimator for Massive Spatial Operators
"""
import numpy as np

class HutchinsonTraceEstimator:
    """
    Estimates Tr(S) for large linear operators S without explicit matrix inversion
    using Rademacher random probe vectors v in {-1, +1}^N.
    Theorem (Hutchinson, 1990): E[v^T * S * v] = Tr(S).
    """
    @staticmethod
    def estimate_trace(operator_fn, n_dim: int, n_samples: int = 100, seed: int = 42) -> dict:
        rng = np.random.RandomState(seed)
        sample_traces = []

        for _ in range(n_samples):
            # Rademacher distribution: P(v_i = +1) = P(v_i = -1) = 0.5
            v = rng.choice([-1.0, 1.0], size=n_dim)
            Sv = operator_fn(v)
            v_t_Sv = float(np.dot(v, Sv))
            sample_traces.append(v_t_Sv)

        sample_traces = np.array(sample_traces)
        mean_tr = float(np.mean(sample_traces))
        std_err = float(np.std(sample_traces, ddof=1) / np.sqrt(n_samples))

        return {
            "trace_estimate": mean_tr,
            "std_error": std_err,
            "n_samples": n_samples,
            "relative_error": float(std_err / max(1e-6, abs(mean_tr)))
        }

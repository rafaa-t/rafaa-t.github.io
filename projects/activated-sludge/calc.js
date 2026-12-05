/* Activated sludge (CSTR) aeration basin design: calculation core.
   Line-for-line port of the five calc_step functions in the original
   Streamlit app (github.com/rafaa-t/CAEE-Hackathon-Spring-2026, app.py).
   Based on Metcalf & Eddy, Wastewater Engineering, 5th ed. */
(function (root) {
  "use strict";

  // Oxygen saturation at 1 atm, clean water (Table E-1), 0–35 °C
  const T_SAT = Array.from({ length: 36 }, (_, i) => i);
  const C_SAT = [14.62, 14.22, 13.83, 13.46, 13.11, 12.77, 12.45, 12.14, 11.84, 11.56,
    11.29, 11.03, 10.78, 10.54, 10.31, 10.08, 9.87, 9.66, 9.47, 9.28, 9.09,
    8.91, 8.74, 8.58, 8.40, 8.26, 8.11, 7.99, 7.83, 7.69, 7.56, 7.42, 7.30,
    7.18, 7.07, 6.95];

  function interp(x, xs, ys) {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
    let i = 1;
    while (xs[i] < x) i++;
    const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
    return ys[i - 1] + t * (ys[i] - ys[i - 1]);
  }
  function cSatStandard(T) { return interp(Math.max(0, Math.min(35, T)), T_SAT, C_SAT); }
  function cSatField(T, Pb, de, beta) { return beta * cSatStandard(T) * (Pb + de / 10.33); }
  function thetaCorrect(v20, T, theta) { return v20 * Math.pow(theta, T - 20); }
  function round2(x) { return Math.round(x * 100) / 100; }

  function step1(inp, a) {
    const bCOD = a.bCOD_BOD_ratio * inp.BOD;
    const nbCOD = inp.COD - bCOD;
    const nbsCOD = a.nbsCOD_fraction * inp.sCOD;
    return {
      bCOD, nbCOD, nbsCOD, nbsCOD_e: nbsCOD, nbpCOD: nbCOD - nbsCOD,
      VSS_COD_eq: a.VSS_COD_ratio * inp.VSS,
      iTSS: inp.TSS - inp.VSS, nbVSS: a.fd_step1 * inp.VSS, bCOD_out: bCOD,
    };
  }

  function step2(inp, s1, a) {
    const mu_max_T = thetaCorrect(a.mu_max_20, inp.T, a.theta_mu);
    const bH_T = thetaCorrect(a.bH_20, inp.T, a.theta_b);
    const denom = inp.SRT * (mu_max_T - bH_T) - 1;
    let S = denom <= 0 ? s1.bCOD : a.Ks * (1 + bH_T * inp.SRT) / denom;
    S = Math.max(0, Math.min(S, s1.bCOD));
    const bCOD_removed = s1.bCOD - S;
    const k = (1 + bH_T * inp.SRT) * 1000;
    const term1 = inp.Q * a.YH * bCOD_removed / k;
    const term2 = inp.Q * a.fd * bH_T * a.YH * bCOD_removed * inp.SRT / k;
    return {
      mu_max_T, bH_T, bCOD_removed, S, term1, term2,
      P_x_Bio: term1 + term2, P_x_active: term1, S_out: S,
    };
  }

  function step3(inp, s1, s2, a) {
    const P_x_nbVSS = inp.Q * s1.nbVSS / 1000;
    const P_x_iTSS = inp.Q * s1.iTSS / 1000;
    const P_x_VSS = s2.P_x_Bio + P_x_nbVSS;
    const P_x_TSS = P_x_VSS / a.VSS_TSS_ratio;
    return {
      P_x_nbVSS, P_x_iTSS, P_x_VSS, P_x_TSS,
      mass_MLVSS: P_x_VSS * inp.SRT, mass_MLSS: P_x_TSS * inp.SRT,
    };
  }

  function step4(inp, s1, s2, s3) {
    const V = s3.mass_MLSS / (inp.MLSS / 1000);
    const t_d = V / inp.Q;
    const MLVSS_conc = s3.mass_MLVSS * 1000 / V;
    return {
      MLVSS_conc, t_d, V, t_h: t_d * 24, fVSS: MLVSS_conc / inp.MLSS,
      FM: MLVSS_conc > 0 ? inp.Q * s1.bCOD / (V * MLVSS_conc) : 0,
      BOD_load: inp.Q * inp.BOD / (V * 1000),
    };
  }

  function step5(inp, s1, s2, s4, a) {
    const Ro = Math.max(0, inp.Q * s2.bCOD_removed / 1000 - 1.42 * s2.P_x_Bio);
    const C_sT = cSatStandard(inp.T);
    const C_s20 = cSatStandard(20);
    const C_inf = cSatField(inp.T, inp.P_b, a.de, a.beta);
    const temp_corr = Math.pow(1.024, inp.T - 20);
    let DO_deficit = C_inf - inp.DO;
    if (DO_deficit <= 0) DO_deficit = 0.01;
    const SOTR = Ro * C_s20 / (a.alpha * a.F * DO_deficit * temp_corr);
    const Q_air_d = SOTR / (a.E * 1.204 * 0.232);
    const W = Math.sqrt(s4.V / (a.LW * inp.depth));
    return {
      C_sT, C_s20, C_inf, temp_corr, DO_deficit, Ro, SOTR,
      Q_air_min: Q_air_d / 1440, Q_air_d,
      L: round2(a.LW * W), W: round2(W), depth: inp.depth, LW: a.LW,
    };
  }

  function run(inp, a1, a2, a3, a5) {
    const s1 = step1(inp, a1);
    const s2 = step2(inp, s1, a2);
    const s3 = step3(inp, s1, s2, a3);
    const s4 = step4(inp, s1, s2, s3);
    const s5 = step5(inp, s1, s2, s4, a5);
    return { s1, s2, s3, s4, s5 };
  }

  const api = { cSatStandard, cSatField, step1, step2, step3, step4, step5, run };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ASCalc = api;
})(typeof window !== "undefined" ? window : globalThis);

/* ERCOT Large Electronic Load Dashboard: data logic.
   Port of the pandas filtering and aggregation in the original Streamlit app
   (app_v2.py, CE-377K, Spring 2026). Pure functions so they can be tested. */
(function (root) {
  "use strict";

  function prepProjects(raw) {
    return raw.map(r => {
      const isd = parseInt(r.in_service_year, 10);
      return Object.assign({}, r, {
        requested_mw: Number(r.requested_mw),
        in_service_year: Number.isFinite(isd) ? isd : 2030,
        owner_tentative: String(r.owner_tentative).toLowerCase() === "true",
        latitude: Number(r.latitude), longitude: Number(r.longitude),
      });
    });
  }
  function prepQueue(raw) {
    return raw.map(r => Object.assign({}, r, { year: parseInt(r.year, 10), mw: Number(r.mw), project_count: Number(r.project_count) }));
  }

  function statusDisplay(p, yearVal) {
    if (p.status_simple === "operational") return "Operational";
    if (p.status_simple === "under review-advancing" && p.in_service_year <= yearVal) return "To Be Operational";
    if (p.status_simple === "under review-advancing") return "Under Review-Advancing";
    return "Unknown";
  }

  const sumBy = (rows, key) => {
    const m = new Map();
    for (const r of rows) m.set(r[key], (m.get(r[key]) || 0) + r.requested_mw);
    return m;
  };

  // state: { year, status:[], sector:[], owner:[], mwMin, mwMax }
  function compute(projects, state) {
    const keep = p =>
      (!state.status.length || state.status.includes(p.status_simple)) &&
      (!state.sector.length || state.sector.includes(p.sector)) &&
      (!state.owner.length || state.owner.includes(p.owner_display)) &&
      p.requested_mw >= state.mwMin && p.requested_mw <= state.mwMax;
    const tag = p => Object.assign({}, p, { status_display: statusDisplay(p, state.year) });

    const filtered = projects.filter(p => p.in_service_year <= state.year && keep(p)).map(tag);
    const mapData = projects.filter(keep).map(tag);

    const totalMw = filtered.reduce((s, p) => s + p.requested_mw, 0);
    const counts = {};
    filtered.forEach(p => { counts[p.status_display] = (counts[p.status_display] || 0) + 1; });

    const topOwners = [...sumBy(filtered, "owner_display")].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const sectorSum = [...sumBy(filtered, "sector")].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const allTagged = projects.map(tag);
    const statusSum = [...sumBy(allTagged, "status_display")].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const totalMwAll = projects.reduce((s, p) => s + p.requested_mw, 0);

    return {
      filtered, mapData, totalMw, nProjects: filtered.length,
      toBeOperational: counts["To Be Operational"] || 0,
      topOwners, sectorSum, statusSum, totalMwAll,
    };
  }

  // Marker size 10–50 from log10 of MW clipped to 25–10,000
  function markerSize(mw) {
    const lo = Math.log10(25), hi = Math.log10(10000);
    const v = Math.log10(Math.min(Math.max(mw, 25), 10000));
    return 10 + (v - lo) / (hi - lo) * 40;
  }

  const api = { prepProjects, prepQueue, statusDisplay, compute, markerSize };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LLLogic = api;
})(typeof window !== "undefined" ? window : globalThis);

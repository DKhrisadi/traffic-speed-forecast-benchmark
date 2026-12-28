# Limitations & Threats to Validity

1. **Geographic Separation:** Open 5-minute continuous historical benchmarks (`PEMS-BAY`, `METR-LA`) come from California highways, not Indonesia. They validate FlowCast's engineering and benchmarking fairness, **not** Indonesian road generalization.
2. **Jakarta Time-Series Accumulation:** Public Indonesian archives (`10.5281/zenodo.18650760` / `19211072`) are aggregated into 8 time-of-day periods rather than raw 5-minute sequences. Forecasting Jakarta roads continuously requires prospective collection via `TomTomFlowAdapter` or `HereTrafficFlowAdapter` using the user's free developer API key.
3. **Free-Tier Quota Ceiling:** TomTom's 2,500 req/day limit bounds continuous 5-minute polling to 8 simultaneous segments (`8 × 288 = 2,304 req/day`). Broader spatial coverage requires wider intervals (e.g., 15 minutes for 24 segments) or higher quota tiers.
4. **Probe-Speed Semantics:** Commercial APIs report estimated probe speed rather than inductive-loop vehicle counts (`traffic_flow` and `occupancy` remain `null`).
5. **Statistical Dependence:** Adjacent 5-minute forecast errors are autocorrelated; FlowCast uses moving-block bootstrap and Newey-West HAC Diebold-Mariano tests rather than naive i.i.d. tests.

# FlowCast Dataset Card

## 1. Jakarta Spatial Road Network & 8-Period Prior (`zenodo_id_traffic_2026`)
- **DOI:** `10.5281/zenodo.18650760` (v2 archive: `10.5281/zenodo.19211072`).
- **Citation:** Hadi, F., Wahyuddin, Y., Sabri, L. M., & Indrajit, A. (2026).
- **Coverage:** 14,549 Jakarta road segments (plus 3,069 Bandung, 1,076 Semarang), WGS84 `MULTILINESTRING` geometries, 8 time-of-day congestion periods (`night` through `late_night`).
- **Variables:** `jam_factor_mean`, `jam_factor_std`, `jam_factor_count`, `jam_factor_min`, `jam_factor_max`.
- **License:** CC-BY-4.0 / MIT.

## 2. Pipeline Validation 5-Minute Speed Benchmark (`pems_bay_zenodo_5146275`)
- **DOI:** `10.5281/zenodo.5146275` (CC-BY-4.0).
- **Geography:** San Francisco Bay Area highway loop detectors (USA) — **strictly pipeline validation & model benchmarking sanity check, NOT Indonesian local validation**.
- **Resolution:** Continuous 5-minute intervals (`2017-01-01 00:00:00` onward), 325 real sensors with exact WGS84 coordinates in `PEMS-BAY-META.csv`.
- **Unit conversion:** Raw speeds are in `mph`; FlowCast explicitly converts `speed_kmh = speed_mph * 1.60934` and preserves null/zero semantics cleanly.

## 3. Live Prospective Jakarta Stream (`tomtom_flow_v4` / `here_traffic_v7` + `open_meteo`)
- **Coverage:** 8 high-congestion Central/South Jakarta road segments anchored to real `zenodo_fid` coordinates in `configs/data/jakarta.yaml`.
- **Variables:** `speed_kmh`, `free_flow_speed_kmh`, `travel_time_seconds`, `normal_travel_time_seconds`, `incident_flag`, paired with Open-Meteo `rain_mm`, `precipitation_mm`, `temperature_2m_c`, `wind_speed_10m_kmh`.
- **Non-fabricated fields:** `traffic_flow` and `occupancy` stay `null` unless genuinely measured by the source.

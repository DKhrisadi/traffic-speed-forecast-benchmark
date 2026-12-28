"""Source client adapters."""

from flowcast.ingestion.clients.file_adapter import CsvParquetFileAdapter
from flowcast.ingestion.clients.here import HereTrafficFlowAdapter
from flowcast.ingestion.clients.open_meteo import OpenMeteoWeatherAdapter
from flowcast.ingestion.clients.pems_bay import (
    MPH_TO_KMH,
    PEMS_BAY_CSV_URL,
    PEMS_BAY_META_URL,
    ZenodoPemsBayAdapter,
    download_file_if_missing,
)
from flowcast.ingestion.clients.tomtom import TomTomFlowAdapter
from flowcast.ingestion.clients.zenodo_gpkg import (
    ORDERED_PERIODS,
    ZenodoJakartaGpkgAdapter,
    download_zenodo_archive,
)

__all__ = [
    "MPH_TO_KMH",
    "ORDERED_PERIODS",
    "PEMS_BAY_CSV_URL",
    "PEMS_BAY_META_URL",
    "CsvParquetFileAdapter",
    "HereTrafficFlowAdapter",
    "OpenMeteoWeatherAdapter",
    "TomTomFlowAdapter",
    "ZenodoJakartaGpkgAdapter",
    "ZenodoPemsBayAdapter",
    "download_file_if_missing",
    "download_zenodo_archive",
]

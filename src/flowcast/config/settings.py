"""Environment-backed runtime settings for FlowCast."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class FlowCastSettings(BaseSettings):
    """Runtime settings loaded from environment variables and optional .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: str = Field(default="development", alias="FLOWCAST_ENV")
    data_dir: Path = Field(default=Path("data"), alias="FLOWCAST_DATA_DIR")
    database_url: str = Field(
        default="sqlite:///./data/flowcast_local.db",
        alias="FLOWCAST_DATABASE_URL",
    )

    tomtom_api_key: SecretStr | None = Field(default=None, alias="TOMTOM_API_KEY")
    here_api_key: SecretStr | None = Field(default=None, alias="HERE_API_KEY")

    tomtom_daily_quota: int = Field(default=2400, ge=1, alias="FLOWCAST_TOMTOM_DAILY_QUOTA")
    here_daily_quota: int = Field(default=1000, ge=1, alias="FLOWCAST_HERE_DAILY_QUOTA")
    http_timeout_seconds: float = Field(
        default=10.0, gt=0.0, le=120.0, alias="FLOWCAST_HTTP_TIMEOUT_SECONDS"
    )
    mlflow_tracking_uri: str = Field(default="./mlruns", alias="MLFLOW_TRACKING_URI")

    @property
    def external_dir(self) -> Path:
        return self.data_dir / "external"

    @property
    def raw_dir(self) -> Path:
        return self.data_dir / "raw"

    @property
    def interim_dir(self) -> Path:
        return self.data_dir / "interim"

    @property
    def processed_dir(self) -> Path:
        return self.data_dir / "processed"


@lru_cache(maxsize=1)
def get_settings() -> FlowCastSettings:
    """Return cached FlowCast settings instance."""
    return FlowCastSettings()

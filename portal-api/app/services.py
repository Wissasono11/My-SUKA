import os
from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .config import Settings


@dataclass(frozen=True)
class Service:
    id: str
    name: str
    href: str
    widget: bool  # SISKA dikecualikan demi kerahasiaan penyintas (kontrak 4.1)
    origin_env: str
    enabled: bool = True


SERVICES: tuple[Service, ...] = (
    Service("siska", "SISKA", "/siska", False, "SISKA_ORIGIN"),
    Service("campusfix", "CampusFix", "/campusfix", True, "CAMPUSFIX_ORIGIN"),
    Service("sukaketemu", "SukaKetemu", "/sukaketemu", True, "SUKAKETEMU_ORIGIN"),
    Service("terassc", "TERAS-SC", "/terassc", False, "TERASSC_ORIGIN"),
    Service("archive", "Box Archive", "/archive", True, "ARCHIVE_ORIGIN"),
    Service("paas", "PaaS", "/paas", True, "PAAS_ORIGIN"),
)


def get_service(service_id: str) -> Service | None:
    return next((s for s in SERVICES if s.id == service_id), None)


def is_service_enabled(service_id: str) -> bool:
    sv = get_service(service_id)
    if not sv or not sv.enabled:
        return False
    return os.environ.get(f"SSO_SERVICE_ENABLED_{sv.id.upper()}", "1").strip() != "0"


def callback_url_for(service: Service, s: "Settings") -> str:
    from .config import public_origin

    base = public_origin(service.id) or s.base_url
    return f"{base}{service.href}/sso-callback"


def start_url_for(service: Service, s: "Settings") -> str:
    from .config import public_origin

    base = public_origin(service.id) or s.base_url
    return f"{base}{service.href}/sso-start"

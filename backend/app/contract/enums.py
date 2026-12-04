from enum import StrEnum


class Slot(StrEnum):
    """Canonical PC component slots in the SpecForge domain."""

    CASE = "case"
    MOTHERBOARD = "motherboard"
    CPU = "cpu"
    CPU_COOLER = "cpu_cooler"
    RAM = "ram"
    STORAGE = "storage"
    GPU = "gpu"
    PSU = "psu"


CANONICAL_ASSEMBLY_ORDER: tuple[Slot, ...] = (
    Slot.CASE,
    Slot.MOTHERBOARD,
    Slot.CPU,
    Slot.CPU_COOLER,
    Slot.RAM,
    Slot.STORAGE,
    Slot.GPU,
    Slot.PSU,
)

SLOT_VARIANTS: dict[Slot, frozenset[str]] = {
    Slot.CASE: frozenset({"mid_tower_glass", "compact_glass"}),
    Slot.MOTHERBOARD: frozenset({"atx", "matx", "itx"}),
    Slot.CPU: frozenset({"standard"}),
    Slot.CPU_COOLER: frozenset({"air_tower", "air_low_profile", "water_240", "water_360"}),
    Slot.RAM: frozenset({"standard", "heatspreader", "rgb"}),
    Slot.STORAGE: frozenset({"m2", "sata_2_5"}),
    Slot.GPU: frozenset({"single_fan", "dual_fan", "triple_fan"}),
    Slot.PSU: frozenset({"standard", "modular"}),
}


class RiskTier(StrEnum):
    """User risk tolerance profile governing brands, stores, and warranty."""

    MAX_PERFORMANCE = "max_performance"
    BALANCED = "balanced"
    ZERO_HEADACHE = "zero_headache"


class PriceBand(StrEnum):
    """Relative budget tier (replaces volatile real-time prices)."""

    ENTRY = "entry"
    MAINSTREAM = "mainstream"
    ADVANCED = "advanced"
    ENTHUSIAST = "enthusiast"


class UseCase(StrEnum):
    """Primary workload categories for PC recommendations."""

    GAMING = "gaming"
    PRODUCTIVITY = "productivity"
    CONTENT_CREATION = "content_creation"
    DEVELOPMENT = "development"
    GENERAL = "general"


class Resolution(StrEnum):
    """Target gaming/display resolution."""

    P1080 = "1080p"
    P1440 = "1440p"
    K4 = "4k"


class MascotState(StrEnum):
    """Canonical states of the Spark mascot."""

    IDLE = "idle"
    THINKING = "thinking"
    PRESENTING_PART = "presenting_part"
    WARNING_RISK = "warning_risk"
    COMPLETED = "completed"


class AlertKind(StrEnum):
    """Category of diagnostic alert emitted by the deterministic engine."""

    COMPATIBILITY = "compatibility"
    BOTTLENECK = "bottleneck"
    REQUIREMENT = "requirement"
    RISK = "risk"
    POWER = "power"
    CLEARANCE = "clearance"


class AlertSeverity(StrEnum):
    """Diagnostic alert severity level."""

    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class Store(StrEnum):
    """Supported online retailers for search link generation."""

    KABUM = "kabum"
    PICHAU = "pichau"
    TERABYTE = "terabyte"
    ALIEXPRESS = "aliexpress"
    AMAZON = "amazon"


class RgbMode(StrEnum):
    """Lighting animation mode for 3D emissive accents."""

    OFF = "off"
    STATIC = "static"
    BREATHING = "breathing"
    WAVE = "wave"


class RequirementFitStatus(StrEnum):
    """Estimated capability level against a game or software requirement."""

    EXCEEDS = "exceeds"
    MEETS_RECOMMENDED = "meets_recommended"
    MEETS_MINIMUM = "meets_minimum"
    BELOW_MINIMUM = "below_minimum"


class BrandTier(StrEnum):
    """Curated reliability and support classification for hardware brands."""

    PREMIUM = "premium"
    ESTABLISHED = "established"
    VALUE = "value"
    WHITE_LABEL = "white_label"

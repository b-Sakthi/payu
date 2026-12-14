from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from dateutil.relativedelta import relativedelta

TWO_PLACES = Decimal("0.01")

MONTHLY_DIVISORS: dict[str, Decimal] = {
    "Monthly": Decimal("1"),
    "Quarterly": Decimal("3"),
    "Half-Yearly": Decimal("6"),
    "Yearly": Decimal("12"),
}

ANNUAL_MULTIPLIERS: dict[str, Decimal] = {
    "Monthly": Decimal("12"),
    "Quarterly": Decimal("4"),
    "Half-Yearly": Decimal("2"),
    "Yearly": Decimal("1"),
}

BILLING_CYCLE_MONTHS: dict[str, int] = {
    "Monthly": 1,
    "Quarterly": 3,
    "Half-Yearly": 6,
    "Yearly": 12,
}


def round_currency(value: Decimal) -> Decimal:
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_monthly_equivalent(cost: Decimal, billing_cycle: str) -> Decimal:
    divisor = MONTHLY_DIVISORS.get(billing_cycle)
    if divisor is None:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return round_currency(Decimal(cost) / divisor)


def calculate_annual_equivalent(cost: Decimal, billing_cycle: str) -> Decimal:
    multiplier = ANNUAL_MULTIPLIERS.get(billing_cycle)
    if multiplier is None:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return round_currency(Decimal(cost) * multiplier)


def calculate_license_utilization(used_licenses: int, total_licenses: int) -> Decimal:
    if total_licenses <= 0:
        raise ValueError("total_licenses must be greater than zero")
    pct = (Decimal(used_licenses) / Decimal(total_licenses)) * Decimal("100")
    return round_currency(pct)


def calculate_unused_licenses(used_licenses: int, total_licenses: int) -> int:
    return max(0, total_licenses - used_licenses)


def calculate_monthly_unused_license_cost(
    cost: Decimal,
    billing_cycle: str,
    used_licenses: int,
    total_licenses: int,
) -> Decimal:
    if total_licenses <= 0:
        raise ValueError("total_licenses must be greater than zero")
    monthly_eq = Decimal(cost) / MONTHLY_DIVISORS[billing_cycle]
    unused = calculate_unused_licenses(used_licenses, total_licenses)
    unused_cost = monthly_eq * (Decimal(unused) / Decimal(total_licenses))
    return round_currency(unused_cost)


def calculate_next_renewal_date(current_renewal_date: date, billing_cycle: str) -> date:
    months = BILLING_CYCLE_MONTHS.get(billing_cycle)
    if months is None:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return current_renewal_date + relativedelta(months=months)


def calculate_days_remaining(target_date: date, reference_date: date | None = None) -> int:
    ref = reference_date or date.today()
    return (target_date - ref).days


def get_renewal_alert_level(status: str, days_remaining: int) -> str:
    if status == "Cancelled":
        return "cancelled"
    if status == "Expired" or days_remaining < 0:
        return "expired"
    if days_remaining <= 7:
        return "expiring_7"
    if days_remaining <= 15:
        return "expiring_15"
    if days_remaining <= 30:
        return "expiring_30"
    return "ok"

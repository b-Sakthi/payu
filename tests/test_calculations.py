from datetime import date
from decimal import Decimal

from app.services.calculations import (
    calculate_annual_equivalent,
    calculate_license_utilization,
    calculate_monthly_equivalent,
    calculate_monthly_unused_license_cost,
    calculate_next_renewal_date,
    calculate_unused_licenses,
)


def test_monthly_and_annual_equivalents():
    # Monthly
    assert calculate_monthly_equivalent(Decimal("12000.00"), "Monthly") == Decimal("12000.00")
    assert calculate_annual_equivalent(Decimal("12000.00"), "Monthly") == Decimal("144000.00")

    # Quarterly
    assert calculate_monthly_equivalent(Decimal("30000.00"), "Quarterly") == Decimal("10000.00")
    assert calculate_annual_equivalent(Decimal("30000.00"), "Quarterly") == Decimal("120000.00")

    # Half-Yearly
    assert calculate_monthly_equivalent(Decimal("60000.00"), "Half-Yearly") == Decimal("10000.00")
    assert calculate_annual_equivalent(Decimal("60000.00"), "Half-Yearly") == Decimal("120000.00")

    # Yearly
    assert calculate_monthly_equivalent(Decimal("120000.00"), "Yearly") == Decimal("10000.00")
    assert calculate_annual_equivalent(Decimal("120000.00"), "Yearly") == Decimal("120000.00")


def test_license_utilization_and_unused_cost():
    assert calculate_unused_licenses(8, 20) == 12
    assert calculate_license_utilization(8, 20) == Decimal("40.00")
    # Monthly cost 64000, 12/20 unused => 38400.00
    assert calculate_monthly_unused_license_cost(
        Decimal("64000.00"), "Monthly", 8, 20
    ) == Decimal("38400.00")

    # Yearly 120000 => 10000/mo, 10/20 unused => 5000.00
    assert calculate_monthly_unused_license_cost(
        Decimal("120000.00"), "Yearly", 10, 20
    ) == Decimal("5000.00")


def test_calendar_based_renewal_dates():
    # Standard month addition
    assert calculate_next_renewal_date(date(2026, 3, 15), "Monthly") == date(2026, 4, 15)
    assert calculate_next_renewal_date(date(2026, 3, 15), "Quarterly") == date(2026, 6, 15)
    assert calculate_next_renewal_date(date(2026, 3, 15), "Half-Yearly") == date(2026, 9, 15)
    assert calculate_next_renewal_date(date(2026, 3, 15), "Yearly") == date(2027, 3, 15)

    # Month-end clamping (Jan 31 + 1 month -> Feb 28 in non-leap year, Feb 29 in leap year)
    assert calculate_next_renewal_date(date(2026, 1, 31), "Monthly") == date(2026, 2, 28)
    assert calculate_next_renewal_date(date(2024, 1, 31), "Monthly") == date(2024, 2, 29)

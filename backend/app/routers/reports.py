from collections import defaultdict
import csv
from datetime import date
from decimal import Decimal
import io
from typing import Literal, Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from fpdf import FPDF
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Asset, Subscription
from app.services.calculations import (
    calculate_annual_equivalent,
    calculate_license_utilization,
    calculate_monthly_equivalent,
    calculate_monthly_unused_license_cost,
    calculate_unused_licenses,
    round_currency,
)

router = APIRouter(prefix="/reports", tags=["Reports & Exports"])


def _csv_response(rows: list[list[object]], filename: str) -> StreamingResponse:
    buf = io.StringIO()
    writer = csv.writer(buf)
    for row in rows:
        writer.writerow(row)
    content = buf.getvalue().encode("utf-8-sig")
    return StreamingResponse(
        io.BytesIO(content),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _pdf_response(
    title: str,
    subtitle: str,
    headers: list[str],
    col_widths: list[int],
    rows: list[list[str]],
    summary_lines: list[str],
    filename: str,
) -> StreamingResponse:
    pdf = FPDF(orientation="L", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=12)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 8, title, ln=True)
    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(90, 85, 80)
    pdf.cell(0, 6, subtitle, ln=True)
    pdf.ln(3)

    # Table Header
    pdf.set_fill_color(28, 25, 23)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 8)
    for h, w in zip(headers, col_widths):
        pdf.cell(w, 7, h, border=1, fill=True)
    pdf.ln()

    # Table Rows
    pdf.set_text_color(28, 25, 23)
    pdf.set_font("Helvetica", "", 8)
    for idx, row in enumerate(rows):
        if idx % 2 == 1:
            pdf.set_fill_color(250, 249, 246)
            fill = True
        else:
            fill = False
        for val, w in zip(row, col_widths):
            text = str(val)[:32]
            pdf.cell(w, 6, text, border=1, fill=fill)
        pdf.ln()

    if summary_lines:
        pdf.ln(4)
        pdf.set_font("Helvetica", "B", 9)
        for line in summary_lines:
            pdf.cell(0, 6, line, ln=True)

    pdf_bytes = bytes(pdf.output())
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _filter_assets(
    db: Session,
    start_date: Optional[date],
    end_date: Optional[date],
    status: Optional[str],
    category: Optional[str],
) -> list[Asset]:
    query = db.query(Asset).options(joinedload(Asset.assigned_employee))
    if start_date:
        query = query.filter(Asset.purchase_date >= start_date)
    if end_date:
        query = query.filter(Asset.purchase_date <= end_date)
    if status:
        query = query.filter(Asset.status == status)
    if category:
        query = query.filter(Asset.category == category)
    return query.order_by(Asset.purchase_date.desc(), Asset.id.asc()).all()


def _filter_subscriptions(
    db: Session,
    start_date: Optional[date],
    end_date: Optional[date],
    status: Optional[str],
    category: Optional[str],
) -> list[Subscription]:
    query = db.query(Subscription)
    if start_date:
        query = query.filter(Subscription.start_date >= start_date)
    if end_date:
        query = query.filter(Subscription.start_date <= end_date)
    if status:
        query = query.filter(Subscription.status == status)
    if category:
        query = query.filter(Subscription.category == category)
    return query.order_by(Subscription.next_renewal_date.asc(), Subscription.id.asc()).all()


@router.get("/summary")
def get_reports_summary(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
):
    assets = _filter_assets(db, start_date, end_date, None, None)
    subs = _filter_subscriptions(db, start_date, end_date, None, None)
    active_subs = [s for s in subs if s.status == "Active"]

    total_asset_value = round_currency(
        sum((Decimal(a.purchase_price) for a in assets), Decimal("0.00"))
    )
    monthly_spend = round_currency(
        sum(
            (calculate_monthly_equivalent(s.subscription_cost, s.billing_cycle) for s in active_subs),
            Decimal("0.00"),
        )
    )
    annual_spend = round_currency(
        sum(
            (calculate_annual_equivalent(s.subscription_cost, s.billing_cycle) for s in active_subs),
            Decimal("0.00"),
        )
    )
    unused_licenses = sum(
        calculate_unused_licenses(s.used_licenses, s.total_licenses) for s in active_subs
    )
    unused_cost = round_currency(
        sum(
            (
                calculate_monthly_unused_license_cost(
                    s.subscription_cost, s.billing_cycle, s.used_licenses, s.total_licenses
                )
                for s in active_subs
            ),
            Decimal("0.00"),
        )
    )

    return {
        "total_assets": len(assets),
        "total_asset_value": str(total_asset_value),
        "total_subscriptions": len(subs),
        "active_subscriptions": len(active_subs),
        "monthly_subscription_spend": str(monthly_spend),
        "annual_subscription_spend": str(annual_spend),
        "unused_licenses": unused_licenses,
        "monthly_unused_license_cost": str(unused_cost),
    }


@router.get("/assets/export")
def export_assets_report(
    format: Literal["csv", "pdf"] = Query("csv"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    assets = _filter_assets(db, start_date, end_date, status, category)
    total_value = round_currency(
        sum((Decimal(a.purchase_price) for a in assets), Decimal("0.00"))
    )

    if format == "pdf":
        headers = ["Asset ID", "Name", "Category", "Brand", "Purchase Date", "Price (INR)", "Warranty", "Status", "Assigned To"]
        widths = [22, 46, 30, 24, 26, 28, 26, 28, 42]
        pdf_rows = [
            [
                a.asset_id,
                a.asset_name,
                a.category,
                a.brand,
                str(a.purchase_date),
                f"{Decimal(a.purchase_price):,.2f}",
                str(a.warranty_expiry_date),
                a.status,
                a.assigned_employee.employee_name if a.assigned_employee else "Unassigned",
            ]
            for a in assets
        ]
        date_label = f"Date Range: {start_date or 'All'} to {end_date or 'All'}"
        return _pdf_response(
            title="PayAssured - IT Asset Inventory Report",
            subtitle=f"{date_label} | Generated: {date.today()}",
            headers=headers,
            col_widths=widths,
            rows=pdf_rows,
            summary_lines=[
                f"Total Assets: {len(assets)} | Total Purchase Value: INR {total_value:,.2f}"
            ],
            filename="it-assets-report.pdf",
        )

    csv_rows: list[list[object]] = [
        [
            "Asset ID",
            "Asset Name",
            "Category",
            "Brand",
            "Model",
            "Serial Number",
            "Purchase Date",
            "Purchase Price (INR)",
            "Warranty Expiry Date",
            "Status",
            "Assigned Employee",
        ]
    ]
    for a in assets:
        csv_rows.append(
            [
                a.asset_id,
                a.asset_name,
                a.category,
                a.brand,
                a.model,
                a.serial_number,
                str(a.purchase_date),
                str(a.purchase_price),
                str(a.warranty_expiry_date),
                a.status,
                a.assigned_employee.employee_name if a.assigned_employee else "Unassigned",
            ]
        )
    csv_rows.append([])
    csv_rows.append(["SUMMARY", f"Total Assets: {len(assets)}", "", "", "", "", "", str(total_value)])
    return _csv_response(csv_rows, "it-assets-report.csv")


@router.get("/subscriptions/export")
def export_subscriptions_report(
    format: Literal["csv", "pdf"] = Query("csv"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    subs = _filter_subscriptions(db, start_date, end_date, status, category)
    active_subs = [s for s in subs if s.status == "Active"]
    total_monthly = round_currency(
        sum((calculate_monthly_equivalent(s.subscription_cost, s.billing_cycle) for s in active_subs), Decimal("0.00"))
    )
    total_annual = round_currency(
        sum((calculate_annual_equivalent(s.subscription_cost, s.billing_cycle) for s in active_subs), Decimal("0.00"))
    )
    total_unused = sum(calculate_unused_licenses(s.used_licenses, s.total_licenses) for s in active_subs)

    if format == "pdf":
        headers = ["Subscription", "Provider", "Category", "Cycle", "Cost (INR)", "Monthly (INR)", "Renewal", "Licenses", "Status"]
        widths = [48, 34, 34, 22, 26, 26, 25, 25, 22]
        pdf_rows = [
            [
                s.subscription_name,
                s.service_provider,
                s.category,
                s.billing_cycle,
                f"{Decimal(s.subscription_cost):,.2f}",
                f"{calculate_monthly_equivalent(s.subscription_cost, s.billing_cycle):,.2f}",
                str(s.next_renewal_date),
                f"{s.used_licenses}/{s.total_licenses}",
                s.status,
            ]
            for s in subs
        ]
        return _pdf_response(
            title="PayAssured - Software & Cloud Subscriptions Report",
            subtitle=f"Date Range: {start_date or 'All'} to {end_date or 'All'} | Generated: {date.today()}",
            headers=headers,
            col_widths=widths,
            rows=pdf_rows,
            summary_lines=[
                f"Subscriptions: {len(subs)} (Active: {len(active_subs)}) | Active Monthly Spend: INR {total_monthly:,.2f} | Active Annual Spend: INR {total_annual:,.2f} | Unused Licenses: {total_unused}"
            ],
            filename="subscriptions-report.pdf",
        )

    csv_rows: list[list[object]] = [
        [
            "Subscription Name",
            "Service Provider",
            "Category",
            "Billing Cycle",
            "Cost (INR)",
            "Monthly Equivalent (INR)",
            "Annual Equivalent (INR)",
            "Start Date",
            "Next Renewal Date",
            "Total Licenses",
            "Used Licenses",
            "Unused Licenses",
            "Utilization (%)",
            "Status",
            "Auto-Renewal",
        ]
    ]
    for s in subs:
        monthly_eq = calculate_monthly_equivalent(s.subscription_cost, s.billing_cycle)
        annual_eq = calculate_annual_equivalent(s.subscription_cost, s.billing_cycle)
        unused = calculate_unused_licenses(s.used_licenses, s.total_licenses)
        util = calculate_license_utilization(s.used_licenses, s.total_licenses)
        csv_rows.append(
            [
                s.subscription_name,
                s.service_provider,
                s.category,
                s.billing_cycle,
                str(s.subscription_cost),
                str(monthly_eq),
                str(annual_eq),
                str(s.start_date),
                str(s.next_renewal_date),
                s.total_licenses,
                s.used_licenses,
                unused,
                str(util),
                s.status,
                "Yes" if s.auto_renewal else "No",
            ]
        )
    csv_rows.append([])
    csv_rows.append(
        [
            "TOTALS (Active Only)",
            f"Active: {len(active_subs)}",
            "",
            "",
            "",
            str(total_monthly),
            str(total_annual),
            "",
            "",
            "",
            "",
            total_unused,
        ]
    )
    return _csv_response(csv_rows, "subscriptions-report.csv")


@router.get("/expenses/export")
def export_expenses_report(
    format: Literal["csv", "pdf"] = Query("csv"),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
):
    subs = _filter_subscriptions(db, start_date, end_date, "Active", None)

    cat_map: dict[str, dict] = defaultdict(
        lambda: {
            "count": 0,
            "monthly": Decimal("0.00"),
            "annual": Decimal("0.00"),
            "unused": 0,
            "unused_cost": Decimal("0.00"),
        }
    )

    total_monthly = Decimal("0.00")
    total_annual = Decimal("0.00")
    total_unused = 0
    total_unused_cost = Decimal("0.00")

    for s in subs:
        m = calculate_monthly_equivalent(s.subscription_cost, s.billing_cycle)
        a = calculate_annual_equivalent(s.subscription_cost, s.billing_cycle)
        u = calculate_unused_licenses(s.used_licenses, s.total_licenses)
        uc = calculate_monthly_unused_license_cost(
            s.subscription_cost, s.billing_cycle, s.used_licenses, s.total_licenses
        )
        cat_map[s.category]["count"] += 1
        cat_map[s.category]["monthly"] += m
        cat_map[s.category]["annual"] += a
        cat_map[s.category]["unused"] += u
        cat_map[s.category]["unused_cost"] += uc

        total_monthly += m
        total_annual += a
        total_unused += u
        total_unused_cost += uc

    sorted_cats = sorted(cat_map.items(), key=lambda x: x[1]["monthly"], reverse=True)

    if format == "pdf":
        headers = ["Category", "Active Subs", "Monthly Spend (INR)", "Annual Spend (INR)", "Unused Licenses", "Unused Cost/Mo (INR)"]
        widths = [65, 30, 42, 42, 35, 48]
        pdf_rows = [
            [
                cat,
                str(vals["count"]),
                f"{round_currency(vals['monthly']):,.2f}",
                f"{round_currency(vals['annual']):,.2f}",
                str(vals["unused"]),
                f"{round_currency(vals['unused_cost']):,.2f}",
            ]
            for cat, vals in sorted_cats
        ]
        return _pdf_response(
            title="PayAssured - Monthly & Annual Technology Expense Report",
            subtitle=f"Date Range: {start_date or 'All'} to {end_date or 'All'} | Active Subscriptions Only | Generated: {date.today()}",
            headers=headers,
            col_widths=widths,
            rows=pdf_rows,
            summary_lines=[
                f"Total Monthly Spend: INR {round_currency(total_monthly):,.2f} | Total Annual Spend: INR {round_currency(total_annual):,.2f} | Total Unused Cost/Mo: INR {round_currency(total_unused_cost):,.2f}"
            ],
            filename="expense-analytics-report.pdf",
        )

    csv_rows: list[list[object]] = [
        [
            "Category",
            "Active Subscriptions",
            "Monthly Spend (INR)",
            "Annual Spend (INR)",
            "Unused Licenses",
            "Est. Monthly Unused Cost (INR)",
        ]
    ]
    for cat, vals in sorted_cats:
        csv_rows.append(
            [
                cat,
                vals["count"],
                str(round_currency(vals["monthly"])),
                str(round_currency(vals["annual"])),
                vals["unused"],
                str(round_currency(vals["unused_cost"])),
            ]
        )
    csv_rows.append([])
    csv_rows.append(
        [
            "TOTAL",
            len(subs),
            str(round_currency(total_monthly)),
            str(round_currency(total_annual)),
            total_unused,
            str(round_currency(total_unused_cost)),
        ]
    )
    return _csv_response(csv_rows, "expense-analytics-report.csv")

"""Tax Computation: Old vs New regime (FY 2024-25 simplified)."""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from _util import read_payload, emit, out_path


def old_regime_tax(income, deductions, investments):
    taxable = max(0, income - deductions - min(investments, 150000) - 50000)  # 80C cap + std deduction
    slabs = [(250000, 0.0), (500000, 0.05), (1000000, 0.20), (float("inf"), 0.30)]
    return _slab_tax(taxable, slabs), taxable


def new_regime_tax(income):
    taxable = max(0, income - 75000)  # std deduction (new regime FY24-25)
    slabs = [
        (300000, 0.0),
        (700000, 0.05),
        (1000000, 0.10),
        (1200000, 0.15),
        (1500000, 0.20),
        (float("inf"), 0.30),
    ]
    return _slab_tax(taxable, slabs), taxable


def _slab_tax(taxable, slabs):
    tax = 0.0
    prev = 0
    for cap, rate in slabs:
        if taxable > prev:
            tax += (min(taxable, cap) - prev) * rate
            prev = cap
        else:
            break
    return round(tax * 1.04, 2)  # +4% cess


def main():
    p = read_payload()
    income, deductions, investments = 1500000, 50000, 150000

    old_tax, old_tax_base = old_regime_tax(income, deductions, investments)
    new_tax, new_tax_base = new_regime_tax(income)
    recommendation = "New Regime" if new_tax < old_tax else "Old Regime"

    file_path = out_path(p["output_dir"], "tax_comparison.pdf")
    doc = SimpleDocTemplate(file_path, pagesize=A4)
    styles = getSampleStyleSheet()
    flow = [
        Paragraph("Tax Computation - New vs Old Regime", styles["Title"]),
        Spacer(1, 12),
        Paragraph("<b>Income Summary</b>", styles["Heading2"]),
        Table([
            ["Gross Income", f"Rs. {income:,.0f}"],
            ["Deductions", f"Rs. {deductions:,.0f}"],
            ["80C Investments", f"Rs. {investments:,.0f}"],
        ]),
        Spacer(1, 12),
        Paragraph("<b>Tax Comparison</b>", styles["Heading2"]),
        Table(
            [
                ["Regime", "Taxable Income", "Tax Payable (incl. cess)"],
                ["Old", f"Rs. {old_tax_base:,.0f}", f"Rs. {old_tax:,.2f}"],
                ["New", f"Rs. {new_tax_base:,.0f}", f"Rs. {new_tax:,.2f}"],
            ],
            style=TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ]),
        ),
        Spacer(1, 12),
        Paragraph(f"<b>Recommendation:</b> Opt for the <font color='green'>{recommendation}</font>.", styles["Normal"]),
    ]
    doc.build(flow)

    emit({
        "file": os.path.basename(file_path),
        "old_tax": old_tax,
        "new_tax": new_tax,
        "recommendation": recommendation,
    })


if __name__ == "__main__":
    main()

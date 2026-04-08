"""Year-End Tax Computation - generates a sample financial dataset and PDF report."""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from _util import read_payload, emit, out_path
from tax_compare import old_regime_tax, new_regime_tax


def main():
    p = read_payload()
    income_items = {
        "Salary": 1200000,
        "House Property": 180000,
        "Capital Gains": 75000,
        "Other Sources": 45000,
    }
    deduction_items = {
        "80C - LIC/PPF/ELSS": 150000,
        "80D - Mediclaim": 25000,
        "80TTA - Savings Interest": 10000,
    }

    gross_income = sum(income_items.values())
    total_deductions = sum(deduction_items.values())
    investments = deduction_items["80C - LIC/PPF/ELSS"]

    old_tax, _ = old_regime_tax(gross_income, total_deductions - investments, investments)
    new_tax, _ = new_regime_tax(gross_income)
    final_tax = min(old_tax, new_tax)
    regime = "New" if new_tax <= old_tax else "Old"

    file_path = out_path(p["output_dir"], "year_end_report.pdf")
    doc = SimpleDocTemplate(file_path, pagesize=A4)
    styles = getSampleStyleSheet()

    income_table = [["Source", "Amount (Rs.)"]] + [[k, f"{v:,.0f}"] for k, v in income_items.items()]
    income_table.append(["Gross Total Income", f"{gross_income:,.0f}"])

    ded_table = [["Section", "Amount (Rs.)"]] + [[k, f"{v:,.0f}"] for k, v in deduction_items.items()]
    ded_table.append(["Total Deductions", f"{total_deductions:,.0f}"])

    style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
    ])

    doc.build([
        Paragraph("Year-End Tax Computation Report", styles["Title"]),
        Spacer(1, 12),
        Paragraph("<b>Income</b>", styles["Heading2"]),
        Table(income_table, style=style),
        Spacer(1, 12),
        Paragraph("<b>Deductions</b>", styles["Heading2"]),
        Table(ded_table, style=style),
        Spacer(1, 12),
        Paragraph("<b>Tax Payable</b>", styles["Heading2"]),
        Table(
            [
                ["Regime", "Tax (incl. cess)"],
                ["Old", f"Rs. {old_tax:,.2f}"],
                ["New", f"Rs. {new_tax:,.2f}"],
                ["Final (Recommended)", f"Rs. {final_tax:,.2f} ({regime})"],
            ],
            style=style,
        ),
    ])

    emit({"file": os.path.basename(file_path), "final_tax": final_tax, "regime": regime})


if __name__ == "__main__":
    main()

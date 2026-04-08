"""Generate GST reminder PDFs for a sample client list."""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from _util import read_payload, emit, out_path

CLIENTS = [
    {"name": "Acme Traders", "email": "acme@example.com", "month": "March 2026"},
    {"name": "Bharat Electronics", "email": "bharat@example.com", "month": "March 2026"},
    {"name": "Coastal Foods", "email": "coastal@example.com", "month": "February 2026"},
]


def make_pdf(client, output_dir):
    file_path = out_path(output_dir, f"reminder_{client['name'].replace(' ', '_')}.pdf")
    doc = SimpleDocTemplate(file_path, pagesize=A4)
    styles = getSampleStyleSheet()
    doc.build([
        Paragraph("GST Filing Reminder", styles["Title"]),
        Spacer(1, 18),
        Paragraph(f"Dear {client['name']},", styles["Normal"]),
        Spacer(1, 8),
        Paragraph(
            f"This is a friendly reminder that your GST return for <b>{client['month']}</b> is pending. "
            "Kindly share the required documents at the earliest to avoid any late fees or penalties.",
            styles["Normal"],
        ),
        Spacer(1, 18),
        Paragraph("Regards,<br/>CA Office", styles["Normal"]),
    ])
    return os.path.basename(file_path)


def main():
    p = read_payload()
    files = []
    enriched = []
    for c in CLIENTS:
        f = make_pdf(c, p["output_dir"])
        files.append(f)
        enriched.append({**c, "file": f})
    emit({"files": files, "clients": enriched})


if __name__ == "__main__":
    main()

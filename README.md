# CA Automation Suite

A minimal full-stack web app that automates routine Chartered Accountant workflows.

## Tech Stack
- **Frontend:** Next.js 14 + Tailwind CSS
- **Backend:** Node.js + Express
- **Processing:** Python (pandas, openpyxl, reportlab)
- **Email:** SMTP via Nodemailer (works with Gmail App Passwords)

## Modules
1. **GST Compliance** — Match Sales Register vs GSTR-2A → Excel report
2. **GST Reconciliation** — Compare liability (GSTR-2B) vs payments → Excel
3. **Bank Reconciliation** — Match bank statement vs ledger → Excel
4. **Tax Computation** — Old vs New regime comparison → PDF
5. **GST Reminders** — Per-client PDF reminders + email send
6. **Year-End Tax** — Final tax liability report → PDF

## Folder Structure
```
ca-automation/
├── backend/
│   ├── server.js
│   ├── routes/
│   │   ├── upload.js
│   │   └── process.js
│   ├── python/            # processing scripts
│   │   ├── _util.py
│   │   ├── gst_match.py
│   │   ├── gst_recon.py
│   │   ├── bank_recon.py
│   │   ├── tax_compare.py
│   │   ├── reminders.py
│   │   ├── year_end.py
│   │   └── requirements.txt
│   ├── uploads/           # incoming files
│   └── outputs/           # generated Excel/PDF
├── frontend/
│   ├── pages/
│   │   ├── index.js              # dashboard
│   │   ├── _app.js
│   │   └── modules/[id].js       # generic module page
│   ├── components/
│   │   ├── ModuleCard.js
│   │   └── ModuleRunner.js
│   └── styles/globals.css
├── sample_data/
│   └── generate_samples.py
├── .env.example
└── README.md
```

## Setup

### 1. Backend
```bash
cd backend
npm install
pip install -r python/requirements.txt
cp ../.env.example .env       # then edit
npm start                     # runs on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev                   # runs on http://localhost:3000
```

### 3. Generate sample data (optional)
```bash
cd sample_data
pip install pandas openpyxl
python generate_samples.py
```
This creates `sales_register.xlsx`, `gstr_2a.xlsx`, `payment_register.xlsx`, `gstr_2b.xlsx`, `bank_statement.xlsx`, `ledger.xlsx`.

## API Endpoints
| Method | Path                       | Body                                 |
|--------|----------------------------|--------------------------------------|
| POST   | `/upload`                  | multipart files (any field names)    |
| POST   | `/process/gst-match`       | `{ sales, gstr2a }` (filenames)      |
| POST   | `/process/gst-recon`       | `{ payments, gstr2b }`               |
| POST   | `/process/bank-recon`      | `{ bank, ledger }`                   |
| POST   | `/process/tax-compare`     | `{}`                                 |
| POST   | `/process/send-reminders`  | `{ send: true \| false }`            |
| POST   | `/process/year-end`        | `{}`                                 |

All processing endpoints respond with `{ ok, file, download }` (or `downloads[]`).
Generated files are served from `/outputs/<file>`.

## Email Configuration
Set the SMTP variables in `backend/.env`. For Gmail, create an App Password (https://myaccount.google.com/apppasswords) and use it as `SMTP_PASS`. The `/process/send-reminders` endpoint accepts `{ "send": true }` to actually send mail (otherwise it only generates PDFs).

## Notes
- Python is invoked per-request via `child_process.spawn`. Override the binary with `PYTHON_BIN` in `.env`.
- Tax slabs use simplified FY 2024-25 rules (4% cess applied).
- Modules 4, 5 and 6 auto-generate sample datasets — no upload needed.

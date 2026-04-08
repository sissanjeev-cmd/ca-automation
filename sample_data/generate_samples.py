"""Generate sample Excel files for testing the CA Automation modules.

Creates files with 3000+ records each and intentional mismatches so that
the matching/recon scripts produce meaningful results.

Usage: python generate_samples.py
"""
import random
from datetime import datetime, timedelta
import pandas as pd

random.seed(42)

N = 3200  # records per file
SUPPLIERS = ["Acme", "Beta", "Cee", "Delta", "Echo", "Foxtrot", "Gamma", "Helix", "Iris", "Juno"]

# ---------- 1. GST Compliance ----------
sales_rows = []
for i in range(1, N + 1):
    sales_rows.append({
        "Invoice No": f"INV{i:05d}",
        "Amount": round(random.uniform(1000, 100000), 2),
        "Supplier": random.choice(SUPPLIERS),
    })
sales = pd.DataFrame(sales_rows)
sales.to_excel("sales_register.xlsx", index=False)

# GSTR-2A: 90% of sales appear, 5% with wrong amount, plus 200 extra invoices
gstr2a_rows = []
for r in sales_rows:
    roll = random.random()
    if roll < 0.90:
        gstr2a_rows.append(dict(r))                                      # exact match
    elif roll < 0.95:
        gstr2a_rows.append({**r, "Amount": round(r["Amount"] + 100, 2)})  # amount mismatch
    # else: missing in 2A
for i in range(1, 201):
    gstr2a_rows.append({
        "Invoice No": f"EXT{i:05d}",
        "Amount": round(random.uniform(1000, 100000), 2),
        "Supplier": random.choice(SUPPLIERS),
    })
random.shuffle(gstr2a_rows)
pd.DataFrame(gstr2a_rows).to_excel("gstr_2a.xlsx", index=False)

# ---------- 2. GST Reconciliation ----------
months = pd.date_range("2023-01-01", periods=N, freq="H").strftime("%Y-%m-%d %H:%M").tolist()
# Use unique month-period labels (M1..MN) to keep 3000+ rows
gstr2b_rows = []
payment_rows = []
for i in range(1, N + 1):
    liability = round(random.uniform(10000, 200000), 2)
    delta = random.choice([0, 0, 0, round(random.uniform(-5000, 5000), 2)])
    gstr2b_rows.append({"Month": f"P{i:05d}", "Liability": liability})
    payment_rows.append({"Month": f"P{i:05d}", "Paid": round(liability + delta, 2)})
pd.DataFrame(payment_rows).to_excel("payment_register.xlsx", index=False)
pd.DataFrame(gstr2b_rows).to_excel("gstr_2b.xlsx", index=False)

# ---------- 3. Bank Reconciliation ----------
base = datetime(2025, 1, 1)
bank_rows = []
ledger_rows = []
for i in range(N):
    date = base + timedelta(days=i // 10, hours=random.randint(0, 23))
    amount = round(random.uniform(500, 50000), 2)
    desc = f"Txn {random.choice(SUPPLIERS)} {i:05d}"
    bank_rows.append({"Date": date, "Description": desc, "Amount": amount})

    roll = random.random()
    if roll < 0.92:
        # exact match (sometimes ±1 day to exercise date proximity)
        ledger_rows.append({
            "Date": date + timedelta(days=random.choice([-1, 0, 1])),
            "Description": desc + " (Ledger)",
            "Amount": amount,
        })
    # else: bank entry has no ledger counterpart

# Add 200 ledger-only entries
for i in range(200):
    date = base + timedelta(days=random.randint(0, N // 10))
    ledger_rows.append({
        "Date": date,
        "Description": f"Ledger Only {i:04d}",
        "Amount": round(random.uniform(500, 50000), 2),
    })

random.shuffle(ledger_rows)
pd.DataFrame(bank_rows).to_excel("bank_statement.xlsx", index=False)
pd.DataFrame(ledger_rows).to_excel("ledger.xlsx", index=False)

print(f"Sample files generated. ~{N} records per file.")

"""Generate sample Excel files for testing the CA Automation modules.

Usage: python generate_samples.py
Outputs files in the current directory.
"""
import pandas as pd
from datetime import datetime, timedelta

# 1. GST Compliance - sales register vs GSTR-2A
sales = pd.DataFrame([
    {"Invoice No": "INV001", "Amount": 11800, "Supplier": "Acme"},
    {"Invoice No": "INV002", "Amount": 23600, "Supplier": "Beta"},
    {"Invoice No": "INV003", "Amount": 5900,  "Supplier": "Cee"},
    {"Invoice No": "INV004", "Amount": 14750, "Supplier": "Delta"},
])
sales.to_excel("sales_register.xlsx", index=False)

gstr2a = pd.DataFrame([
    {"Invoice No": "INV001", "Amount": 11800, "Supplier": "Acme"},
    {"Invoice No": "INV002", "Amount": 23600, "Supplier": "Beta"},
    {"Invoice No": "INV099", "Amount": 9000,  "Supplier": "Ghost"},
])
gstr2a.to_excel("gstr_2a.xlsx", index=False)

# 2. GST Reconciliation
payments = pd.DataFrame([
    {"Month": "Jan", "Paid": 50000},
    {"Month": "Feb", "Paid": 48000},
    {"Month": "Mar", "Paid": 60000},
])
payments.to_excel("payment_register.xlsx", index=False)

gstr2b = pd.DataFrame([
    {"Month": "Jan", "Liability": 50000},
    {"Month": "Feb", "Liability": 52000},
    {"Month": "Mar", "Liability": 60000},
])
gstr2b.to_excel("gstr_2b.xlsx", index=False)

# 3. Bank Reconciliation
base = datetime(2026, 3, 1)
bank = pd.DataFrame([
    {"Date": base + timedelta(days=1), "Description": "NEFT Acme",   "Amount": 11800},
    {"Date": base + timedelta(days=3), "Description": "UPI Beta",    "Amount": 23600},
    {"Date": base + timedelta(days=5), "Description": "Chq Delta",   "Amount": 14750},
    {"Date": base + timedelta(days=7), "Description": "Bank Charge", "Amount": 250},
])
bank.to_excel("bank_statement.xlsx", index=False)

ledger = pd.DataFrame([
    {"Date": base + timedelta(days=1), "Description": "Acme Receipt",  "Amount": 11800},
    {"Date": base + timedelta(days=4), "Description": "Beta Receipt",  "Amount": 23600},
    {"Date": base + timedelta(days=6), "Description": "Delta Receipt", "Amount": 14750},
    {"Date": base + timedelta(days=9), "Description": "Office Rent",   "Amount": 25000},
])
ledger.to_excel("ledger.xlsx", index=False)

print("Sample files generated.")

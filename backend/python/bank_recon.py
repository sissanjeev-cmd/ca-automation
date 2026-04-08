"""Bank Reconciliation: Bank Statement vs Ledger by amount + date proximity."""
import os
import pandas as pd
from _util import read_payload, emit, out_path


def main():
    p = read_payload()
    bank = pd.read_excel(p["bank"])
    ledger = pd.read_excel(p["ledger"])

    bank.columns = [c.strip() for c in bank.columns]
    ledger.columns = [c.strip() for c in ledger.columns]

    bank["Date"] = pd.to_datetime(bank["Date"])
    ledger["Date"] = pd.to_datetime(ledger["Date"])

    DATE_TOL = pd.Timedelta(days=2)
    used_ledger = set()
    rows = []

    for i, b in bank.iterrows():
        match_idx = None
        for j, l in ledger.iterrows():
            if j in used_ledger:
                continue
            if round(b["Amount"], 2) == round(l["Amount"], 2) and abs(b["Date"] - l["Date"]) <= DATE_TOL:
                match_idx = j
                break
        if match_idx is not None:
            used_ledger.add(match_idx)
            rows.append([b["Date"].date(), b.get("Description", ""), "Matched", 0])
        else:
            rows.append([b["Date"].date(), b.get("Description", ""), "Unmatched (Bank)", b["Amount"]])

    for j, l in ledger.iterrows():
        if j not in used_ledger:
            rows.append([l["Date"].date(), l.get("Description", ""), "Unmatched (Ledger)", l["Amount"]])

    df = pd.DataFrame(rows, columns=["Date", "Entry", "Status", "Difference"])
    file_path = out_path(p["output_dir"], "bank_recon.xlsx")
    df.to_excel(file_path, index=False)
    emit({"file": os.path.basename(file_path), "summary": df["Status"].value_counts().to_dict()})


if __name__ == "__main__":
    main()

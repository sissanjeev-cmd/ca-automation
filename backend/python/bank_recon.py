"""Bank Reconciliation: Bank Statement vs Ledger by amount + date proximity."""
import os
from collections import defaultdict
import pandas as pd
from _util import read_payload, emit, out_path

DATE_TOL_DAYS = 2


def main():
    p = read_payload()
    bank = pd.read_excel(p["bank"])
    ledger = pd.read_excel(p["ledger"])

    bank.columns = [c.strip() for c in bank.columns]
    ledger.columns = [c.strip() for c in ledger.columns]

    bank["Date"] = pd.to_datetime(bank["Date"])
    ledger["Date"] = pd.to_datetime(ledger["Date"])

    # Index ledger rows by rounded amount for O(1) lookup
    by_amount = defaultdict(list)
    for j, l in ledger.iterrows():
        by_amount[round(float(l["Amount"]), 2)].append(j)

    used = set()
    rows = []

    for _, b in bank.iterrows():
        amt = round(float(b["Amount"]), 2)
        match_idx = None
        for j in by_amount.get(amt, []):
            if j in used:
                continue
            if abs((b["Date"] - ledger.at[j, "Date"]).days) <= DATE_TOL_DAYS:
                match_idx = j
                break
        if match_idx is not None:
            used.add(match_idx)
            rows.append([b["Date"].date(), b.get("Description", ""), "Matched", 0])
        else:
            rows.append([b["Date"].date(), b.get("Description", ""), "Unmatched (Bank)", b["Amount"]])

    for j, l in ledger.iterrows():
        if j not in used:
            rows.append([l["Date"].date(), l.get("Description", ""), "Unmatched (Ledger)", l["Amount"]])

    df = pd.DataFrame(rows, columns=["Date", "Entry", "Status", "Difference"])
    file_path = out_path(p["output_dir"], "bank_recon.xlsx")
    df.to_excel(file_path, index=False)
    emit({"file": os.path.basename(file_path), "summary": df["Status"].value_counts().to_dict()})


if __name__ == "__main__":
    main()

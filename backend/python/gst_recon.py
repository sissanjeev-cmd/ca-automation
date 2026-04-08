"""GST Reconciliation: Payment Register vs GSTR-2B."""
import os
import pandas as pd
from _util import read_payload, emit, out_path


def main():
    p = read_payload()
    pay = pd.read_excel(p["payments"])
    gstr2b = pd.read_excel(p["gstr2b"])

    pay.columns = [c.strip() for c in pay.columns]
    gstr2b.columns = [c.strip() for c in gstr2b.columns]

    # Both are expected to have Month + Amount column (Liability for 2B, Paid for payments)
    merged = pd.merge(
        gstr2b[["Month", "Liability"]],
        pay[["Month", "Paid"]],
        on="Month",
        how="outer",
    ).fillna(0)

    merged["Difference"] = merged["Liability"] - merged["Paid"]
    merged["Status"] = merged["Difference"].apply(
        lambda d: "OK" if abs(d) < 1 else ("Underpaid" if d > 0 else "Overpaid")
    )

    file_path = out_path(p["output_dir"], "gst_recon.xlsx")
    merged.to_excel(file_path, index=False)
    emit({"file": os.path.basename(file_path), "rows": len(merged)})


if __name__ == "__main__":
    main()

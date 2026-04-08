"""GST Compliance: match Sales Register vs GSTR-2A."""
import os
import pandas as pd
from _util import read_payload, emit, out_path


def main():
    p = read_payload()
    sales = pd.read_excel(p["sales"])
    gstr2a = pd.read_excel(p["gstr2a"])

    # Normalize column names
    sales.columns = [c.strip() for c in sales.columns]
    gstr2a.columns = [c.strip() for c in gstr2a.columns]

    sales["_key"] = sales["Invoice No"].astype(str) + "|" + sales["Amount"].round(2).astype(str)
    gstr2a["_key"] = gstr2a["Invoice No"].astype(str) + "|" + gstr2a["Amount"].round(2).astype(str)

    rows = []
    s_keys = set(sales["_key"])
    g_keys = set(gstr2a["_key"])

    for _, r in sales.iterrows():
        if r["_key"] in g_keys:
            rows.append([r["Invoice No"], "Matched", "-", "Low"])
        else:
            rows.append([r["Invoice No"], "Missing in 2A", "Not reported by supplier", "High"])

    for _, r in gstr2a.iterrows():
        if r["_key"] not in s_keys:
            rows.append([r["Invoice No"], "Extra in 2A", "Not in sales register", "Medium"])

    df = pd.DataFrame(rows, columns=["Invoice No", "Status", "Issue", "Risk Level"])
    file_path = out_path(p["output_dir"], "gst_match.xlsx")
    df.to_excel(file_path, index=False)

    emit({
        "file": os.path.basename(file_path),
        "summary": df["Status"].value_counts().to_dict(),
    })


if __name__ == "__main__":
    main()


"use client";

import { useEffect, useMemo, useState } from "react";
import Sidebar from "../../components/Sidebar";
import {
  Search,
  Eye,
  Download,
  FileText,
  Image as ImageIcon,
  CheckCircle,
  Clock,
  AlertCircle,
  X,
  Upload,
  Printer,
} from "lucide-react";

type VoucherStatus = "Available" | "Pending Review" | "Missing";

type Voucher = {
  id: string;
  voucherNo: string;
  paymentNo: string;
  requestNo: string;
  employee: string;
  department: string;
  amount: number;
  date: string;
  fileName: string;
  fileType: string;
  status: VoucherStatus;
  remarks: string;
};

const initialVouchers: Voucher[] = [
  {
    id: "1",
    voucherNo: "VCH-2026-001",
    paymentNo: "PAY-2026-001",
    requestNo: "PC-2026-005",
    employee: "Amaya Perera",
    department: "Finance",
    amount: 5000,
    date: "2026-10-25",
    fileName: "voucher_001.pdf",
    fileType: "PDF",
    status: "Available",
    remarks: "Office supplies purchase",
  },
  {
    id: "2",
    voucherNo: "VCH-2026-002",
    paymentNo: "PAY-2026-002",
    requestNo: "PC-2026-008",
    employee: "Kasun Fernando",
    department: "Administration",
    amount: 3500,
    date: "2026-10-27",
    fileName: "voucher_002.jpg",
    fileType: "JPG",
    status: "Pending Review",
    remarks: "Transport expenses",
  },
  {
    id: "3",
    voucherNo: "VCH-2026-003",
    paymentNo: "PAY-2026-003",
    requestNo: "PC-2026-010",
    employee: "Nimal Silva",
    department: "Operations",
    amount: 7500,
    date: "2026-10-29",
    fileName: "voucher_003.pdf",
    fileType: "PDF",
    status: "Available",
    remarks: "Factory maintenance",
  },
  {
    id: "4",
    voucherNo: "VCH-2026-004",
    paymentNo: "PAY-2026-004",
    requestNo: "PC-2026-012",
    employee: "Saman Kumara",
    department: "Finance",
    amount: 4200,
    date: "2026-10-30",
    fileName: "",
    fileType: "",
    status: "Missing",
    remarks: "Voucher not uploaded",
  },
  {
    id: "5",
    voucherNo: "VCH-2026-005",
    paymentNo: "PAY-2026-005",
    requestNo: "PC-2026-015",
    employee: "Dilini Perera",
    department: "HR",
    amount: 2800,
    date: "2026-11-01",
    fileName: "voucher_005.png",
    fileType: "PNG",
    status: "Available",
    remarks: "Staff welfare expenses",
  },
];

const money = (amount: number) =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function VoucherManagementPage() {
  const [vouchers, setVouchers] = useState(initialVouchers);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selected, setSelected] = useState<Voucher | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("pettyCashVouchers") || "[]") as Voucher[];
    if (saved.length) setVouchers((current) => [...saved, ...current.filter((v) => !saved.some((x) => x.voucherNo === v.voucherNo))]);
  }, []);

  const filteredVouchers = useMemo(() => {
    return vouchers.filter((voucher) => {
      const searchMatch = [
        voucher.voucherNo,
        voucher.paymentNo,
        voucher.requestNo,
        voucher.employee,
        voucher.department,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const statusMatch =
        statusFilter === "All" || voucher.status === statusFilter;

      const typeMatch =
        typeFilter === "All" || voucher.fileType === typeFilter;

      return searchMatch && statusMatch && typeMatch;
    });
  }, [vouchers, search, statusFilter, typeFilter]);

  const availableCount = vouchers.filter(
    (v) => v.status === "Available"
  ).length;

  const pendingCount = vouchers.filter(
    (v) => v.status === "Pending Review"
  ).length;

  const missingCount = vouchers.filter(
    (v) => v.status === "Missing"
  ).length;

  const totalAmount = vouchers.reduce((sum, v) => sum + v.amount, 0);

  const openDetails = (voucher: Voucher) => {
    setSelected(voucher);
    setShowDetails(true);
  };

  const markAsReviewed = () => {
    if (!selected) return;

    setVouchers((current) =>
      current.map((voucher) =>
        voucher.id === selected.id
          ? { ...voucher, status: "Available" }
          : voucher
      )
    );

    setSelected({ ...selected, status: "Available" });
  };

  const printSelectedVoucher = () => {
    if (!selected) return;
    const amountText = selected.amount.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const win = window.open("", "_blank", "width=1000,height=750");
    if (!win) { alert("Please allow pop-ups to print the voucher."); return; }
    win.document.write(`<!doctype html><html><head><title>${selected.voucherNo}</title><style>
      @page{size:A4 portrait;margin:10mm}body{font-family:Arial,sans-serif;font-size:11px;color:#111}
      .sheet{border:1px solid #111;padding:12px;min-height:270mm}h1{text-align:center;font: bold 20px Georgia;margin:20px 0 6px}
      .sub{text-align:center;font-weight:bold;margin-bottom:25px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:24px}
      table{width:100%;border-collapse:collapse}th,td{border:1px solid #111;padding:10px}th{text-align:center}
      .total{text-align:right;font-weight:bold}.words{border:1px solid #111;padding:14px;margin-top:-1px}
      .sign{display:grid;grid-template-columns:1fr 1fr;gap:60px;margin-top:55px}.sign div{border-top:1px dotted #111;padding-top:8px}
    </style></head><body><div class="sheet"><h1>PETTY CASH VOUCHER</h1><div class="sub">BELLVANTAGE (PVT) LTD – Finance Operations Division</div>
    <div class="grid"><div>PAYEE: <b>${selected.employee}</b><br><br>DEPARTMENT: ${selected.department}</div><div>DATE: ${selected.date}<br><br>VOUCHER NO: <b>${selected.voucherNo}</b><br><br>PAYMENT NO: ${selected.paymentNo}</div></div>
    <table><thead><tr><th>ACCOUNT NO</th><th>COST ELEMENT CODE</th><th>DESCRIPTION</th><th>AMOUNT (LKR)</th></tr></thead>
    <tbody><tr><td></td><td></td><td>${selected.remarks}</td><td style="text-align:right">${amountText}</td></tr>
    ${Array.from({length:8},()=>"<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>").join("")}
    <tr><td colspan="3" class="total">Total</td><td style="text-align:right">${amountText}</td></tr></tbody></table>
    <div class="words">Amount in Words (LKR): ______________________________________________</div>
    <div class="sign"><div>Received by (Signature &amp; Emp. No.)</div><div>Dept. Head (Signature &amp; Emp. No.)</div>
    <div>Recommended By</div><div>ACCOUNTANT (Signature &amp; Emp. No.)</div></div></div><script>window.onload=()=>window.print();</script></body></html>`);
    win.document.close();
  };

  const exportCsv = () => {
    const headers = [
      "Voucher No",
      "Payment No",
      "Request No",
      "Employee",
      "Department",
      "Amount",
      "Date",
      "File",
      "Status",
    ];

    const rows = filteredVouchers.map((v) => [
      v.voucherNo,
      v.paymentNo,
      v.requestNo,
      v.employee,
      v.department,
      v.amount,
      v.date,
      v.fileName,
      v.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "voucher-records.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="Receipt / Attachment Management" />

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <h2>Voucher Management</h2>
            
          </div>

          <div className="topbar-user">
            <div className="user-avatar">FU</div>
            <div>
              <strong>Financial User</strong>
              <span>Finance Department</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="page-heading">
            <div>
              <h1>Voucher Management</h1>
              
            </div>

            <button className="export-btn" onClick={exportCsv}>
              <Download size={16} />
              Export CSV
            </button>
          </div>

          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-icon blue">
                <FileText size={21} />
              </div>
              <div>
                <span>Total Vouchers</span>
                <h2>{vouchers.length}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon green">
                <CheckCircle size={21} />
              </div>
              <div>
                <span>Available</span>
                <h2>{availableCount}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon orange">
                <Clock size={21} />
              </div>
              <div>
                <span>Pending Review</span>
                <h2>{pendingCount}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon red">
                <AlertCircle size={21} />
              </div>
              <div>
                <span>Missing Vouchers</span>
                <h2>{missingCount}</h2>
              </div>
            </div>
          </div>

          <section className="content-card">
            <div className="section-heading">
              <div>
                <h3>Voucher Records</h3>
                <p>
                  Total recorded payment value: <strong>{money(totalAmount)}</strong>
                </p>
              </div>
            </div>

            <div className="filters">
              <div className="search-box">
                <Search size={18} />
                <input
                  placeholder="Search voucher, payment or employee..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Missing">Missing</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All File Types</option>
                <option value="PDF">PDF</option>
                <option value="JPG">JPG</option>
                <option value="PNG">PNG</option>\n                <option value="HTML">HTML</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Voucher Number</th>
                    <th>Payment Number</th>
                    <th>Employee</th>
                    <th>Amount</th>
                    <th>Attachment</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredVouchers.map((voucher) => (
                    <tr key={voucher.id}>
                      <td>
                        <strong>{voucher.voucherNo}</strong>
                        <small>{voucher.requestNo}</small>
                      </td>

                      <td>{voucher.paymentNo}</td>

                      <td>
                        <strong>{voucher.employee}</strong>
                        <small>{voucher.department}</small>
                      </td>

                      <td className="amount">{money(voucher.amount)}</td>

                      <td>
                        {voucher.fileName ? (
                          <span className="file-info">
                            {voucher.fileType === "PDF" ? (
                              <FileText size={16} />
                            ) : (
                              <ImageIcon size={16} />
                            )}
                            {voucher.fileName}
                          </span>
                        ) : (
                          <span className="missing-file">No attachment</span>
                        )}
                      </td>

                      <td>{voucher.date}</td>

                      <td>
                        <span
                          className={`status ${voucher.status
                            .toLowerCase()
                            .replace(" ", "-")}`}
                        >
                          {voucher.status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="view-btn"
                          onClick={() => openDetails(voucher)}
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredVouchers.length === 0 && (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        No voucher records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {showDetails && selected && (
        <div
          className="modal-overlay"
          onClick={() => setShowDetails(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Voucher Details</h2>
                <p>{selected.voucherNo}</p>
              </div>

              <button
                className="close-btn"
                onClick={() => setShowDetails(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <span>Voucher Number</span>
                <strong>{selected.voucherNo}</strong>
              </div>
              <div>
                <span>Payment Number</span>
                <strong>{selected.paymentNo}</strong>
              </div>
              <div>
                <span>Request Number</span>
                <strong>{selected.requestNo}</strong>
              </div>
              <div>
                <span>Employee</span>
                <strong>{selected.employee}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selected.department}</strong>
              </div>
              <div>
                <span>Payment Date</span>
                <strong>{selected.date}</strong>
              </div>
              <div>
                <span>Amount</span>
                <strong>{money(selected.amount)}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selected.status}</strong>
              </div>
            </div>

            <div className="attachment-section">
              <h4>Attachment</h4>

              {selected.fileName ? (
                <div className="attachment-card">
                  {selected.fileType === "PDF" ? (
                    <FileText size={25} />
                  ) : (
                    <ImageIcon size={25} />
                  )}

                  <div>
                    <strong>{selected.fileName}</strong>
                    <span>{selected.fileType} attachment</span>
                  </div>
                </div>
              ) : (
                <div className="missing-attachment">
                  <AlertCircle size={19} />
                  No voucher attachment has been uploaded.
                </div>
              )}
            </div>

            <div className="remarks-box">
              <span>Remarks</span>
              <p>{selected.remarks || "No remarks provided."}</p>
            </div>

            <div className="modal-actions">
              <button className="review-btn" onClick={printSelectedVoucher}>
                <Printer size={16} /> Print Voucher
              </button>
              {selected.status === "Pending Review" && (
                <button
                  className="review-btn"
                  onClick={markAsReviewed}
                >
                  <CheckCircle size={16} />
                  Mark as Reviewed
                </button>
              )}

              <button
                className="cancel-btn"
                onClick={() => setShowDetails(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .admin-layout { display: flex; min-height: 100vh; background: #f5f8fa; }
        .admin-main { flex: 1; min-width: 0; }
        .admin-topbar { height: 76px; background: white; border-bottom: 1px solid #e8eef0; padding: 0 30px; display: flex; align-items: center; justify-content: space-between; }
        .admin-topbar h2 { font-size: 17px; margin: 0; color: #173b40; }
        .admin-topbar p { margin: 4px 0 0; color: #84969a; font-size: 12px; }
        .topbar-user { display: flex; align-items: center; gap: 10px; }
        .user-avatar { width: 38px; height: 38px; border-radius: 50%; background: #e1f3f0; color: #087d7c; display: grid; place-items: center; font-weight: 700; font-size: 13px; }
        .topbar-user strong, .topbar-user span { display: block; }
        .topbar-user strong { font-size: 13px; color: #26464a; }
        .topbar-user span { font-size: 11px; color: #8a999d; margin-top: 3px; }
        .dashboard-content { padding: 28px 30px; max-width: 1600px; margin: auto; }
        .page-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 22px; }
        .page-heading h1 { font-size: 23px; color: #183e43; margin: 0; }
        .page-heading p { color: #819296; font-size: 13px; margin: 7px 0 0; }
        .export-btn { display: flex; align-items: center; gap: 8px; border: 0; border-radius: 7px; background: #087d7c; color: white; padding: 10px 14px; font-size: 12px; cursor: pointer; }
        .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 17px; margin-bottom: 24px; }
        .summary-card { background: white; border: 1px solid #eaf0f1; border-radius: 11px; padding: 19px; display: flex; align-items: center; gap: 14px; }
        .summary-icon { width: 43px; height: 43px; border-radius: 10px; display: grid; place-items: center; }
        .summary-icon.blue { color: #3776c8; background: #edf4ff; }
        .summary-icon.green { color: #26966c; background: #e9f8f0; }
        .summary-icon.orange { color: #d18a25; background: #fff5e6; }
        .summary-icon.red { color: #c65a56; background: #ffeded; }
        .summary-card span { color: #829195; font-size: 12px; }
        .summary-card h2 { color: #203f44; font-size: 21px; margin: 5px 0 0; }
        .content-card { background: white; border: 1px solid #e9eff0; border-radius: 12px; padding: 22px; }
        .section-heading { margin-bottom: 20px; }
        .section-heading h3 { margin: 0; font-size: 16px; color: #214348; }
        .section-heading p { margin: 6px 0 0; font-size: 12px; color: #89999c; }
        .section-heading strong { color: #087d7c; }
        .filters { display: flex; gap: 12px; margin-bottom: 18px; }
        .search-box { height: 40px; border: 1px solid #dfe8e9; border-radius: 7px; display: flex; align-items: center; gap: 9px; padding: 0 12px; flex: 1; max-width: 420px; color: #829497; }
        .search-box input { border: 0; outline: none; flex: 1; min-width: 0; font-size: 12px; color: #29464a; background: transparent; }
        .filters select { height: 40px; border: 1px solid #dfe8e9; border-radius: 7px; padding: 0 12px; color: #52686c; background: white; font-size: 12px; min-width: 145px; }
        .table-wrap { width: 100%; overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; min-width: 950px; }
        th { text-align: left; padding: 13px 11px; font-size: 10px; color: #849599; text-transform: uppercase; letter-spacing: .4px; background: #f8fafb; font-weight: 700; }
        td { padding: 14px 11px; border-bottom: 1px solid #edf1f2; font-size: 11px; color: #53696d; white-space: nowrap; }
        td strong, td small { display: block; }
        td strong { color: #29494d; font-size: 11px; }
        td small { color: #98a5a8; font-size: 10px; margin-top: 4px; }
        .amount { color: #29494d; font-weight: 600; }
        .file-info { display: inline-flex; align-items: center; gap: 6px; color: #087d7c; }
        .missing-file { color: #c65a56; font-size: 10px; }
        .status { display: inline-block; padding: 5px 9px; border-radius: 20px; font-size: 10px; font-weight: 600; }
        .status.available { background: #e5f6ed; color: #25845c; }
        .status.pending-review { background: #fff4df; color: #bd8124; }
        .status.missing { background: #ffeded; color: #c65a56; }
        .view-btn { border: 1px solid #dcebea; background: #f2f9f8; color: #087d7c; border-radius: 6px; padding: 7px 10px; display: inline-flex; gap: 6px; align-items: center; font-size: 11px; cursor: pointer; }
        .empty-state { text-align: center; padding: 35px; color: #8b999c; }
        .modal-overlay { position: fixed; inset: 0; z-index: 1000; background: #102d30a8; display: flex; align-items: center; justify-content: center; padding: 20px; overflow-y: auto; }
        .modal { background: white; width: 100%; max-width: 600px; border-radius: 13px; padding: 24px; box-shadow: 0 15px 50px #102d302b; margin: auto; }
        .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 22px; }
        .modal-header h2 { color: #204247; font-size: 19px; margin: 0; }
        .modal-header p { color: #087d7c; font-size: 12px; margin: 5px 0 0; }
        .close-btn { border: 0; background: #f0f4f4; color: #607477; width: 32px; height: 32px; border-radius: 7px; display: grid; place-items: center; cursor: pointer; }
        .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 17px; padding-bottom: 20px; border-bottom: 1px solid #edf1f1; }
        .detail-grid span, .detail-grid strong { display: block; }
        .detail-grid span, .remarks-box span { color: #8a999c; font-size: 11px; }
        .detail-grid strong { color: #29484c; font-size: 12px; margin-top: 5px; }
        .attachment-section { margin-top: 20px; }
        .attachment-section h4 { color: #29484c; font-size: 13px; margin: 0 0 10px; }
        .attachment-card { display: flex; align-items: center; gap: 12px; padding: 13px; background: #f3f9f8; border: 1px solid #dcebea; border-radius: 8px; color: #087d7c; }
        .attachment-card strong, .attachment-card span { display: block; }
        .attachment-card strong { color: #29484c; font-size: 12px; }
        .attachment-card span { color: #87979a; font-size: 10px; margin-top: 4px; }
        .missing-attachment { display: flex; align-items: center; gap: 8px; padding: 13px; background: #fff3f1; color: #c65a56; border-radius: 8px; font-size: 11px; }
        .remarks-box { margin-top: 18px; }
        .remarks-box p { font-size: 12px; color: #53696d; margin: 6px 0 0; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 24px; }
        .modal-actions button { padding: 9px 14px; border-radius: 7px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
        .review-btn { background: #087d7c; color: white; border: 1px solid #087d7c; }
        .cancel-btn { background: white; border: 1px solid #dfe8e9; color: #607477; }
        @media (max-width: 1100px) { .summary-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 650px) { .dashboard-content { padding: 18px 14px; } .admin-topbar { padding: 0 14px; } .topbar-user { display: none; } .summary-grid { grid-template-columns: 1fr; } .filters { flex-direction: column; } .search-box { max-width: none; } .page-heading { align-items: flex-start; gap: 12px; flex-direction: column; } .detail-grid { grid-template-columns: 1fr 1fr; } .modal { padding: 18px; } }
      `}</style>
    </div>
  );
}

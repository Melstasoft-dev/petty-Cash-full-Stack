"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  CreditCard,
  Eye,
  Download,
  X,
  FileText,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Filter,
  Printer,
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiPaymentRow = {
  payment_id: number;
  request_id: number;
  account_id: number;
  paid_by: number;
  paid_amount: string | number;
  payment_method: string;
  paid_at: string;
  voucher_id?: number | null;
  voucher_no?: string | null;
  request_type?: string;
  purpose?: string;
  company_name?: string;
  department_code?: string;
  payee_name?: string;
  paid_by_name?: string;
  account_name?: string;
};

type Payment = {
  id: string;
  paymentNo: string;
  voucherNo: string;
  requestNo: string;
  payee: string;
  department: string;
  company: string;
  accountName: string;
  amount: number;
  method: string;
  referenceNo: string;
  paymentDate: string;
  status: "Completed" | "Pending" | "Cancelled";
  voucher: string;
  remarks: string;
};

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

const formatAmount = (amount: number) =>
  new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const printPettyCashVoucher = (data: {
  voucherNo: string;
  payee: string;
  department: string;
  date: string;
  requestNo: string;
  purpose: string;
  amount: number;
  method?: string;
  referenceNo?: string;
  company?: string;
}) => {
  const amountText = data.amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const safe = (value: string) =>
    value.replace(/[&<>"']/g, (c) =>
      (
        {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        } as Record<string, string>
      )[c] || c
    );
  const win = window.open("", "_blank", "width=1000,height=750");
  if (!win) {
    alert("Please allow pop-ups to print the voucher.");
    return;
  }
  win.document.write(`<!doctype html><html><head><title>${safe(
    data.voucherNo
  )}</title>
  <style>
  @page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#111;font-size:11px}
  .sheet{border:1px solid #111;padding:8px;min-height:275mm}.ref{text-align:right;font-size:9px}
  h1{text-align:center;font-family:Georgia,serif;font-size:20px;margin:10px 0 5px}
  .sub{text-align:center;font-weight:bold;margin-bottom:16px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:15px 0 18px}
  .line{border-bottom:1px dotted #111;display:inline-block;min-width:170px;height:16px}
  table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #111;padding:9px 6px}
  th{text-align:center;font-family:Georgia,serif;font-size:10px}td{height:26px}.total{text-align:right;font-weight:bold}
  .words{border:1px solid #111;padding:12px;margin-top:-1px;min-height:36px}
  .signatures{display:grid;grid-template-columns:1fr 1fr;gap:38px 70px;margin-top:42px}
  .sig{border-top:1px dotted #111;padding-top:7px;min-height:30px}.footer{margin-top:32px;font-weight:bold}
  @media print{button{display:none}}
  </style></head><body><div class="sheet">
  <div class="ref">FIN/FIO/PCV/00<br>Rev00</div><h1>PETTY CASH VOUCHER</h1>
  <div class="sub">${safe(
    data.company || "Company"
  )} – Finance Operations Division</div>
  <div class="meta">
    <div>PAYEE: <span class="line">${safe(
      data.payee
    )}</span><br><br>DEPARTMENT (BUDGET CODE): <span class="line">${safe(
    data.department
  )}</span></div>
    <div>DATE: <span class="line">${safe(
      data.date
    )}</span><br><br>NO: <b>${safe(
    data.voucherNo
  )}</b><br><br>Request No: ${safe(data.requestNo)}</div>
  </div>
  <table><thead><tr><th style="width:12%">ACCOUNT NO</th><th style="width:19%">COST ELEMENT CODE</th><th>DESCRIPTION</th><th style="width:18%">AMOUNT (LKR)</th></tr></thead>
  <tbody><tr><td></td><td></td><td>${safe(data.purpose)}${
    data.method ? `<br>Payment Method: ${safe(data.method)}` : ""
  }${
    data.referenceNo ? `<br>Reference: ${safe(data.referenceNo)}` : ""
  }</td><td style="text-align:right">${amountText}</td></tr>
  ${Array.from(
    { length: 8 },
    () => "<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>"
  ).join("")}
  <tr><td colspan="3" class="total">Total</td><td style="text-align:right;font-weight:bold">${amountText}</td></tr></tbody></table>
  <div class="words">Amount in Words (LKR): ______________________________________________</div>
  <div class="signatures"><div class="sig">Received by (Signature &amp; Emp. No.)</div><div class="sig">Dept. Head (Signature &amp; Emp. No.)</div>
  <div class="sig">Recommended By</div><div class="sig">ACCOUNTANT (Signature &amp; Emp. No.)</div></div>
  <div class="footer">Amount (LKR): ${amountText}</div></div><script>window.onload=()=>window.print();</script></body></html>`);
  win.document.close();
};

export default function PaymentHistoryPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function loadHistory() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/payments`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load payment history.");
          return;
        }

        const mapped: Payment[] = (data.payments || []).map(
          (row: ApiPaymentRow) => {
            const pId = Number(row.payment_id);
            const rId = Number(row.request_id);
            const isIOU =
              String(row.request_type || "").toUpperCase() === "IOU";
            const voucherNo =
              row.voucher_no ||
              `VCH-${new Date().getFullYear()}-${String(pId).padStart(5, "0")}`;

            return {
              id: String(pId),
              paymentNo: `PAY-${String(pId).padStart(4, "0")}`,
              voucherNo,
              requestNo: `${isIOU ? "IOU" : "PC"}-${String(rId).padStart(
                4,
                "0"
              )}`,
              payee: row.payee_name || `User #${rId}`,
              department: row.department_code || "General",
              company: row.company_name || "Company",
              accountName: row.account_name || "Petty Cash Account",
              amount: Number(row.paid_amount || 0),
              method: row.payment_method || "Cash",
              referenceNo: "-",
              paymentDate: formatDate(row.paid_at),
              status: "Completed",
              voucher: `${voucherNo}.html`,
              remarks: row.purpose || "",
            };
          }
        );

        setPayments(mapped);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  const filteredPayments = useMemo(() => {
    const searchValue = search.trim().toLowerCase();
    return payments.filter((payment) => {
      const matchesSearch =
        !searchValue ||
        payment.paymentNo.toLowerCase().includes(searchValue) ||
        payment.voucherNo.toLowerCase().includes(searchValue) ||
        payment.requestNo.toLowerCase().includes(searchValue) ||
        payment.payee.toLowerCase().includes(searchValue);

      const matchesMethod =
        methodFilter === "All" || payment.method === methodFilter;

      const matchesStatus =
        statusFilter === "All" || payment.status === statusFilter;

      const matchesFromDate = !fromDate || payment.paymentDate >= fromDate;
      const matchesToDate = !toDate || payment.paymentDate <= toDate;

      return (
        matchesSearch &&
        matchesMethod &&
        matchesStatus &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [payments, search, methodFilter, statusFilter, fromDate, toDate]);

  const completedPayments = payments.filter(
    (payment) => payment.status === "Completed"
  );

  const totalPaid = completedPayments.reduce(
    (total, payment) => total + payment.amount,
    0
  );

  const clearFilters = () => {
    setSearch("");
    setMethodFilter("All");
    setStatusFilter("All");
    setFromDate("");
    setToDate("");
  };

  const exportCsv = () => {
    const headers = [
      "Payment No",
      "Voucher No",
      "Request No",
      "Payee",
      "Department",
      "Account",
      "Amount",
      "Payment Method",
      "Payment Date",
      "Status",
    ];

    const rows = filteredPayments.map((payment) => [
      payment.paymentNo,
      payment.voucherNo,
      payment.requestNo,
      payment.payee,
      payment.department,
      payment.accountName,
      payment.amount,
      payment.method,
      payment.paymentDate,
      payment.status,
    ]);

    const escapeCsv = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCsv).join(","),
      ...rows.map((row) => row.map(escapeCsv).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "payment-history.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const printSelectedVoucher = () => {
    if (!selectedPayment) return;
    printPettyCashVoucher({
      voucherNo: selectedPayment.voucherNo,
      payee: selectedPayment.payee,
      department: selectedPayment.department,
      date: selectedPayment.paymentDate,
      requestNo: selectedPayment.requestNo,
      purpose: selectedPayment.remarks,
      amount: selectedPayment.amount,
      method: selectedPayment.method,
      referenceNo: selectedPayment.referenceNo,
      company: selectedPayment.company,
    });
  };

  const inputStyle = {
    width: "100%",
    height: "39px",
    padding: "0 10px",
    border: "1px solid #d8e5e7",
    borderRadius: "7px",
    outline: "none",
    background: "#fff",
    color: "#17454c",
    fontSize: "12px",
    boxSizing: "border-box" as const,
  };

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Payments"
        onNavigate={(page: string) => navigate(router, page)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand" />

          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search"
            />
          </label>

          <div className="admin-profile">
            <div className="profile-avatar">
              <Users size={17} />
            </div>
            <div>
              <p className="profile-name">{profileName}</p>
              <p className="profile-role">{profileRole}</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content payment-history-page">
          <div className="page-heading">
            <div>
              <h1>Payment History</h1>
            </div>

            <button
              type="button"
              className="back-button"
              onClick={() => router.push("/dashboard/payments")}
            >
              <ArrowLeft size={15} />
              Payments
            </button>
          </div>

          {errorMsg && (
            <p
              style={{
                color: "#e04b4b",
                fontSize: "12px",
                marginBottom: "14px",
              }}
            >
              {errorMsg}
            </p>
          )}

          <section className="summary-grid">
            <article className="summary-card">
              <div className="summary-icon teal">
                <CreditCard size={20} />
              </div>
              <div>
                <p>Total Payments</p>
                <h2>{payments.length}</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon mint">
                <Banknote size={20} />
              </div>
              <div>
                <p>Total Paid Amount</p>
                <h2 className="amount-value">LKR {formatAmount(totalPaid)}</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon dark">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p>Completed Payments</p>
                <h2>{completedPayments.length}</h2>
              </div>
            </article>
          </section>

          <section className="filter-panel">
            <div className="filter-heading">
              <div>
                <h2>
                  <Filter size={17} />
                  Filter Payments
                </h2>
              </div>

              <button
                type="button"
                className="clear-button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            </div>

            <div className="filter-grid">
              <div>
                <label>Search</label>
                <div className="search-field">
                  <Search size={15} />
                  <input
                    type="search"
                    placeholder="Payment no, voucher, request or payee"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>
              </div>

              <div>
                <label>Payment Method</label>
                <select
                  style={inputStyle}
                  value={methodFilter}
                  onChange={(event) => setMethodFilter(event.target.value)}
                >
                  <option value="All">All Methods</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label>Status</label>
                <select
                  style={inputStyle}
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label>From Date</label>
                <input
                  style={inputStyle}
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                />
              </div>

              <div>
                <label>To Date</label>
                <input
                  style={inputStyle}
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) => setToDate(event.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="payment-table-panel">
            <div className="table-heading">
              <div>
                <h2>Payment Records</h2>
                <p>
                  Showing {filteredPayments.length} of {payments.length} records
                </p>
              </div>

              <button
                type="button"
                className="export-button"
                onClick={exportCsv}
                disabled={filteredPayments.length === 0}
              >
                <Download size={15} />
                Export CSV
              </button>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Payment No.</th>
                    <th>Voucher No.</th>
                    <th>Request No.</th>
                    <th>Payee</th>
                    <th>Payment Date</th>
                    <th>Method</th>
                    <th>Amount (LKR)</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="empty-state">
                        Loading payment records...
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="payment-number">{payment.paymentNo}</td>
                        <td>{payment.voucherNo}</td>
                        <td>{payment.requestNo}</td>
                        <td>
                          <strong>{payment.payee}</strong>
                          <small>{payment.department}</small>
                        </td>
                        <td>{payment.paymentDate}</td>
                        <td>
                          <span className="method-badge">{payment.method}</span>
                        </td>
                        <td className="amount-cell">
                          {formatAmount(payment.amount)}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${payment.status.toLowerCase()}`}
                          >
                            {payment.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="view-button"
                            onClick={() => setSelectedPayment(payment)}
                            aria-label={`View ${payment.paymentNo}`}
                          >
                            <Eye size={16} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!loading && filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan={9} className="empty-state">
                        No payment records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {selectedPayment && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedPayment(null)}
        >
          <section
            className="details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>Payment Details</h2>
                <p>
                  {selectedPayment.paymentNo} · {selectedPayment.voucherNo}
                </p>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={() => setSelectedPayment(null)}
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="detail-status">
              <span
                className={`status-badge ${selectedPayment.status.toLowerCase()}`}
              >
                {selectedPayment.status}
              </span>
            </div>

            <div className="details-grid">
              <div>
                <label>Payment Number</label>
                <strong>{selectedPayment.paymentNo}</strong>
              </div>
              <div>
                <label>Voucher Number</label>
                <strong>{selectedPayment.voucherNo}</strong>
              </div>
              <div>
                <label>Request Number</label>
                <strong>{selectedPayment.requestNo}</strong>
              </div>
              <div>
                <label>Payee</label>
                <strong>{selectedPayment.payee}</strong>
              </div>
              <div>
                <label>Company</label>
                <strong>{selectedPayment.company}</strong>
              </div>
              <div>
                <label>Department</label>
                <strong>{selectedPayment.department}</strong>
              </div>
              <div>
                <label>Petty Cash Account</label>
                <strong>{selectedPayment.accountName}</strong>
              </div>
              <div>
                <label>Payment Date</label>
                <strong>{selectedPayment.paymentDate}</strong>
              </div>
              <div>
                <label>Payment Method</label>
                <strong>{selectedPayment.method}</strong>
              </div>
              <div>
                <label>Reference Number</label>
                <strong>{selectedPayment.referenceNo}</strong>
              </div>
            </div>

            <div className="detail-amount">
              <span>Payment Amount</span>
              <strong>LKR {formatAmount(selectedPayment.amount)}</strong>
            </div>

            <div className="detail-remarks">
              <label>Remarks / Purpose</label>
              <p>{selectedPayment.remarks || "No remarks"}</p>
            </div>

            <div className="voucher-section">
              <h3>
                <FileText size={17} />
                Voucher Reference
              </h3>

              <div className="voucher-file">
                <FileText size={19} />
                <span>{selectedPayment.voucherNo}</span>
                <span className="voucher-note">Generated in database</span>
              </div>
            </div>

            <button
              type="button"
              className="modal-close-action"
              onClick={printSelectedVoucher}
            >
              <Printer size={15} /> Print Petty Cash Voucher
            </button>
            <button
              type="button"
              className="modal-close-action"
              onClick={() => setSelectedPayment(null)}
            >
              Close
            </button>
          </section>
        </div>
      )}

      <style jsx>{`
        .page-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 23px;
        }

        .page-heading h1 {
          margin: 0 0 7px;
          color: #07515b;
          font-size: 27px;
        }

        .back-button,
        .clear-button,
        .export-button,
        .view-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border-radius: 7px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
        }

        .back-button {
          padding: 9px 13px;
          color: #087d7c;
          background: white;
          border: 1px solid #dce8ea;
        }

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 18px;
        }

        .summary-card {
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 10px;
          padding: 17px;
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .summary-icon {
          width: 42px;
          height: 42px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .summary-icon.teal {
          background: #eaf7f4;
          color: #087d7c;
        }

        .summary-icon.mint {
          background: #e8f6ed;
          color: #29955c;
        }

        .summary-icon.dark {
          background: #e9eef8;
          color: #486c9e;
        }

        .summary-card p {
          color: #82999e;
          font-size: 11px;
          margin: 0 0 6px;
        }

        .summary-card h2 {
          color: #124c53;
          font-size: 19px;
          margin: 0;
        }

        .summary-card .amount-value {
          font-size: 16px;
        }

        .filter-panel,
        .payment-table-panel {
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 10px;
          padding: 19px;
          margin-bottom: 18px;
        }

        .filter-heading,
        .table-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 17px;
        }

        .filter-heading h2,
        .table-heading h2 {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0 0 5px;
          color: #164a52;
          font-size: 16px;
        }

        .filter-heading p,
        .table-heading p {
          margin: 0;
          color: #82999e;
          font-size: 11px;
        }

        .clear-button {
          background: white;
          color: #087d7c;
          border: 1px solid #b9dcd7;
          padding: 8px 12px;
        }

        .filter-grid {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1fr 1fr;
          gap: 12px;
        }

        .filter-grid label {
          display: block;
          margin-bottom: 7px;
          color: #45686e;
          font-size: 11px;
          font-weight: 600;
        }

        .search-field {
          height: 39px;
          display: flex;
          align-items: center;
          gap: 8px;
          border: 1px solid #d8e5e7;
          border-radius: 7px;
          padding: 0 10px;
          color: #82999e;
        }

        .search-field input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          color: #17454c;
          font-size: 12px;
        }

        .export-button {
          padding: 9px 13px;
          background: #087d7c;
          color: white;
          border: 0;
        }

        .export-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .table-scroll {
          width: 100%;
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        th {
          padding: 12px 10px;
          text-align: left;
          color: #66848a;
          background: #f5f9f9;
          font-size: 10px;
          font-weight: 700;
          border-bottom: 1px solid #e0e9ea;
        }

        td {
          padding: 13px 10px;
          border-bottom: 1px solid #edf1f2;
          color: #4d6b71;
          font-size: 11px;
        }

        tbody tr:hover {
          background: #f9fcfb;
        }

        td strong {
          display: block;
          color: #244e55;
          font-size: 11px;
        }

        td small {
          display: block;
          margin-top: 4px;
          color: #8aa0a4;
          font-size: 10px;
        }

        .payment-number {
          color: #087d7c;
          font-weight: 700;
        }

        .amount-cell {
          color: #174b52;
          font-weight: 700;
          text-align: right;
        }

        .method-badge {
          padding: 5px 8px;
          border-radius: 5px;
          background: #f0f5f6;
          color: #54747a;
          font-size: 10px;
        }

        .status-badge {
          display: inline-flex;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 600;
        }

        .status-badge.completed {
          color: #168451;
          background: #e3f5eb;
        }

        .status-badge.pending {
          color: #a87517;
          background: #fff5dc;
        }

        .status-badge.cancelled {
          color: #c34d55;
          background: #fcebed;
        }

        .view-button {
          padding: 7px 9px;
          color: #087d7c;
          background: #eaf7f4;
          border: 1px solid #d5ece7;
        }

        .empty-state {
          text-align: center;
          padding: 35px;
          color: #82999e;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 18px;
          background: rgba(4, 35, 39, 0.5);
          overflow-y: auto;
        }

        .details-modal {
          width: 100%;
          max-width: 620px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 24px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 15px 45px rgba(0, 0, 0, 0.18);
        }

        .modal-heading {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          border-bottom: 1px solid #e6eeee;
          padding-bottom: 16px;
        }

        .modal-heading h2 {
          color: #12454d;
          font-size: 19px;
          margin: 0 0 6px;
        }

        .modal-heading p {
          color: #087d7c;
          font-size: 12px;
          margin: 0;
        }

        .close-button {
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 7px;
          background: #f0f5f5;
          color: #54747a;
          cursor: pointer;
        }

        .detail-status {
          margin: 15px 0;
        }

        .details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
          padding: 16px;
          border-radius: 8px;
          background: #f7fafa;
        }

        .details-grid label,
        .detail-remarks label {
          display: block;
          margin-bottom: 6px;
          color: #82999e;
          font-size: 10px;
        }

        .details-grid strong {
          color: #244e55;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .detail-amount {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-top: 16px;
          padding: 16px;
          border: 1px solid #cce8e1;
          border-radius: 8px;
          background: #eff9f6;
        }

        .detail-amount span {
          color: #54747a;
          font-size: 12px;
          font-weight: 600;
        }

        .detail-amount strong {
          color: #087d7c;
          font-size: 19px;
        }

        .detail-remarks {
          margin-top: 18px;
        }

        .detail-remarks p {
          margin: 0;
          color: #244e55;
          font-size: 12px;
        }

        .voucher-section {
          margin-top: 20px;
        }

        .voucher-section h3 {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #164a52;
          font-size: 13px;
          margin: 0 0 12px;
        }

        .voucher-file {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px;
          border: 1px solid #dce8ea;
          border-radius: 7px;
          color: #087d7c;
        }

        .voucher-file span {
          color: #244e55;
          font-size: 11px;
        }

        .voucher-file .voucher-note {
          margin-left: auto;
          color: #82999e;
          font-size: 10px;
        }

        .modal-close-action {
          width: 100%;
          height: 40px;
          margin-top: 14px;
          border: 0;
          border-radius: 7px;
          background: #087d7c;
          color: white;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
        }

        @media (max-width: 1050px) {
          .filter-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .summary-grid {
            grid-template-columns: 1fr;
          }

          .page-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .filter-grid {
            grid-template-columns: 1fr;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }

          .voucher-file {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </div>
  );
}
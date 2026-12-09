"use client";

import { useState, useEffect, useCallback, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  CreditCard,
  Wallet,
  Upload,
  X,
  CheckCircle2,
  ArrowLeft,
  CalendarDays,
  Banknote,
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiApprovedRequest = {
  request_id: number;
  company_id: number;
  department_id: number;
  requested_by: number;
  category_id: number;
  request_type: string;
  amount: string | number;
  purpose: string;
  status: string;
  created_at: string;
  company_name?: string;
  company_code?: string;
  department_code?: string;
  category_name?: string;
  requester_name?: string;
};

type ApiAccount = {
  account_id: number;
  company_id: number;
  department_id: number | null;
  account_name: string;
  float_limit: string | number;
  current_balance: string | number;
  status: string;
  company_name?: string;
  department_code?: string | null;
};

type ApprovedRequest = {
  id: string;
  requestId: number;
  companyId: number;
  requestNo: string;
  requester: string;
  department: string;
  company: string;
  amount: number;
  approvedDate: string;
  purpose: string;
};

type PettyCashAccountOption = {
  accountId: number;
  companyId: number;
  accountName: string;
  departmentCode: string;
  currentBalance: number;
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

export default function PaymentProcessingPage() {
  const router = useRouter();

  const [approvedRequests, setApprovedRequests] = useState<ApprovedRequest[]>(
    []
  );
  const [accounts, setAccounts] = useState<PettyCashAccountOption[]>([]);
  const [selectedRequest, setSelectedRequest] =
    useState<ApprovedRequest | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [search, setSearch] = useState("");
  const [payee, setPayee] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [referenceNo, setReferenceNo] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [voucherFile, setVoucherFile] = useState<File | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  const loadPaymentQueue = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const session = getActiveSession();
      setProfileName(session.fullName);
      setProfileRole(session.roleLabel);

      const res = await fetch(`${API_BASE_URL}/api/payments`, {
        headers: getAuthHeaders(session.token),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to load approved requests.");
        return;
      }

      const mappedRequests: ApprovedRequest[] = (
        data.approvedRequests || []
      ).map((r: ApiApprovedRequest) => {
        const isIOU = String(r.request_type || "").toUpperCase() === "IOU";
        const rId = Number(r.request_id);
        return {
          id: String(rId),
          requestId: rId,
          companyId: Number(r.company_id),
          requestNo: `${isIOU ? "IOU" : "PC"}-${String(rId).padStart(
            4,
            "0"
          )}`,
          requester: r.requester_name || `User #${r.requested_by}`,
          department: r.department_code || `Dept #${r.department_id}`,
          company: r.company_name || `Company #${r.company_id}`,
          amount: Number(r.amount || 0),
          approvedDate: formatDate(r.created_at),
          purpose: r.purpose || "",
        };
      });

      const mappedAccounts: PettyCashAccountOption[] = (data.accounts || []).map(
        (a: ApiAccount) => ({
          accountId: Number(a.account_id),
          companyId: Number(a.company_id),
          accountName: a.account_name,
          departmentCode: a.department_code || "General",
          currentBalance: Number(a.current_balance || 0),
        })
      );

      setApprovedRequests(mappedRequests);
      setAccounts(mappedAccounts);
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
    setPaymentDate(localDate);
    loadPaymentQueue();
  }, [loadPaymentQueue]);

  const companyAccounts = selectedRequest
    ? accounts.filter((acc) => acc.companyId === selectedRequest.companyId)
    : accounts;

  const filteredRequests = approvedRequests.filter((request) => {
    const value = search.trim().toLowerCase();
    if (!value) return true;
    return (
      request.requestNo.toLowerCase().includes(value) ||
      request.requester.toLowerCase().includes(value) ||
      request.purpose.toLowerCase().includes(value) ||
      request.department.toLowerCase().includes(value)
    );
  });

  const handleSelectRequest = (request: ApprovedRequest) => {
    setSelectedRequest(request);
    setPayee(request.requester);
    setAmount(String(request.amount));
    setReferenceNo("");
    setRemarks("");
    setVoucherFile(null);
    setErrorMsg("");
    setSuccessMsg("");

    const matchingAccounts = accounts.filter(
      (acc) => acc.companyId === request.companyId
    );
    if (matchingAccounts.length > 0) {
      setSelectedAccountId(String(matchingAccounts[0].accountId));
    } else {
      setSelectedAccountId("");
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    if (!selectedFile) return;

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowedTypes.includes(selectedFile.type)) {
      setErrorMsg("Please select a PDF, JPG, or PNG file.");
      event.target.value = "";
      return;
    }

    setErrorMsg("");
    setVoucherFile(selectedFile);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg("");

    if (!selectedRequest) {
      setErrorMsg("Please select an approved request.");
      return;
    }

    if (!selectedAccountId) {
      setErrorMsg("Please select a petty cash account.");
      return;
    }

    const paymentAmount = Number(amount);
    if (
      !payee.trim() ||
      !amount ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      setErrorMsg("Please enter valid payment details.");
      return;
    }

    if (paymentAmount > selectedRequest.amount) {
      setErrorMsg("Payment amount cannot exceed the approved amount.");
      return;
    }

    const chosenAccount = accounts.find(
      (a) => String(a.accountId) === selectedAccountId
    );
    if (chosenAccount && paymentAmount > chosenAccount.currentBalance) {
      setErrorMsg(
        `Insufficient account balance (available: LKR ${formatAmount(
          chosenAccount.currentBalance
        )}).`
      );
      return;
    }

    if (!paymentMethod || !paymentDate) {
      setErrorMsg("Please complete all required fields.");
      return;
    }

    if (
      (paymentMethod === "Bank Transfer" || paymentMethod === "Cheque") &&
      !referenceNo.trim()
    ) {
      setErrorMsg("Please enter the payment reference number.");
      return;
    }

    setIsConfirming(true);
  };

  const confirmPayment = async () => {
    if (!selectedRequest) return;
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const { token } = getActiveSession();
      const paymentAmount = Number(amount);

      const res = await fetch(`${API_BASE_URL}/api/payments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          request_id: selectedRequest.requestId,
          account_id: Number(selectedAccountId),
          paid_amount: paymentAmount,
          payment_method: paymentMethod,
          reference_no: referenceNo.trim() || undefined,
          payment_date: paymentDate,
          remarks: remarks.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setIsConfirming(false);
        setErrorMsg(data.message || "Failed to record payment.");
        return;
      }

      const voucherNo =
        data.payment?.voucher_no ||
        `VCH-${new Date().getFullYear()}-${String(
          data.payment?.payment_id || Date.now()
        ).padStart(5, "0")}`;

      setIsConfirming(false);
      setSuccessMsg(
        `Payment recorded (${voucherNo}). Request ${selectedRequest.requestNo} is now PAID.`
      );

      printPettyCashVoucher({
        voucherNo,
        payee,
        department: selectedRequest.department,
        date: paymentDate,
        requestNo: selectedRequest.requestNo,
        purpose: remarks.trim() || selectedRequest.purpose,
        amount: paymentAmount,
        method: paymentMethod,
        referenceNo: referenceNo.trim() || undefined,
        company: selectedRequest.company,
      });

      setSelectedRequest(null);
      setSelectedAccountId("");
      setPayee("");
      setAmount("");
      setReferenceNo("");
      setRemarks("");
      setVoucherFile(null);

      await loadPaymentQueue();
    } catch {
      setIsConfirming(false);
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  };

  const chosenAccount = accounts.find(
    (a) => String(a.accountId) === selectedAccountId
  );

  const inputStyle = {
    width: "100%",
    height: "42px",
    border: "1px solid #d8e5e7",
    borderRadius: "7px",
    padding: "0 12px",
    fontSize: "13px",
    color: "#123f46",
    outline: "none",
    background: "#fff",
    boxSizing: "border-box" as const,
  };

  const labelStyle = {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    color: "#173e45",
    marginBottom: "8px",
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

        <main className="dashboard-content payment-page">
          <div className="page-heading">
            <div>
              <h1>Payment Processing</h1>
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

          {successMsg && (
            <p
              style={{
                color: "#168451",
                fontSize: "12px",
                fontWeight: 600,
                marginBottom: "14px",
              }}
            >
              {successMsg}
            </p>
          )}

          <section className="payment-summary">
            <article className="summary-box">
              <div className="summary-icon">
                <CheckCircle2 size={20} />
              </div>

              <div>
                <span>Awaiting Payment</span>
                <strong>{approvedRequests.length}</strong>
              </div>
            </article>

            <article className="summary-box">
              <div className="summary-icon">
                <Banknote size={20} />
              </div>

              <div>
                <span>Total Approved Amount</span>
                <strong>
                  LKR{" "}
                  {formatAmount(
                    approvedRequests.reduce(
                      (total, request) => total + request.amount,
                      0
                    )
                  )}
                </strong>
              </div>
            </article>
          </section>

          <section className="payment-layout">
            <div className="payment-request-panel">
              <div className="panel-heading">
                <div>
                  <h2>Approved Requests</h2>
                  <p>Select a request to process its payment.</p>
                </div>

                <span className="record-count">
                  {filteredRequests.length}
                </span>
              </div>

              <label className="request-search">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Search request or requester..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <div className="approved-request-list">
                {loading ? (
                  <div className="empty-requests">
                    Loading approved requests...
                  </div>
                ) : (
                  filteredRequests.map((request) => (
                    <button
                      type="button"
                      key={request.id}
                      className={`approved-request-item ${
                        selectedRequest?.id === request.id ? "selected" : ""
                      }`}
                      onClick={() => handleSelectRequest(request)}
                    >
                      <div className="request-item-top">
                        <strong>{request.requestNo}</strong>
                        <span className="approved-badge">Approved</span>
                      </div>

                      <div className="request-item-name">
                        {request.requester}
                      </div>

                      <p>{request.purpose}</p>

                      <div className="request-item-bottom">
                        <span>{request.department}</span>
                        <strong>LKR {formatAmount(request.amount)}</strong>
                      </div>
                    </button>
                  ))
                )}

                {!loading && filteredRequests.length === 0 && (
                  <div className="empty-requests">
                    No approved requests found.
                  </div>
                )}
              </div>
            </div>

            <div className="payment-form-panel">
              <div className="panel-heading">
                <div>
                  <h2>Payment Details</h2>
                  <p>Enter payment information.</p>
                </div>

                <CreditCard size={21} color="#087d7c" />
              </div>

              {!selectedRequest ? (
                <div className="select-request-placeholder">
                  <div>
                    <Wallet size={30} />
                  </div>

                  <strong>Select an approved request</strong>

                  <p>
                    Choose a request from the list to enter its payment details.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="selected-request-info">
                    <span>Selected Request</span>
                    <strong>{selectedRequest.requestNo}</strong>
                    <small>
                      {selectedRequest.company} · {selectedRequest.department}
                    </small>
                  </div>

                  <div className="form-field">
                    <label style={labelStyle}>
                      Petty Cash Account <span className="required">*</span>
                    </label>
                    <select
                      style={inputStyle}
                      value={selectedAccountId}
                      onChange={(event) =>
                        setSelectedAccountId(event.target.value)
                      }
                      required
                    >
                      <option value="">Select petty cash account</option>
                      {companyAccounts.map((acc) => (
                        <option key={acc.accountId} value={acc.accountId}>
                          {acc.accountName} ({acc.departmentCode}) — Bal: LKR{" "}
                          {formatAmount(acc.currentBalance)}
                        </option>
                      ))}
                    </select>
                    {chosenAccount && (
                      <small className="field-hint">
                        Available balance: LKR{" "}
                        {formatAmount(chosenAccount.currentBalance)}
                      </small>
                    )}
                  </div>

                  <div className="form-field">
                    <label style={labelStyle}>
                      Payee <span className="required">*</span>
                    </label>
                    <input
                      style={inputStyle}
                      value={payee}
                      onChange={(event) => setPayee(event.target.value)}
                      placeholder="Enter payee name"
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label style={labelStyle}>
                      Payment Amount (LKR) <span className="required">*</span>
                    </label>
                    <input
                      style={inputStyle}
                      type="number"
                      min="0.01"
                      step="0.01"
                      max={selectedRequest.amount}
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      required
                    />
                    <small className="field-hint">
                      Approved amount: LKR {formatAmount(selectedRequest.amount)}
                    </small>
                  </div>

                  <div className="form-field">
                    <label style={labelStyle}>
                      Payment Method <span className="required">*</span>
                    </label>
                    <select
                      style={inputStyle}
                      value={paymentMethod}
                      onChange={(event) => setPaymentMethod(event.target.value)}
                      required
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                    </select>
                  </div>

                  {(paymentMethod === "Bank Transfer" ||
                    paymentMethod === "Cheque") && (
                    <div className="form-field">
                      <label style={labelStyle}>
                        Reference Number <span className="required">*</span>
                      </label>
                      <input
                        style={inputStyle}
                        value={referenceNo}
                        onChange={(event) => setReferenceNo(event.target.value)}
                        placeholder="Enter transaction / cheque reference"
                        required
                      />
                    </div>
                  )}

                  <div className="form-field">
                    <label style={labelStyle}>
                      Payment Date <span className="required">*</span>
                    </label>
                    <div className="date-input">
                      <input
                        style={inputStyle}
                        type="date"
                        value={paymentDate}
                        onChange={(event) => setPaymentDate(event.target.value)}
                        required
                      />
                      <CalendarDays size={16} />
                    </div>
                  </div>

                  <div className="form-field">
                    <label style={labelStyle}>Voucher Attachment</label>
                    <label className="voucher-upload">
                      <Upload size={17} />
                      <span>
                        {voucherFile
                          ? voucherFile.name
                          : "Upload voucher (PDF, JPG, PNG)"}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleFileChange}
                        hidden
                      />
                    </label>
                    {voucherFile && (
                      <button
                        type="button"
                        className="remove-file"
                        onClick={() => setVoucherFile(null)}
                      >
                        <X size={14} />
                        Remove attachment
                      </button>
                    )}
                  </div>

                  <div className="form-field">
                    <label style={labelStyle}>Remarks</label>
                    <textarea
                      value={remarks}
                      onChange={(event) => setRemarks(event.target.value)}
                      placeholder="Enter additional remarks..."
                      rows={3}
                    />
                  </div>

                  <div className="payment-total">
                    <span>Payment Total</span>
                    <strong>LKR {formatAmount(Number(amount) || 0)}</strong>
                  </div>

                  <button type="submit" className="confirm-button">
                    <CheckCircle2 size={17} />
                    Review Payment
                  </button>
                </form>
              )}
            </div>
          </section>
        </main>
      </div>

      {isConfirming && selectedRequest && (
        <div className="modal-overlay">
          <div className="confirmation-modal">
            <div className="modal-icon">
              <CheckCircle2 size={27} />
            </div>

            <h2>Confirm Payment</h2>
            <p>Please review the payment details before confirmation.</p>

            <div className="confirmation-details">
              <div>
                <span>Request No.</span>
                <strong>{selectedRequest.requestNo}</strong>
              </div>

              <div>
                <span>Petty Cash Account</span>
                <strong>{chosenAccount?.accountName || "—"}</strong>
              </div>

              <div>
                <span>Payee</span>
                <strong>{payee}</strong>
              </div>

              <div>
                <span>Payment Method</span>
                <strong>{paymentMethod}</strong>
              </div>

              <div>
                <span>Reference No.</span>
                <strong>{referenceNo || "—"}</strong>
              </div>

              <div>
                <span>Payment Date</span>
                <strong>{paymentDate}</strong>
              </div>

              <div className="confirmation-amount">
                <span>Amount</span>
                <strong>LKR {formatAmount(Number(amount) || 0)}</strong>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                disabled={submitting}
                onClick={() => setIsConfirming(false)}
              >
                Go Back
              </button>

              <button
                type="button"
                className="confirm-button"
                disabled={submitting}
                onClick={confirmPayment}
              >
                {submitting ? "Processing..." : "Confirm Payment"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .page-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 24px;
        }

        .page-heading h1 {
          color: #07515b;
          font-size: 28px;
          margin: 0 0 7px;
        }

        .back-button {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 10px 14px;
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 7px;
          color: #087d7c;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
        }

        .payment-summary {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .summary-box {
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
          background: #eaf7f4;
          color: #087d7c;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .summary-box div:last-child {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .summary-box span {
          font-size: 12px;
          color: #82999e;
        }

        .summary-box strong {
          font-size: 19px;
          color: #124c53;
        }

        .payment-layout {
          display: grid;
          grid-template-columns: minmax(280px, 0.9fr) minmax(400px, 1.4fr);
          gap: 18px;
          align-items: start;
        }

        .payment-request-panel,
        .payment-form-panel {
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 11px;
          padding: 20px;
          min-width: 0;
        }

        .panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .panel-heading h2 {
          color: #12454d;
          font-size: 17px;
          margin: 0 0 6px;
        }

        .panel-heading p {
          color: #82999e;
          font-size: 11px;
          margin: 0;
        }

        .record-count {
          padding: 6px 10px;
          background: #eaf7f4;
          color: #087d7c;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
        }

        .request-search {
          height: 40px;
          display: flex;
          align-items: center;
          gap: 9px;
          border: 1px solid #dce8ea;
          border-radius: 7px;
          padding: 0 11px;
          color: #82999e;
          margin-bottom: 14px;
        }

        .request-search input {
          width: 100%;
          border: 0;
          outline: 0;
          color: #17434a;
          font-size: 12px;
        }

        .approved-request-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .approved-request-item {
          width: 100%;
          padding: 14px;
          text-align: left;
          border: 1px solid #e0e9ea;
          border-radius: 8px;
          background: white;
          cursor: pointer;
        }

        .approved-request-item:hover,
        .approved-request-item.selected {
          border-color: #087d7c;
          background: #f0f9f7;
        }

        .request-item-top,
        .request-item-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        }

        .request-item-top strong {
          color: #087d7c;
          font-size: 12px;
        }

        .approved-badge {
          color: #168451;
          background: #e3f5eb;
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 600;
        }

        .request-item-name {
          color: #244e55;
          font-weight: 600;
          font-size: 13px;
          margin-top: 12px;
        }

        .approved-request-item p {
          font-size: 11px;
          color: #82999e;
          margin: 6px 0 12px;
        }

        .request-item-bottom span {
          color: #82999e;
          font-size: 10px;
        }

        .request-item-bottom strong {
          color: #164c53;
          font-size: 12px;
        }

        .empty-requests {
          text-align: center;
          padding: 35px 10px;
          color: #82999e;
          font-size: 12px;
        }

        .select-request-placeholder {
          min-height: 380px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          gap: 12px;
          color: #82999e;
        }

        .select-request-placeholder div {
          width: 65px;
          height: 65px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #eaf7f4;
          color: #087d7c;
        }

        .select-request-placeholder strong {
          color: #174b52;
          font-size: 14px;
        }

        .select-request-placeholder p {
          max-width: 260px;
          font-size: 12px;
          line-height: 1.6;
        }

        .selected-request-info {
          display: flex;
          flex-direction: column;
          gap: 5px;
          padding: 13px;
          border: 1px solid #cce8e1;
          border-radius: 8px;
          background: #eff9f6;
          margin-bottom: 20px;
        }

        .selected-request-info span,
        .selected-request-info small {
          color: #718d91;
          font-size: 11px;
        }

        .selected-request-info strong {
          color: #087d7c;
          font-size: 14px;
        }

        .form-field {
          margin-bottom: 18px;
        }

        .required {
          color: #e34c5b;
        }

        .field-hint {
          display: block;
          color: #82999e;
          font-size: 10px;
          margin-top: 6px;
        }

        .date-input {
          position: relative;
        }

        .date-input input {
          padding-right: 35px;
        }

        .date-input svg {
          position: absolute;
          right: 12px;
          top: 13px;
          color: #82999e;
          pointer-events: none;
        }

        .voucher-upload {
          min-height: 44px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border: 1px dashed #9bd8cf;
          border-radius: 7px;
          background: #eaf7f4;
          color: #087d7c;
          font-size: 12px;
          cursor: pointer;
        }

        .voucher-upload span {
          overflow-wrap: anywhere;
        }

        .remove-file {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 8px;
          background: transparent;
          border: 0;
          color: #d34c53;
          font-size: 11px;
          cursor: pointer;
        }

        textarea {
          width: 100%;
          padding: 12px;
          border: 1px solid #d8e5e7;
          border-radius: 7px;
          font-family: inherit;
          font-size: 12px;
          color: #123f46;
          outline: none;
          resize: vertical;
          box-sizing: border-box;
        }

        .payment-total {
          border-top: 1px solid #e2ebed;
          padding: 17px 0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .payment-total span {
          color: #54747a;
          font-size: 12px;
          font-weight: 600;
        }

        .payment-total strong {
          color: #087d7c;
          font-size: 18px;
        }

        .confirm-button {
          width: 100%;
          min-height: 42px;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          background: #087d7c;
          color: white;
          border: 0;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .confirm-button:hover:not(:disabled) {
          background: #066766;
        }

        .confirm-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(4, 35, 39, 0.48);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
        }

        .confirmation-modal {
          width: 100%;
          max-width: 440px;
          padding: 27px;
          border-radius: 12px;
          background: white;
          box-shadow: 0 15px 45px rgba(0, 0, 0, 0.18);
        }

        .modal-icon {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eaf7f4;
          color: #087d7c;
          border-radius: 50%;
          margin-bottom: 15px;
        }

        .confirmation-modal h2 {
          font-size: 19px;
          color: #12454d;
          margin: 0 0 8px;
        }

        .confirmation-modal > p {
          color: #82999e;
          font-size: 12px;
          margin-bottom: 20px;
        }

        .confirmation-details {
          padding: 15px;
          border-radius: 8px;
          background: #f5f9f9;
        }

        .confirmation-details div {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 8px 0;
          font-size: 11px;
        }

        .confirmation-details span {
          color: #82999e;
        }

        .confirmation-details strong {
          color: #244e55;
          text-align: right;
        }

        .confirmation-details .confirmation-amount {
          border-top: 1px solid #dce8ea;
          margin-top: 6px;
          padding-top: 14px;
        }

        .confirmation-amount strong {
          color: #087d7c;
          font-size: 16px;
        }

        .modal-actions {
          display: flex;
          gap: 10px;
          margin-top: 20px;
        }

        .modal-actions button {
          flex: 1;
        }

        .cancel-button {
          min-height: 42px;
          border: 1px solid #d8e5e7;
          border-radius: 7px;
          background: white;
          color: #54747a;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        @media (max-width: 1000px) {
          .payment-layout {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 650px) {
          .page-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .payment-summary {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
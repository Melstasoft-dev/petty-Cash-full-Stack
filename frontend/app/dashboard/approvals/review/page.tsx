"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Users,
  CheckCircle2,
  Circle,
  FileText,
  X,
  ArrowLeft,
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type RequestDetail = {
  request_id: number;
  company_id: number;
  company_name?: string;
  department_id: number;
  department_code?: string;
  requested_by: number;
  requested_by_name?: string;
  category_id: number;
  category_name?: string;
  request_type: string;
  amount: string | number;
  purpose: string;
  status: string;
  created_at: string;
  entered_by_name?: string;
};

type ApprovalEntry = {
  approval_id: number;
  approver_id: number;
  approver_name?: string;
  action: string;
  reason?: string | null;
  action_at: string;
};

type ReceiptEntry = {
  receipt_id: number;
  file_path: string;
  receipt_label?: string | null;
  uploaded_at: string;
  uploaded_by_name?: string;
};

function formatDateLabel(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatusText(statusUpper: string): string {
  if (statusUpper === "SUPERVISOR_APPROVED") return "Supervisor Approved";
  if (statusUpper === "APPROVED") return "Approved";
  if (statusUpper === "REJECTED") return "Rejected";
  if (statusUpper === "PAID") return "Paid";
  if (statusUpper === "SETTLED") return "Settled";
  return "Pending";
}

export default function RequestApprovalDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryRequestId = searchParams?.get("requestId");
  const legacyRequestParam = searchParams?.get("request");

  const [requestData, setRequestData] = useState<RequestDetail | null>(null);
  const [approvals, setApprovals] = useState<ApprovalEntry[]>([]);
  const [receipts, setReceipts] = useState<ReceiptEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("Approver");
  const [profileRole, setProfileRole] = useState("Request approver");

  const loadRequestForReview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const session = getActiveSession();
      setProfileName(session.fullName || "Approver");
      setProfileRole(session.roleLabel || "Approver");

      let targetId: number | null = null;
      if (queryRequestId && /^\d+$/.test(queryRequestId)) {
        targetId = Number(queryRequestId);
      } else if (legacyRequestParam) {
        const matchDigits = legacyRequestParam.match(/\d+/);
        if (matchDigits) targetId = Number(matchDigits[0]);
      }

      if (!targetId) {
        const listRes = await fetch(`${API_BASE_URL}/api/requests`, {
          headers: getAuthHeaders(session.token),
        });
        const listData = await listRes.json();
        if (!listRes.ok) {
          setError(listData.message || "Failed to load requests.");
          return;
        }
        const candidates: RequestDetail[] = Array.isArray(listData.requests)
          ? listData.requests
          : [];
        const nextSupApproved =
          candidates.find(
            (r) => String(r.status || "").toUpperCase() === "SUPERVISOR_APPROVED"
          ) || candidates[0];

        if (!nextSupApproved) {
          setRequestData(null);
          return;
        }
        targetId = Number(nextSupApproved.request_id);
      }

      const detailRes = await fetch(
        `${API_BASE_URL}/api/requests/${targetId}`,
        {
          headers: getAuthHeaders(session.token),
        }
      );
      const detailData = await detailRes.json();

      if (!detailRes.ok) {
        setError(detailData.message || "Failed to load request details.");
        return;
      }

      setRequestData(detailData.request || null);
      setApprovals(detailData.approvals || []);
      setReceipts(detailData.receipts || []);
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, [queryRequestId, legacyRequestParam]);

  useEffect(() => {
    loadRequestForReview();
  }, [loadRequestForReview]);

  const statusUpper = String(requestData?.status || "PENDING").toUpperCase();
  const canFinalDecide = statusUpper === "SUPERVISOR_APPROVED" && !submitting;

  const handleDecision = async (decision: "APPROVE" | "REJECT") => {
    if (!requestData) return;

    if (decision === "REJECT" && !reason.trim()) {
      setError("Please enter a reason before rejecting this request.");
      return;
    }

    setError("");
    setFeedback("");
    setSubmitting(true);

    try {
      const { token } = getActiveSession();
      const res = await fetch(
        `${API_BASE_URL}/api/requests/${requestData.request_id}/decision`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(token),
          },
          body: JSON.stringify({
            decision,
            reason: reason.trim() || undefined,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to record approval decision.");
        return;
      }

      setReason("");
      setFeedback(
        decision === "APPROVE"
          ? "Request approved and forwarded to Finance for payment."
          : "Request rejected."
      );
      await loadRequestForReview();
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  };

  const isIOU = String(requestData?.request_type || "").toUpperCase() === "IOU";
  const requestNo = requestData
    ? `${isIOU ? "IOU" : "PCR"}-${String(requestData.request_id).padStart(
        4,
        "0"
      )}`
    : "—";

  const supervisorApproval = approvals.find(
    (a) => String(a.action || "").toUpperCase() === "SUPERVISOR_APPROVED"
  );
  const finalApproval = approvals.find((a) =>
    ["APPROVED", "REJECTED"].includes(String(a.action || "").toUpperCase())
  );

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Request Approval Details"
        onNavigate={(page: string) => navigate(router, page)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search"
            />
          </div>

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

        <main className="dashboard-content">
          <div className="approval-page">
            <header className="page-header">
              <div>
                <h1>Request Approval Details</h1>
              </div>

              <button
                type="button"
                className="view-button"
                onClick={() => router.push("/dashboard/approvals")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <ArrowLeft size={15} />
                Back to Approval Dashboard
              </button>
            </header>

            {feedback && (
              <p
                style={{
                  color: "#07846d",
                  fontSize: "13px",
                  fontWeight: 600,
                  marginBottom: "12px",
                }}
              >
                {feedback}
              </p>
            )}

            {loading ? (
              <section className="approval-card">
                <p>Loading request details...</p>
              </section>
            ) : !requestData ? (
              <section className="approval-card">
                <p>No request selected or available for review.</p>
              </section>
            ) : (
              <div className="approval-grid">
                <div className="left-column">
                  <section className="approval-card request-card">
                    <div className="request-heading">
                      <strong>{requestNo}</strong>

                      <span
                        className={`status-badge ${
                          statusUpper === "APPROVED" ||
                          statusUpper === "PAID" ||
                          statusUpper === "SETTLED"
                            ? "approved"
                            : statusUpper === "REJECTED"
                            ? "rejected"
                            : "pending"
                        }`}
                      >
                        {formatStatusText(statusUpper)}
                      </span>
                    </div>

                    <div className="details-grid">
                      <div>
                        <label>Type</label>
                        <p>{isIOU ? "IOU" : "Expense"}</p>
                      </div>

                      <div>
                        <label>Category</label>
                        <p>
                          {requestData.category_name ||
                            `Category #${requestData.category_id}`}
                        </p>
                      </div>

                      <div>
                        <label>Department</label>
                        <p>
                          {requestData.department_code ||
                            `Dept #${requestData.department_id}`}
                        </p>
                      </div>

                      <div>
                        <label>Requested by</label>
                        <p>
                          {requestData.requested_by_name ||
                            `User #${requestData.requested_by}`}
                        </p>
                      </div>

                      <div>
                        <label>Amount</label>
                        <p>
                          Rs.{" "}
                          {Number(requestData.amount || 0).toLocaleString(
                            "en-US",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }
                          )}
                        </p>
                      </div>

                      <div>
                        <label>Submitted on</label>
                        <p>{formatDateLabel(requestData.created_at)}</p>
                      </div>

                      <div style={{ gridColumn: "1 / -1" }}>
                        <label>Purpose</label>
                        <p>{requestData.purpose}</p>
                      </div>
                    </div>
                  </section>

                  <section className="approval-card attachments-card">
                    <h2>Attachments</h2>

                    {receipts.length === 0 ? (
                      <p style={{ color: "#82969c", fontSize: "13px" }}>
                        No attachments uploaded for this request.
                      </p>
                    ) : (
                      <div className="attachment-table">
                        <div className="attachment-row attachment-header">
                          <span>File</span>
                          <span>Label</span>
                          <span>Uploaded</span>
                          <span></span>
                        </div>

                        {receipts.map((file) => {
                          const displayName =
                            file.receipt_label || file.file_path;
                          return (
                            <div
                              className="attachment-row"
                              key={file.receipt_id}
                            >
                              <span className="file-name">
                                <FileText size={15} />
                                {displayName}
                              </span>

                              <span>
                                {file.uploaded_by_name || "Attachment"}
                              </span>
                              <span>{formatDateLabel(file.uploaded_at)}</span>

                              <button
                                type="button"
                                className="view-button"
                                onClick={() => setSelectedFile(displayName)}
                              >
                                View
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="approval-card financial-card">
                    <h2>Supervisor review</h2>

                    <p>
                      {supervisorApproval
                        ? `Approved by ${
                            supervisorApproval.approver_name || "Supervisor"
                          } on ${formatDateLabel(supervisorApproval.action_at)}${
                            supervisorApproval.reason
                              ? ` — "${supervisorApproval.reason}"`
                              : "."
                          }`
                        : "Awaiting supervisor approval."}
                    </p>
                  </section>
                </div>

                <div className="right-column">
                  <section className="approval-card decision-card">
                    <h2>Your decision</h2>

                    <label htmlFor="reason">
                      Reason (required when rejecting)
                    </label>

                    <textarea
                      id="reason"
                      placeholder="Enter the reason for your decision"
                      value={reason}
                      onChange={(e) => {
                        setReason(e.target.value);
                        setError("");
                      }}
                    />

                    {error && <p className="error-message">{error}</p>}

                    <div className="decision-actions">
                      <button
                        type="button"
                        className="approve-button"
                        onClick={() => handleDecision("APPROVE")}
                        disabled={!canFinalDecide}
                      >
                        <CheckCircle2 size={16} />
                        {submitting ? "Saving..." : "Approve"}
                      </button>

                      <button
                        type="button"
                        className="reject-button"
                        onClick={() => handleDecision("REJECT")}
                        disabled={!canFinalDecide}
                      >
                        <X size={16} />
                        {submitting ? "Saving..." : "Reject"}
                      </button>
                    </div>
                  </section>

                  <section className="approval-card history-card">
                    <h2>Request history</h2>

                    <div className="timeline">
                      <div className="timeline-item completed">
                        <CheckCircle2 size={18} />

                        <div>
                          <strong>Submitted</strong>
                          <p>
                            {requestData.entered_by_name ||
                              requestData.requested_by_name ||
                              "User"}
                            , {formatDateLabel(requestData.created_at)}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`timeline-item ${
                          supervisorApproval ? "completed" : "current"
                        }`}
                      >
                        {supervisorApproval ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <Circle size={18} />
                        )}

                        <div>
                          <strong>Supervisor approval</strong>
                          <p>
                            {supervisorApproval
                              ? `${
                                  supervisorApproval.approver_name ||
                                  "Supervisor"
                                }, ${formatDateLabel(
                                  supervisorApproval.action_at
                                )}`
                              : "Pending supervisor"}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`timeline-item ${
                          statusUpper === "SUPERVISOR_APPROVED"
                            ? "current"
                            : finalApproval ||
                              ["APPROVED", "PAID", "SETTLED"].includes(
                                statusUpper
                              )
                            ? "completed"
                            : ""
                        }`}
                      >
                        {finalApproval ||
                        ["APPROVED", "PAID", "SETTLED"].includes(
                          statusUpper
                        ) ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <Circle size={18} />
                        )}

                        <div>
                          <strong>
                            {statusUpper === "SUPERVISOR_APPROVED"
                              ? "Waiting for final approval"
                              : formatStatusText(statusUpper)}
                          </strong>

                          <p>
                            {finalApproval
                              ? `${
                                  finalApproval.approver_name || "Approver"
                                }, ${formatDateLabel(finalApproval.action_at)}`
                              : statusUpper === "SUPERVISOR_APPROVED"
                              ? "Assigned to Approver"
                              : "Not yet at final approval stage"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {selectedFile && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedFile(null)}
        >
          <div className="file-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <h2>Attachment</h2>

              <button type="button" onClick={() => setSelectedFile(null)}>
                <X size={18} />
              </button>
            </div>

            <FileText size={30} />

            <p>{selectedFile}</p>

            <span>
              Attachment preview will be available when the actual file is
              connected.
            </span>
          </div>
        </div>
      )}

      <style jsx>{`
        .approval-page {
          width: 100%;
          min-width: 0;
          color: #173e49;
        }

        .page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 20px;
        }

        .page-header h1 {
          margin: 0 0 6px;
          font-size: 26px;
          font-weight: 700;
          color: #005461;
        }

        .approval-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(280px, 0.85fr);
          gap: 20px;
          width: 100%;
        }

        .left-column,
        .right-column {
          display: flex;
          flex-direction: column;
          gap: 16px;
          min-width: 0;
        }

        .approval-card {
          padding: 20px;
          border: 1px solid #dce8e9;
          border-radius: 14px;
          background: #ffffff;
        }

        .approval-card h2 {
          margin: 0 0 18px;
          font-size: 17px;
          font-weight: 700;
          color: #005461;
        }

        .request-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 22px;
          font-size: 15px;
        }

        .status-badge {
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }

        .pending {
          background: #fff0d5;
          color: #a96b00;
        }

        .approved {
          background: #dff5ed;
          color: #07846d;
        }

        .rejected {
          background: #ffe5e5;
          color: #c73535;
        }

        .details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px 28px;
        }

        .details-grid label,
        .decision-card label {
          display: block;
          margin-bottom: 6px;
          color: #82969c;
          font-size: 13px;
        }

        .details-grid p {
          margin: 0;
          color: #173e49;
          font-size: 14px;
          line-height: 1.5;
        }

        .attachment-table {
          width: 100%;
          overflow-x: auto;
        }

        .attachment-row {
          display: grid;
          grid-template-columns: 1.3fr 0.7fr 0.9fr auto;
          align-items: center;
          gap: 12px;
          min-height: 52px;
          padding: 8px 10px;
          border-bottom: 1px solid #edf1f1;
          font-size: 13px;
          color: #47636b;
        }

        .attachment-header {
          color: #82969c;
          font-size: 12px;
        }

        .file-name {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .view-button {
          height: 34px;
          min-width: 62px;
          padding: 0 12px;
          border: 1px solid #087d7c;
          border-radius: 7px;
          background: white;
          color: #087d7c;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .view-button:hover {
          background: #eaf7f5;
        }

        .financial-card p {
          margin: 0;
          color: #47636b;
          font-size: 13px;
          line-height: 1.6;
        }

        .decision-card textarea {
          width: 100%;
          min-height: 90px;
          resize: vertical;
          padding: 12px;
          border: 1px solid #8ccac5;
          border-radius: 8px;
          outline: none;
          font-family: inherit;
          font-size: 13px;
          color: #173e49;
        }

        .decision-card textarea:focus {
          border-color: #087d7c;
          box-shadow: 0 0 0 3px rgba(8, 125, 124, 0.08);
        }

        .error-message {
          margin: 8px 0 0;
          color: #c73535;
          font-size: 12px;
        }

        .decision-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 16px;
        }

        .approve-button,
        .reject-button {
          height: 40px;
          min-width: 110px;
          padding: 0 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: 0.2s ease;
        }

        .approve-button {
          border: 1px solid #005b68;
          background: #005b68;
          color: white;
        }

        .approve-button:hover:not(:disabled) {
          background: #087d7c;
        }

        .reject-button {
          border: 1px solid #e14c4c;
          background: white;
          color: #d63c3c;
        }

        .reject-button:hover:not(:disabled) {
          background: #fff1f1;
        }

        .approve-button:disabled,
        .reject-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .timeline {
          display: flex;
          flex-direction: column;
          gap: 22px;
        }

        .timeline-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          color: #82969c;
        }

        .timeline-item.completed {
          color: #159e91;
        }

        .timeline-item.current {
          color: #005b68;
        }

        .timeline-item strong {
          display: block;
          color: #294d55;
          font-size: 13px;
          font-weight: 600;
        }

        .timeline-item p {
          margin: 5px 0 0;
          color: #82969c;
          font-size: 12px;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(10, 35, 40, 0.4);
        }

        .file-modal {
          width: 100%;
          max-width: 400px;
          padding: 24px;
          border: 1px solid #dce8e9;
          border-radius: 12px;
          background: white;
          text-align: center;
          color: #173e49;
        }

        .modal-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 22px;
        }

        .modal-heading h2 {
          margin: 0;
          font-size: 17px;
        }

        .modal-heading button {
          display: grid;
          place-items: center;
          border: 0;
          background: transparent;
          color: #47636b;
          cursor: pointer;
        }

        .file-modal p {
          font-size: 14px;
          font-weight: 600;
        }

        .file-modal span {
          color: #82969c;
          font-size: 12px;
        }

        @media (max-width: 900px) {
          .approval-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .page-header h1 {
            font-size: 21px;
          }

          .approval-card {
            padding: 15px;
          }

          .details-grid {
            grid-template-columns: 1fr 1fr;
            gap: 16px;
          }

          .attachment-row {
            grid-template-columns: 1.2fr 0.7fr auto;
            font-size: 11px;
          }

          .attachment-row span:nth-child(3) {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Search, Users, Check, FileText, ArrowLeft } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type RequestDetailData = {
  request_id: number;
  company_id: number;
  department_id: number;
  requested_by: number;
  category_id: number;
  user_id: number;
  request_type: string;
  amount: string | number;
  purpose: string;
  status: string;
  created_at: string;
  company_name?: string;
  company_code?: string;
  department_code?: string;
  category_name?: string;
  requested_by_name?: string;
  entered_by_name?: string;
};

type ApprovalRow = {
  approval_id: number;
  request_id: number;
  approver_id: number;
  approver_name?: string;
  action: string;
  reason?: string | null;
  action_at: string;
};

type ReceiptRow = {
  receipt_id: number;
  request_id: number;
  uploaded_by: number;
  uploaded_by_name?: string;
  file_path: string;
  receipt_label?: string | null;
  remarks?: string | null;
  uploaded_at: string;
};

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toISOString().replace("T", " ").slice(0, 16);
}

function formatStatusLabel(statusUpper: string): string {
  if (statusUpper === "SUPERVISOR_APPROVED") return "Supervisor Approved";
  return (
    statusUpper.charAt(0).toUpperCase() + statusUpper.slice(1).toLowerCase()
  );
}

export default function RequestDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const requestId = params?.id;

  const [requestData, setRequestData] = useState<RequestDetailData | null>(null);
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [reason, setReason] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  const normalizedRole = profileRole.trim().toLowerCase();
  const isSupervisor =
    normalizedRole === "supervisor" || normalizedRole === "department supervisor";

  const statusUpper = String(requestData?.status || "PENDING").toUpperCase();

  // Only Supervisor approves/rejects PENDING requests here; final approval happens in the Approver section
  const canSupervisorApprove = isSupervisor && statusUpper === "PENDING";

  const loadDetails = useCallback(async () => {
    if (!requestId) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const session = getActiveSession();
      setProfileName(session.fullName);
      setProfileRole(session.roleLabel);

      const res = await fetch(`${API_BASE_URL}/api/requests/${requestId}`, {
        headers: getAuthHeaders(session.token),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to load request details.");
        return;
      }

      setRequestData(data.request || null);
      setApprovals(data.approvals || []);
      setReceipts(data.receipts || []);
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  async function handleDecision(decision: "APPROVE" | "REJECT") {
    if (!requestId || !canSupervisorApprove) return;
    setErrorMsg("");
    setSubmittingDecision(true);
    try {
      const { token } = getActiveSession();
      const res = await fetch(
        `${API_BASE_URL}/api/requests/${requestId}/decision`,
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
        setErrorMsg(data.message || "Failed to record decision.");
        return;
      }

      setReason("");
      await loadDetails();
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setSubmittingDecision(false);
    }
  }

  const isIOU = String(requestData?.request_type || "").toUpperCase() === "IOU";
  const requestNo = requestData
    ? `${isIOU ? "IOU" : "PC"}-${String(requestData.request_id).padStart(
        4,
        "0"
      )}`
    : "—";

  const statusLabel = formatStatusLabel(statusUpper);

  const supervisorDone = [
    "SUPERVISOR_APPROVED",
    "APPROVED",
    "PAID",
    "SETTLED",
  ].includes(statusUpper);
  const finalApprovedDone = ["APPROVED", "PAID", "SETTLED"].includes(
    statusUpper
  );
  const paidDone = ["PAID", "SETTLED"].includes(statusUpper);

  const timeline = [
    {
      step: "1",
      title: "Submitted",
      description: requestData
        ? `${formatDateTime(requestData.created_at)} · Entered by ${
            requestData.entered_by_name || "User"
          }`
        : "—",
      status: "completed",
    },
    {
      step: "2",
      title: "Supervisor Approval",
      description: supervisorDone
        ? `Approved by ${
            approvals.find((a) => a.action === "SUPERVISOR_APPROVED")
              ?.approver_name ||
            approvals[0]?.approver_name ||
            "Supervisor"
          }`
        : statusUpper === "PENDING"
        ? "Awaiting department supervisor"
        : statusUpper === "REJECTED"
        ? "Rejected"
        : "Pending",
      status: supervisorDone
        ? "completed"
        : statusUpper === "PENDING"
        ? "current"
        : "waiting",
    },
    {
      step: "3",
      title: "Final Approval",
      description: finalApprovedDone
        ? "Completed in Approver section"
        : statusUpper === "SUPERVISOR_APPROVED"
        ? "Pending in Approver section"
        : "Not completed",
      status: finalApprovedDone
        ? "completed"
        : statusUpper === "SUPERVISOR_APPROVED"
        ? "current"
        : "waiting",
    },
    {
      step: "4",
      title: "Payment",
      description: paidDone ? "Completed" : "Not completed",
      status: paidDone ? "completed" : "waiting",
    },
  ];

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Requests"
        onNavigate={(page: string) => navigate(router, page)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input type="search" placeholder="Search anything..." />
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

        <main className="dashboard-content request-details-page">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <h1>Requests / {requestNo}</h1>
            <button
              type="button"
              className="request-view-button"
              onClick={() => router.push("/dashboard/requests")}
            >
              <ArrowLeft size={15} />
              Back to Requests
            </button>
          </div>

          {errorMsg && (
            <p
              style={{
                color: "#e04b4b",
                fontSize: "12px",
                marginBottom: "12px",
              }}
            >
              {errorMsg}
            </p>
          )}

          {loading ? (
            <section className="dashboard-panel request-details-card">
              <p>Loading request details...</p>
            </section>
          ) : !requestData ? (
            <section className="dashboard-panel request-details-card">
              <p>Request not found.</p>
            </section>
          ) : (
            <section className="dashboard-panel request-details-card">
              <div className="request-card-heading">
                <h2>Request Details</h2>
                <span
                  className={`request-status ${statusUpper
                    .toLowerCase()
                    .replace(/_/g, "-")}`}
                >
                  {statusLabel}
                </span>
              </div>

              <div className="request-info-grid">
                <div>
                  <label>Request No.</label>
                  <strong>{requestNo}</strong>
                </div>
                <div>
                  <label>Request Type</label>
                  <strong>{isIOU ? "IOU" : "Petty Cash"}</strong>
                </div>
                <div>
                  <label>Request By</label>
                  <strong>
                    {requestData.requested_by_name ||
                      `User #${requestData.requested_by}`}
                  </strong>
                </div>
                <div>
                  <label>Category</label>
                  <strong>
                    {requestData.category_name ||
                      `Category #${requestData.category_id}`}
                  </strong>
                </div>
                <div>
                  <label>Amount</label>
                  <strong>
                    Rs.{" "}
                    {Number(requestData.amount || 0).toLocaleString("en-LK", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                </div>
                <div>
                  <label>Department / Company</label>
                  <strong>
                    {requestData.department_code || ""}
                    {requestData.company_name
                      ? ` · ${requestData.company_name}`
                      : ""}
                  </strong>
                </div>
              </div>

              <div className="request-purpose">
                <label>Purpose</label>
                <p>{requestData.purpose}</p>
              </div>

              {canSupervisorApprove && (
                <div
                  style={{
                    marginTop: "20px",
                    padding: "16px",
                    border: "1px solid #dce8ea",
                    borderRadius: "8px",
                    background: "#f9fcfc",
                  }}
                >
                  <label
                    htmlFor="approvalReasonInput"
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#173e45",
                      marginBottom: "8px",
                    }}
                  >
                    Supervisor Review Note (optional)
                  </label>
                  <input
                    id="approvalReasonInput"
                    type="text"
                    placeholder="Enter reason or remarks..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    style={{
                      width: "100%",
                      height: "38px",
                      border: "1px solid #d8e5e7",
                      borderRadius: "6px",
                      padding: "0 10px",
                      fontSize: "12px",
                      marginBottom: "12px",
                      boxSizing: "border-box",
                    }}
                  />
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      type="button"
                      disabled={submittingDecision}
                      onClick={() => handleDecision("APPROVE")}
                      style={{
                        height: "36px",
                        padding: "0 16px",
                        border: 0,
                        borderRadius: "6px",
                        background: "#19976d",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {submittingDecision
                        ? "Processing..."
                        : "Approve (Supervisor)"}
                    </button>
                    <button
                      type="button"
                      disabled={submittingDecision}
                      onClick={() => handleDecision("REJECT")}
                      style={{
                        height: "36px",
                        padding: "0 16px",
                        border: 0,
                        borderRadius: "6px",
                        background: "#dc5a56",
                        color: "#fff",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {submittingDecision ? "Processing..." : "Reject Request"}
                    </button>
                  </div>
                </div>
              )}

              <div className="request-details-grid">
                <section className="approval-section">
                  <h3>Approval timeline</h3>

                  <div className="approval-timeline">
                    {timeline.map((item) => (
                      <div className="timeline-item" key={item.step}>
                        <div className={`timeline-marker ${item.status}`}>
                          {item.status === "completed" ? (
                            <Check size={17} />
                          ) : (
                            item.step
                          )}
                        </div>

                        <div className="timeline-content">
                          <strong>{item.title}</strong>
                          <span>{item.description}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="request-side-panel">
                  <div className="attachment-section">
                    <h3>Attachments</h3>
                    {receipts.length === 0 ? (
                      <p style={{ fontSize: "12px", color: "#82999e" }}>
                        No attachments recorded.
                      </p>
                    ) : (
                      receipts.map((rec) => (
                        <div className="attachment-file" key={rec.receipt_id}>
                          <FileText size={19} />
                          <div>
                            <strong>
                              {rec.receipt_label || rec.file_path}
                            </strong>
                            <span>
                              Uploaded by {rec.uploaded_by_name || "User"} ·{" "}
                              {formatDateTime(rec.uploaded_at)}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="request-history">
                    <h3>Request history</h3>
                    <p>
                      Entered by {requestData.entered_by_name || "User"} for{" "}
                      {requestData.requested_by_name || "User"} on{" "}
                      {formatDateTime(requestData.created_at)}
                    </p>
                    {approvals.map((a) => (
                      <p key={a.approval_id}>
                        {a.action} by {a.approver_name || "Approver"} on{" "}
                        {formatDateTime(a.action_at)}
                        {a.reason ? ` — "${a.reason}"` : ""}
                      </p>
                    ))}
                  </div>
                </section>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
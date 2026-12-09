
"use client";

import { useState } from "react";
import {
  Search,
  Users,
  CheckCircle2,
  Circle,
  FileText,
  X,
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";

type Attachment = {
  name: string;
  type: string;
  uploaded: string;
};

const attachments: Attachment[] = [
  {
    name: "Invoice-0412.pdf",
    type: "Invoice",
    uploaded: "25 Oct 2026",
  },
  {
    name: "Receipt-photo.jpg",
    type: "Receipt",
    uploaded: "25 Oct 2026",
  },
];

export default function RequestApprovalDetailsPage() {
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState("Pending approval");
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const handleApprove = () => {
    setError("");
    setStatus("Approved");
    alert("Request approved successfully.");
  };

  const handleReject = () => {
    if (!reason.trim()) {
      setError("Please enter a reason before rejecting this request.");
      return;
    }

    setError("");
    setStatus("Rejected");
    alert("Request rejected successfully.");
  };

  return (
    <div className="admin-layout">
      {/* Sidebar */}
      <Sidebar activePage="Requests" />

      <div className="admin-main">
        {/* Common top header */}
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
              <p className="profile-name">Admin User</p>
              <p className="profile-role">System administrator</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="dashboard-content">
          <div className="approval-page">
            <header className="page-header">
              <div>
                <h1>Request Approval Details</h1>
                
              </div>
            </header>

            <div className="approval-grid">
              {/* Left column */}
              <div className="left-column">
                <section className="approval-card request-card">
                  <div className="request-heading">
                    <strong>PCR-2026-0412</strong>

                    <span
                      className={`status-badge ${
                        status === "Approved"
                          ? "approved"
                          : status === "Rejected"
                          ? "rejected"
                          : "pending"
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="details-grid">
                    <div>
                      <label>Type</label>
                      <p>Expense</p>
                    </div>

                    <div>
                      <label>Category</label>
                      <p>Stationery</p>
                    </div>

                    <div>
                      <label>Department</label>
                      <p>IT</p>
                    </div>

                    <div>
                      <label>Requested by</label>
                      <p>Nimal Perera</p>
                    </div>

                    <div>
                      <label>Amount</label>
                      <p>Rs. 4,850.00</p>
                    </div>

                    <div>
                      <label>Submitted on</label>
                      <p>25 Oct 2026</p>
                    </div>

                    <div>
                      <label>Purpose</label>
                      <p>Printer paper and toner for the IT Office</p>
                    </div>

                    <div>
                      <label>Payment method</label>
                      <p>Cash</p>
                    </div>
                  </div>
                </section>

                {/* Attachments */}
                <section className="approval-card attachments-card">
                  <h2>Attachments</h2>

                  <div className="attachment-table">
                    <div className="attachment-row attachment-header">
                      <span>File</span>
                      <span>Type</span>
                      <span>Uploaded</span>
                      <span></span>
                    </div>

                    {attachments.map((file) => (
                      <div className="attachment-row" key={file.name}>
                        <span className="file-name">
                          <FileText size={15} />
                          {file.name}
                        </span>

                        <span>{file.type}</span>
                        <span>{file.uploaded}</span>

                        <button
                          type="button"
                          className="view-button"
                          onClick={() => setSelectedFile(file.name)}
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Financial review */}
                <section className="approval-card financial-card">
                  <h2>Financial review</h2>

                  <p>
                    Details checked and attachments verified. Forwarded for
                    approval on 26 Oct 2026.
                  </p>
                </section>
              </div>

              {/* Right column */}
              <div className="right-column">
                {/* Decision */}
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

                  {error && (
                    <p className="error-message">{error}</p>
                  )}

                  <div className="decision-actions">
                    <button
                      type="button"
                      className="approve-button"
                      onClick={handleApprove}
                      disabled={status !== "Pending approval"}
                    >
                      <CheckCircle2 size={16} />
                      Approve
                    </button>

                    <button
                      type="button"
                      className="reject-button"
                      onClick={handleReject}
                      disabled={status !== "Pending approval"}
                    >
                      <X size={16} />
                      Reject
                    </button>
                  </div>
                </section>

                {/* Request history */}
                <section className="approval-card history-card">
                  <h2>Request history</h2>

                  <div className="timeline">
                    <div className="timeline-item completed">
                      <CheckCircle2 size={18} />

                      <div>
                        <strong>Submitted</strong>
                        <p>Nimal Perera, 25 Oct 2026</p>
                      </div>
                    </div>

                    <div className="timeline-item completed">
                      <CheckCircle2 size={18} />

                      <div>
                        <strong>Reviewed and forwarded</strong>
                        <p>Financial User, 26 Oct 2026</p>
                      </div>
                    </div>

                    <div
                      className={`timeline-item ${
                        status === "Pending approval"
                          ? "current"
                          : "completed"
                      }`}
                    >
                      {status === "Pending approval" ? (
                        <Circle size={18} />
                      ) : (
                        <CheckCircle2 size={18} />
                      )}

                      <div>
                        <strong>
                          {status === "Pending approval"
                            ? "Waiting for approval"
                            : status}
                        </strong>

                        <p>
                          {status === "Pending approval"
                            ? "Assigned to you"
                            : "Decision recorded"}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Attachment popup */}
      {selectedFile && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedFile(null)}
        >
          <div
            className="file-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <h2>Attachment</h2>

              <button
                type="button"
                onClick={() => setSelectedFile(null)}
              >
                <X size={18} />
              </button>
            </div>

            <FileText size={30} />

            <p>{selectedFile}</p>

            <span>
              Attachment preview will be available when the actual file
              is connected.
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

        .page-header p {
          margin: 0;
          color: #82969c;
          font-size: 14px;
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

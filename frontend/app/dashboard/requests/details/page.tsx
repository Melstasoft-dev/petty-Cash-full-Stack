
"use client";

import {
  Search,
  Users,
  Check,
  Paperclip,
  FileText,
  Clock,
  CheckCircle2,
} from "lucide-react";
import Sidebar from "../../../components/Sidebar";

const request = {
  id: "PC-2026-005",
  type: "Petty Cash",
  amount: "Rs. 5,000",
  date: "2026-10-25",
  purpose: "Field visit transport and fuel",
  status: "Pending",
  attachment: "receipt_fuel.jpg",
  fileSize: "2.4 MB",
  uploadedBy: "Amaya",
};

const timeline = [
  {
    step: "1",
    title: "Submitted",
    description: "2026-10-25 09:42",
    status: "completed",
  },
  {
    step: "2",
    title: "Under review",
    description: "Awaiting approver",
    status: "current",
  },
  {
    step: "3",
    title: "Approved",
    description: "Not completed",
    status: "waiting",
  },
  {
    step: "4",
    title: "Paid",
    description: "Not completed",
    status: "waiting",
  },
];

export default function RequestDetailsPage() {
  return (
    <div className="admin-layout">
      <Sidebar activePage="Requests" />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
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

        <main className="dashboard-content request-details-page">
          <h1>My Requests / Request Details</h1>

          <section className="dashboard-panel request-details-card">
            <div className="request-card-heading">
              <h2>Request Details</h2>
              <span className="request-status pending">
                {request.status}
              </span>
            </div>

            <div className="request-info-grid">
              <div>
                <label>Request No.</label>
                <strong>{request.id}</strong>
              </div>
              <div>
                <label>Request Type</label>
                <strong>{request.type}</strong>
              </div>
              <div>
                <label>Amount</label>
                <strong>{request.amount}</strong>
              </div>
              <div>
                <label>Request Date</label>
                <strong>{request.date}</strong>
              </div>
            </div>

            <div className="request-purpose">
              <label>Purpose</label>
              <p>{request.purpose}</p>
            </div>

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

                  <div className="attachment-file">
                    <FileText size={19} />
                    <div>
                      <strong>{request.attachment}</strong>
                      <span>
                        {request.fileSize} · Uploaded by {request.uploadedBy}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="request-history">
                  <h3>Request history</h3>

                  <p>Request submitted by Amaya Perera</p>
                  <span>Waiting for approval.</span>
                </div>
              </section>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

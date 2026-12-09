"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import { Search, Users, Download } from "lucide-react";

import Sidebar from "@/app/components/Sidebar";

const logEntries = [
  {
    dateTime: "27 Oct 2026, 10:42",
    user: "Financial User",
    role: "Financial User",
    action: "Paid",
    record: "PAY-0231",
    details: "Amount Rs. 2,100.00",
  },
  {
    dateTime: "27 Oct 2026, 10:15",
    user: "Approver",
    role: "Approver",
    action: "Approved",
    record: "PCR-2026-0390",
    details: "Reason: within budget",
  },
  {
    dateTime: "26 Oct 2026, 16:30",
    user: "Financial User",
    role: "Financial User",
    action: "Forwarded",
    record: "PCR-2026-0390",
    details: "Sent to approver",
  },
  {
    dateTime: "26 Oct 2026, 14:05",
    user: "Nimal Perera",
    role: "Company User",
    action: "Submitted",
    record: "PCR-2026-0390",
    details: "Expense, Rs. 2,100.00",
  },
  {
    dateTime: "26 Oct 2026, 11:20",
    user: "Admin",
    role: "Admin",
    action: "Updated",
    record: "Settings",
    details: "Voucher format changed",
  },
  {
    dateTime: "25 Oct 2026, 15:48",
    user: "Financial User",
    role: "Financial User",
    action: "Verified",
    record: "IOU-0055",
    details: "Cash returned Rs. 1,650.00",
  },
  {
    dateTime: "25 Oct 2026, 09:12",
    user: "Admin",
    role: "Admin",
    action: "Created",
    record: "User",
    details: "New Company User",
  },
];

export default function AuditLogViewerPage() {
  const router = useRouter();
  const [globalSearch, setGlobalSearch] = useState("");
  const [recordQuery, setRecordQuery] = useState("");
  const [userFilter, setUserFilter] = useState("All users");
  const [actionFilter, setActionFilter] = useState("All actions");
  const [dateFilter, setDateFilter] = useState("Last 7 days");

  const handleNavigate = (page: string) => {
    navigate(router, page);
  };

  const filteredLogs = logEntries.filter((entry) => {
    const matchesRecord = entry.record
      .toLowerCase()
      .includes(recordQuery.toLowerCase());
    const matchesUser =
      userFilter === "All users" || entry.user === userFilter;
    const matchesAction =
      actionFilter === "All actions" || entry.action === actionFilter;
    return matchesRecord && matchesUser && matchesAction;
  });

  return (
    <div className="admin-layout">
      <Sidebar activePage="Audit Logs" onNavigate={handleNavigate} />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand"></div>

          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              value={globalSearch}
              onChange={(event) => setGlobalSearch(event.target.value)}
              aria-label="Search"
            />
          </label>

          <div className="admin-profile">
            <div className="profile-avatar">
              <Users size={17} />
            </div>

            <div>
              <p className="profile-name">Auditor</p>
              <p className="profile-role">Audit & Compliance</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="audit-title-bar">
            <div>
              <h1>Audit Log Viewer</h1>
              <p className="dashboard-subtitle">
                Who did what, when, and to which record. Read-only.
              </p>
            </div>

            <div className="audit-title-actions">
              <span className="audit-readonly-badge">Read-only</span>
              <button type="button" className="audit-btn-ghost">
                <Download size={15} />
                Export
              </button>
            </div>
          </div>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <h2>Activity log</h2>
            </div>

            <div className="audit-filters-4">
              <input
                type="text"
                className="audit-input"
                placeholder="Search by record number"
                value={recordQuery}
                onChange={(e) => setRecordQuery(e.target.value)}
              />

              <select
                className="audit-select"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
              >
                <option>All users</option>
                <option>Financial User</option>
                <option>Approver</option>
                <option>Nimal Perera</option>
                <option>Admin</option>
              </select>

              <select
                className="audit-select"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
              >
                <option>All actions</option>
                <option>Paid</option>
                <option>Approved</option>
                <option>Forwarded</option>
                <option>Submitted</option>
                <option>Updated</option>
                <option>Verified</option>
                <option>Created</option>
              </select>

              <select
                className="audit-select"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <option>Last 7 days</option>
                <option>Last 30 days</option>
                <option>This month</option>
              </select>
            </div>

            <div className="audit-table-wrap">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Date and time</th>
                    <th>User</th>
                    <th>Role</th>
                    <th>Action</th>
                    <th>Record</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((row, idx) => (
                    <tr key={`${row.record}-${idx}`}>
                      <td>{row.dateTime}</td>
                      <td>{row.user}</td>
                      <td>{row.role}</td>
                      <td>{row.action}</td>
                      <td>
                        <b>{row.record}</b>
                      </td>
                      <td>{row.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="audit-footer-note">
              Showing 1 to {filteredLogs.length} of 312 entries
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
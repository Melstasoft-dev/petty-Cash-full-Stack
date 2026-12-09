
"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, Users, Download } from "lucide-react";
import Sidebar from "../../../components/Sidebar";

type Decision = "Approved" | "Rejected";

type ApprovalRecord = {
  requestNo: string;
  requestedBy: string;
  type: string;
  amount: number;
  decision: Decision;
  decidedBy: string;
  date: string;
  reason: string;
};

const approvalRecords: ApprovalRecord[] = [
  {
    requestNo: "PCR-2026-0390",
    requestedBy: "Nimal Perera",
    type: "Expense",
    amount: 2100,
    decision: "Approved",
    decidedBy: "Approver",
    date: "2026-10-23",
    reason: "Within budget",
  },
  {
    requestNo: "PCR-2026-0388",
    requestedBy: "Kasun Silva",
    type: "IOU",
    amount: 8000,
    decision: "Approved",
    decidedBy: "Approver",
    date: "2026-10-23",
    reason: "Event expenses",
  },
  {
    requestNo: "PCR-2026-0385",
    requestedBy: "Dilini Jayasinghe",
    type: "Expense",
    amount: 6400,
    decision: "Rejected",
    decidedBy: "Approver",
    date: "2026-10-22",
    reason: "Quotation missing",
  },
  {
    requestNo: "PCR-2026-0381",
    requestedBy: "Sanduni Fernando",
    type: "Reimbursement",
    amount: 950,
    decision: "Approved",
    decidedBy: "Approver",
    date: "2026-10-21",
    reason: "Receipt verified",
  },
  {
    requestNo: "PCR-2026-0377",
    requestedBy: "Finance (direct entry)",
    type: "Direct entry",
    amount: 1800,
    decision: "Approved",
    decidedBy: "Approver",
    date: "2026-10-20",
    reason: "Garbage collection",
  },
  {
    requestNo: "PCR-2026-0372",
    requestedBy: "Nimal Perera",
    type: "Expense",
    amount: 12500,
    decision: "Rejected",
    decidedBy: "Approver",
    date: "2026-10-19",
    reason: "Amount above limit",
  },
  {
    requestNo: "PCR-2026-0369",
    requestedBy: "Kasun Silva",
    type: "Expense",
    amount: 720,
    decision: "Approved",
    decidedBy: "Approver",
    date: "2026-10-18",
    reason: "Tea and milk",
  },
];

const getDateNumber = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};

const formatDate = (date: string) => {
  const [year, month, day] = date.split("-").map(Number);

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  return `${String(day).padStart(2, "0")} ${months[month - 1]} ${year}`;
};

export default function ApprovalHistoryPage() {
  const [search, setSearch] = useState("");
  const [headerSearch, setHeaderSearch] = useState("");
  const [decision, setDecision] = useState("All decisions");
  const [dateRange, setDateRange] = useState("Last 30 days");
  const [type, setType] = useState("All types");

  // Current date is loaded only on the client.
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const currentDate = new Date();

    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, "0");
    const day = String(currentDate.getDate()).padStart(2, "0");

    setToday(`${year}-${month}-${day}`);
  }, []);

  const filteredRecords = useMemo(() => {
    // Wait until the current date is available.
    if (!today && dateRange !== "All dates") {
      return [];
    }

    const term = search.toLowerCase().trim();

    return approvalRecords.filter((record) => {
      const searchMatch =
        record.requestNo.toLowerCase().includes(term) ||
        record.requestedBy.toLowerCase().includes(term);

      const decisionMatch =
        decision === "All decisions" ||
        record.decision === decision;

      const typeMatch =
        type === "All types" || record.type === type;

      let dateMatch = true;

      if (dateRange !== "All dates" && today) {
        const days = Math.floor(
          (getDateNumber(today) - getDateNumber(record.date)) /
            (1000 * 60 * 60 * 24)
        );

        if (dateRange === "Last 7 days") {
          dateMatch = days >= 0 && days <= 7;
        } else if (dateRange === "Last 30 days") {
          dateMatch = days >= 0 && days <= 30;
        } else if (dateRange === "Last 90 days") {
          dateMatch = days >= 0 && days <= 90;
        }
      }

      return (
        searchMatch &&
        decisionMatch &&
        typeMatch &&
        dateMatch
      );
    });
  }, [search, decision, dateRange, type, today]);

  const formatAmount = (amount: number) =>
    amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const exportCSV = () => {
    const headers = [
      "Request No.",
      "Requested By",
      "Type",
      "Amount (Rs.)",
      "Decision",
      "Decided By",
      "Date",
      "Reason",
    ];

    const rows = filteredRecords.map((record) => [
      record.requestNo,
      record.requestedBy,
      record.type,
      record.amount.toFixed(2),
      record.decision,
      record.decidedBy,
      record.date,
      record.reason,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "approval-history.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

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
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              aria-label="Search workspace"
            />
          </div>

          <div className="admin-profile">
            <div className="profile-avatar">
              <Users size={17} />
            </div>

            <div>
              <p className="profile-name">Admin User</p>
              <p className="profile-role">
                System administrator
              </p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="history-header">
            <div>
              <h1>Approval History</h1>
              
            </div>

            <button
              type="button"
              className="export-button"
              onClick={exportCSV}
            >
              <Download size={15} />
              Export
            </button>
          </div>

          <section className="history-card">
            <h2>Decisions</h2>

            <div className="history-filters">
              <input
                type="search"
                placeholder="Search by request number or requester..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={decision}
                onChange={(e) => setDecision(e.target.value)}
              >
                <option>All decisions</option>
                <option>Approved</option>
                <option>Rejected</option>
              </select>

              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option>Last 7 days</option>
                <option>Last 30 days</option>
                <option>Last 90 days</option>
                <option>All dates</option>
              </select>

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option>All types</option>
                <option>Expense</option>
                <option>IOU</option>
                <option>Reimbursement</option>
                <option>Direct entry</option>
              </select>
            </div>

            <div className="history-table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Request no.</th>
                    <th>Requested by</th>
                    <th>Type</th>
                    <th>Amount (Rs.)</th>
                    <th>Decision</th>
                    <th>Decided by</th>
                    <th>Date</th>
                    <th>Reason</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRecords.map((record) => (
                    <tr key={record.requestNo}>
                      <td className="request-number">
                        {record.requestNo}
                      </td>

                      <td>{record.requestedBy}</td>
                      <td>{record.type}</td>

                      <td className="amount">
                        {formatAmount(record.amount)}
                      </td>

                      <td>
                        <span
                          className={`decision-badge ${
                            record.decision === "Approved"
                              ? "approved"
                              : "rejected"
                          }`}
                        >
                          {record.decision}
                        </span>
                      </td>

                      <td>{record.decidedBy}</td>
                      <td>{formatDate(record.date)}</td>
                      <td>{record.reason}</td>
                    </tr>
                  ))}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={8} className="empty-row">
                        {!today && dateRange !== "All dates"
                          ? "Loading approval history..."
                          : "No approval history found."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="history-footer">
              Showing {filteredRecords.length} of 46 decisions
            </p>
          </section>
        </main>
      </div>

      <style jsx>{`
        .history-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 22px;
        }

        .history-header h1 {
          margin: 0 0 6px;
          color: #064b52;
          font-size: 22px;
          font-weight: 700;
        }

        .history-header p {
          margin: 0;
          color: #82969c;
          font-size: 13px;
        }

        .export-button {
          height: 36px;
          padding: 0 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border: 1px solid #087d7c;
          border-radius: 7px;
          background: white;
          color: #087d7c;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }

        .export-button:hover {
          background: #eaf7f5;
        }

        .history-card {
          width: 100%;
          padding: 20px;
          border: 1px solid #dce8e9;
          border-radius: 11px;
          background: white;
        }

        .history-card h2 {
          margin: 0 0 14px;
          color: #064b52;
          font-size: 15px;
          font-weight: 600;
        }

        .history-filters {
          display: grid;
          grid-template-columns: 1.1fr 1.2fr 1.2fr 1.2fr;
          gap: 10px;
          margin-bottom: 16px;
        }

        .history-filters input,
        .history-filters select {
          width: 100%;
          height: 38px;
          min-width: 0;
          padding: 0 11px;
          border: 1px solid #dce8e9;
          border-radius: 7px;
          outline: none;
          background: #f5f8f8;
          color: #294d55;
          font-family: inherit;
          font-size: 12px;
        }

        .history-filters input:focus,
        .history-filters select:focus {
          border-color: #087d7c;
          box-shadow: 0 0 0 2px rgba(8, 125, 124, 0.08);
        }

        .history-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .history-table {
          width: 100%;
          min-width: 850px;
          border-collapse: collapse;
          text-align: left;
        }

        .history-table thead {
          background: #eef6f5;
        }

        .history-table th {
          padding: 12px 10px;
          border-bottom: 1px solid #dce8e9;
          color: #174b54;
          font-size: 11px;
          font-weight: 600;
          white-space: nowrap;
        }

        .history-table th:first-child {
          border-radius: 6px 0 0 6px;
        }

        .history-table th:last-child {
          border-radius: 0 6px 6px 0;
        }

        .history-table td {
          padding: 14px 10px;
          border-bottom: 1px solid #e7eeee;
          color: #294750;
          font-size: 12px;
          white-space: nowrap;
        }

        .history-table .request-number {
          color: #064b52;
          font-weight: 600;
        }

        .history-table .amount {
          text-align: right;
          font-variant-numeric: tabular-nums;
        }

        .decision-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 62px;
          padding: 5px 10px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 600;
        }

        .decision-badge.approved {
          background: #dff5ed;
          color: #07846d;
        }

        .decision-badge.rejected {
          background: #ffe5e5;
          color: #c73535;
        }

        .empty-row {
          padding: 35px !important;
          text-align: center;
          color: #82969c !important;
        }

        .history-footer {
          margin: 15px 0 0;
          color: #82969c;
          font-size: 11px;
        }

        @media (max-width: 900px) {
          .history-filters {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .history-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .history-filters {
            grid-template-columns: 1fr;
          }

          .history-card {
            padding: 14px;
          }
        }
      `}</style>
    </div>
  );
}

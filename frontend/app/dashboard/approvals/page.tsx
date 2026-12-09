
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import {
  Search,
  Users,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

type FilterType = "All" | "Requests" | "IOUs";

const approvalData = [
  {
    requestNo: "PCR-2026-0412",
    requestedBy: "Nimal Perera",
    department: "IT",
    type: "Expense",
    amount: 4850,
    date: "26 Oct 2026",
    category: "Request",
  },
  {
    requestNo: "PCR-2026-0409",
    requestedBy: "Sanduni Fernando",
    department: "4G",
    type: "IOU",
    amount: 10000,
    date: "26 Oct 2026",
    category: "IOU",
  },
  {
    requestNo: "PCR-2026-0405",
    requestedBy: "Kasun Silva",
    department: "IT",
    type: "Reimbursement",
    amount: 1275,
    date: "25 Oct 2026",
    category: "Request",
  },
  {
    requestNo: "PCR-2026-0401",
    requestedBy: "Dilini Jayasinghe",
    department: "4G",
    type: "Expense",
    amount: 3200,
    date: "24 Oct 2026",
    category: "Request",
  },
  {
    requestNo: "PCR-2026-0398",
    requestedBy: "Finance (direct entry)",
    department: "IT",
    type: "Direct entry",
    amount: 2500,
    date: "24 Oct 2026",
    category: "Request",
  },
];

export default function ApprovalDashboard() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterType>("All");

  const filteredData = approvalData.filter((item) => {
    if (filter === "Requests") return item.category === "Request";
    if (filter === "IOUs") return item.category === "IOU";
    return true;
  });

  const handleNavigate = (page: string) => {
    const routes: Record<string, string> = {
      Dashboard: "/dashboard",
      Users: "/dashboard/users",
      "Roles & Permissions": "/dashboard/roles",
      Companies: "/dashboard/companies",
      Departments: "/dashboard/departments",
      Categories: "/dashboard/categories",
      "Petty Cash Accounts": "/dashboard/accounts",
      Requests: "/dashboard/requests",
      Payments: "/dashboard/payments",
      "IOU Settlements": "/dashboard/iou-settlements",
      "Audit Logs": "/dashboard/audit-logs",
      Reports: "/dashboard/reports",
      Settings: "/dashboard/settings",
    };

    if (routes[page]) router.push(routes[page]);
  };

  const formatAmount = (amount: number) =>
    amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Requests"
        onNavigate={handleNavigate}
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
              <p className="profile-name">Approver</p>
              <p className="profile-role">Request approver</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content approval-content">
          <h1>Approval Dashboard</h1>
          

          <section className="summary-grid approval-summary">
            <article className="summary-card">
              <div className="summary-icon teal">
                <ClipboardCheck size={20} />
              </div>
              <div className="summary-details">
                <p>Pending requests</p>
                <h2>12</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon amber">
                <Clock size={20} />
              </div>
              <div className="summary-details">
                <p>Pending IOU requests</p>
                <h2>5</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon mint">
                <CheckCircle2 size={20} />
              </div>
              <div className="summary-details">
                <p>Approved this month</p>
                <h2>38</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon red">
                <XCircle size={20} />
              </div>
              <div className="summary-details">
                <p>Rejected this month</p>
                <h2>4</h2>
              </div>
            </article>
          </section>

          <section className="dashboard-panel approval-panel">
            <div className="panel-heading">
              <div>
                <h2>Pending approvals</h2>
                
              </div>
            </div>

            <div className="approval-tabs">
              {(["All", "Requests", "IOUs"] as FilterType[]).map(
                (tab) => {
                  const count =
                    tab === "All" ? 17 : tab === "Requests" ? 12 : 5;

                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`approval-tab ${
                        filter === tab ? "active" : ""
                      }`}
                    >
                      {tab} ({count})
                    </button>
                  );
                }
              )}
            </div>

            <div className="approval-table-wrapper">
              <table className="approval-table">
                <thead>
                  <tr>
                    <th>REQUEST NO.</th>
                    <th>REQUESTED BY</th>
                    <th>DEPARTMENT</th>
                    <th>TYPE</th>
                    <th>AMOUNT (RS.)</th>
                    <th>REVIEWED ON</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredData.map((item) => (
                    <tr key={item.requestNo}>
                      <td className="request-no">
                        {item.requestNo}
                      </td>
                      <td>{item.requestedBy}</td>
                      <td>{item.department}</td>
                      <td>{item.type}</td>
                      <td> {formatAmount(item.amount)}</td>
                      <td>{item.date}</td>
                      <td>
                        <button
                          type="button"
                          className="review-button"
                          onClick={() =>
                            router.push(
                              `/dashboard/approvals/review?request=${encodeURIComponent(
                                item.requestNo
                              )}`
                            )
                          }
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="approval-footer">
              Showing {filteredData.length} of{" "}
              {filter === "All" ? 17 : filter === "Requests" ? 12 : 5}{" "}
              pending items
            </p>
          </section>
        </main>
      </div>

      <style jsx>{`
        .approval-content > h1 {
          font-size: 26px;
          font-weight: 700;
          color: #064b55;
          margin-bottom: 8px;
        }

        .approval-content > .dashboard-subtitle {
          font-size: 15px;
          margin-bottom: 28px;
        }

        .approval-summary {
          margin-bottom: 18px;
        }

        .approval-panel {
          padding: 20px 22px;
        }

        .panel-heading {
          margin-bottom: 18px;
        }

        .panel-heading h2 {
          font-size: 18px;
          font-weight: 600;
          color: #064b55;
        }

        .panel-heading p {
          font-size: 13px;
          color: #82969c;
          margin-top: 5px;
        }

        .approval-tabs {
          display: flex;
          gap: 8px;
          margin-bottom: 16px;
        }

        .approval-tab {
          height: 34px;
          padding: 0 16px;
          border: 1px solid #dce8ea;
          border-radius: 20px;
          background: #fff;
          color: #627b83;
          font-size: 12px;
          cursor: pointer;
        }

        .approval-tab.active {
          background: #087d7c;
          border-color: #087d7c;
          color: #fff;
        }

        .approval-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .approval-table {
          width: 100%;
          min-width: 800px;
          border-collapse: collapse;
          text-align: left;
        }

        .approval-table thead {
          background: #eef6f5;
        }

        .approval-table th {
          padding: 13px 12px;
          color: #064b55;
          font-size: 11px;
          font-weight: 700;
          white-space: nowrap;
        }

        .approval-table td {
          padding: 16px 12px;
          border-bottom: 1px solid #e2ebed;
          color: #526d75;
          font-size: 13px;
          white-space: nowrap;
        }

        .approval-table .request-no {
          color: #064b55;
          font-weight: 600;
        }

        .review-button {
          min-width: 70px;
          height: 32px;
          padding: 0 14px;
          border: none;
          border-radius: 7px;
          background: #087d7c;
          color: #fff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .review-button:hover {
          background: #065f60;
        }

        .approval-footer {
          margin-top: 18px;
          color: #82969c;
          font-size: 12px;
        }

        @media (max-width: 900px) {
          .approval-summary {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 550px) {
          .approval-content > h1 {
            font-size: 22px;
          }

          .approval-panel {
            padding: 15px;
          }
        }
      `}</style>
    </div>
  );
}

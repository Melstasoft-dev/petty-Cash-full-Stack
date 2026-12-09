"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../utils/session";
import { navigate } from "../../utils/navigation";
import {
  Search,
  Users,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type FilterType = "All" | "Requests" | "IOUs";

type ApiRequestItem = {
  request_id: number;
  requested_by: number;
  requested_by_name?: string;
  department_id: number;
  department_code?: string;
  request_type: string;
  amount: string | number;
  status: string;
  created_at: string;
  purpose?: string;
};

type ApprovalRowItem = {
  id: number;
  requestNo: string;
  requestedBy: string;
  department: string;
  type: string;
  amount: number;
  date: string;
  status: string;
  category: "Request" | "IOU";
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

function formatTypeLabel(rawType?: string): {
  typeLabel: string;
  category: "Request" | "IOU";
} {
  const upper = String(rawType || "").toUpperCase();
  if (upper === "IOU") {
    return { typeLabel: "IOU", category: "IOU" };
  }
  return { typeLabel: "Expense", category: "Request" };
}

export default function ApprovalDashboard() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterType>("All");
  const [rows, setRows] = useState<ApprovalRowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [profileName, setProfileName] = useState("Approver");
  const [profileRole, setProfileRole] = useState("Request approver");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName || "Approver");
    setProfileRole(session.roleLabel || "Approver");

    async function loadApprovalsQueue() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/requests`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load approval requests.");
          return;
        }

        const rawList: ApiRequestItem[] = Array.isArray(data.requests)
          ? data.requests
          : [];

        const mapped: ApprovalRowItem[] = rawList.map((r) => {
          const { typeLabel, category } = formatTypeLabel(r.request_type);
          const prefix = category === "IOU" ? "IOU" : "PCR";
          return {
            id: Number(r.request_id),
            requestNo: `${prefix}-${String(r.request_id).padStart(4, "0")}`,
            requestedBy: r.requested_by_name || `User #${r.requested_by}`,
            department: r.department_code || `Dept #${r.department_id}`,
            type: typeLabel,
            amount: Number(r.amount || 0),
            date: formatDateLabel(r.created_at),
            status: String(r.status || "PENDING").toUpperCase(),
            category,
          };
        });

        setRows(mapped);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    loadApprovalsQueue();
  }, []);

  const awaitingFinalRows = useMemo(
    () => rows.filter((r) => r.status === "SUPERVISOR_APPROVED"),
    [rows]
  );

  const awaitingRequestsCount = awaitingFinalRows.filter(
    (r) => r.category === "Request"
  ).length;
  const awaitingIousCount = awaitingFinalRows.filter(
    (r) => r.category === "IOU"
  ).length;
  const approvedCount = rows.filter((r) =>
    ["APPROVED", "PAID", "SETTLED"].includes(r.status)
  ).length;
  const rejectedCount = rows.filter((r) => r.status === "REJECTED").length;

  const filteredData = useMemo(() => {
    return awaitingFinalRows.filter((item) => {
      if (filter === "Requests") return item.category === "Request";
      if (filter === "IOUs") return item.category === "IOU";
      return true;
    });
  }, [awaitingFinalRows, filter]);

  const tabTotalCount =
    filter === "All"
      ? awaitingFinalRows.length
      : filter === "Requests"
      ? awaitingRequestsCount
      : awaitingIousCount;

  const formatAmount = (amount: number) =>
    amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Approval Dashboard"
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

        <main className="dashboard-content approval-content">
          <h1>Approval Dashboard</h1>

          <section className="summary-grid approval-summary">
            <article className="summary-card">
              <div className="summary-icon teal">
                <ClipboardCheck size={20} />
              </div>
              <div className="summary-details">
                <p>Awaiting approval</p>
                <h2>{awaitingRequestsCount}</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon amber">
                <Clock size={20} />
              </div>
              <div className="summary-details">
                <p>Awaiting IOU approval</p>
                <h2>{awaitingIousCount}</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon mint">
                <CheckCircle2 size={20} />
              </div>
              <div className="summary-details">
                <p>Approved for finance</p>
                <h2>{approvedCount}</h2>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-icon red">
                <XCircle size={20} />
              </div>
              <div className="summary-details">
                <p>Rejected</p>
                <h2>{rejectedCount}</h2>
              </div>
            </article>
          </section>

          <section className="dashboard-panel approval-panel">
            <div className="panel-heading">
              <div>
                <h2>Supervisor-approved requests awaiting your approval</h2>
              </div>
            </div>

            <div className="approval-tabs">
              {(["All", "Requests", "IOUs"] as FilterType[]).map((tab) => {
                const count =
                  tab === "All"
                    ? awaitingFinalRows.length
                    : tab === "Requests"
                    ? awaitingRequestsCount
                    : awaitingIousCount;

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
              })}
            </div>

            {errorMsg && (
              <p
                style={{
                  color: "#c73535",
                  fontSize: "12px",
                  marginBottom: "12px",
                }}
              >
                {errorMsg}
              </p>
            )}

            <div className="approval-table-wrapper">
              <table className="approval-table">
                <thead>
                  <tr>
                    <th>REQUEST NO.</th>
                    <th>REQUESTED BY</th>
                    <th>DEPARTMENT</th>
                    <th>TYPE</th>
                    <th>AMOUNT (RS.)</th>
                    <th>SUBMITTED ON</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7}>Loading requests awaiting approval...</td>
                    </tr>
                  ) : filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={7}>
                        No supervisor-approved requests waiting for final
                        approval.
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((item) => (
                      <tr key={item.id}>
                        <td className="request-no">{item.requestNo}</td>
                        <td>{item.requestedBy}</td>
                        <td>{item.department}</td>
                        <td>{item.type}</td>
                        <td>{formatAmount(item.amount)}</td>
                        <td>{item.date}</td>
                        <td>
                          <button
                            type="button"
                            className="review-button"
                            onClick={() =>
                              router.push(
                                `/dashboard/approvals/review?requestId=${item.id}`
                              )
                            }
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <p className="approval-footer">
              Showing {filteredData.length} of {tabTotalCount} items awaiting
              final approval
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
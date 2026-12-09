"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  Plus,
  Eye,
  Filter,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Wallet,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../utils/session";
import { navigate } from "../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type RequestStatus =
  | "Pending"
  | "Supervisor Approved"
  | "Approved"
  | "Rejected"
  | "Paid"
  | "Settled";
type RequestType = "Petty Cash" | "IOU";

type ApiRequestRow = {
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

type RequestRecord = {
  id: string;
  requestNo: string;
  requester: string;
  company: string;
  department: string;
  type: RequestType;
  amount: number;
  date: string;
  purpose: string;
  status: RequestStatus;
};

function mapType(raw?: string): RequestType {
  return String(raw || "").toUpperCase() === "IOU" ? "IOU" : "Petty Cash";
}

function mapStatus(raw?: string): RequestStatus {
  const upper = String(raw || "PENDING").toUpperCase();
  if (upper === "SUPERVISOR_APPROVED") return "Supervisor Approved";
  if (upper === "APPROVED") return "Approved";
  if (upper === "REJECTED") return "Rejected";
  if (upper === "PAID") return "Paid";
  if (upper === "SETTLED") return "Settled";
  return "Pending";
}

function getStatusClass(status: RequestStatus): string {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function formatRequestNo(id: number, type: RequestType): string {
  const prefix = type === "IOU" ? "IOU" : "PC";
  return `${prefix}-${String(id).padStart(4, "0")}`;
}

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

export default function RequestsPage() {
  const router = useRouter();

  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function fetchRequests() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/requests`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load requests.");
          return;
        }

        const mapped: RequestRecord[] = (data.requests || []).map(
          (r: ApiRequestRow) => {
            const type = mapType(r.request_type);
            const numericId = Number(r.request_id);
            return {
              id: String(numericId),
              requestNo: formatRequestNo(numericId, type),
              requester: r.requested_by_name || `User #${r.requested_by}`,
              company: r.company_name
                ? `${r.company_name}${
                    r.company_code ? ` (${r.company_code})` : ""
                  }`
                : `Company #${r.company_id}`,
              department: r.department_code || `Dept #${r.department_id}`,
              type,
              amount: Number(r.amount || 0),
              date: formatDate(r.created_at),
              purpose: r.purpose || "",
              status: mapStatus(r.status),
            };
          }
        );

        setRequests(mapped);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    fetchRequests();
  }, []);

  const filteredRequests = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesSearch =
        !searchValue ||
        request.requestNo.toLowerCase().includes(searchValue) ||
        request.requester.toLowerCase().includes(searchValue) ||
        request.purpose.toLowerCase().includes(searchValue) ||
        request.company.toLowerCase().includes(searchValue) ||
        request.department.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || request.status === statusFilter;

      const matchesType =
        typeFilter === "All" || request.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [requests, search, statusFilter, typeFilter]);

  const totalRequests = requests.length;
  const pendingCount = requests.filter((r) => r.status === "Pending").length;
  const supervisorApprovedCount = requests.filter(
    (r) => r.status === "Supervisor Approved"
  ).length;
  const approvedCount = requests.filter((r) => r.status === "Approved").length;
  const rejectedCount = requests.filter((r) => r.status === "Rejected").length;
  const paidCount = requests.filter(
    (r) => r.status === "Paid" || r.status === "Settled"
  ).length;
  const pettyCashCount = requests.filter(
    (r) => r.type === "Petty Cash"
  ).length;
  const iouCount = requests.filter((r) => r.type === "IOU").length;

  const isSupervisor = profileRole.trim().toLowerCase() === "supervisor";
  const tableTitle = isSupervisor ? "Department Requests" : "All Requests";

  const openRequest = (request: RequestRecord) => {
    router.push(`/dashboard/requests/${request.id}`);
  };

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Requests"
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

        <main className="dashboard-content requests-page">
          <div className="requests-heading">
            <div>
              <h1>Request Management</h1>
            </div>

            <div className="create-request-wrapper">
              <button
                type="button"
                className="create-request-button"
                onClick={() => setShowCreateMenu((current) => !current)}
              >
                <Plus size={17} />
                Create Request
                <ChevronDown
                  size={15}
                  className={showCreateMenu ? "rotate-icon" : ""}
                />
              </button>

              {showCreateMenu && (
                <div className="create-request-menu">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateMenu(false);
                      router.push("/dashboard/requests/create");
                    }}
                  >
                    <Wallet size={17} />
                    <span>
                      <strong>Petty Cash Request</strong>
                      <small>Create a petty cash request</small>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateMenu(false);
                      router.push("/dashboard/requests/iou");
                    }}
                  >
                    <FileText size={17} />
                    <span>
                      <strong>IOU Request</strong>
                      <small>Request an advance payment</small>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <section className="request-summary-grid">
            <article className="request-summary-card">
              <div className="summary-card-icon total">
                <FileText size={20} />
              </div>
              <div>
                <p>Total Requests</p>
                <h2>{totalRequests}</h2>
              </div>
            </article>

            <article className="request-summary-card">
              <div className="summary-card-icon pending">
                <Clock size={20} />
              </div>
              <div>
                <p>Pending</p>
                <h2>{pendingCount}</h2>
              </div>
            </article>

            <article className="request-summary-card">
              <div className="summary-card-icon supervisor">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p>Supervisor Approved</p>
                <h2>{supervisorApprovedCount}</h2>
              </div>
            </article>

            <article className="request-summary-card">
              <div className="summary-card-icon approved">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p>Approved</p>
                <h2>{approvedCount}</h2>
              </div>
            </article>

            <article className="request-summary-card">
              <div className="summary-card-icon rejected">
                <XCircle size={20} />
              </div>
              <div>
                <p>Rejected</p>
                <h2>{rejectedCount}</h2>
              </div>
            </article>

            <article className="request-summary-card">
              <div className="summary-card-icon paid">
                <Wallet size={20} />
              </div>
              <div>
                <p>Paid</p>
                <h2>{paidCount}</h2>
              </div>
            </article>
          </section>

          <section className="request-type-overview">
            <button
              type="button"
              className={`request-type-card ${
                typeFilter === "All" ? "selected" : ""
              }`}
              onClick={() => setTypeFilter("All")}
            >
              <span>All Requests</span>
              <strong>{totalRequests}</strong>
            </button>

            <button
              type="button"
              className={`request-type-card ${
                typeFilter === "Petty Cash" ? "selected" : ""
              }`}
              onClick={() =>
                setTypeFilter(
                  typeFilter === "Petty Cash" ? "All" : "Petty Cash"
                )
              }
            >
              <span>Petty Cash Requests</span>
              <strong>{pettyCashCount}</strong>
            </button>

            <button
              type="button"
              className={`request-type-card ${
                typeFilter === "IOU" ? "selected" : ""
              }`}
              onClick={() =>
                setTypeFilter(typeFilter === "IOU" ? "All" : "IOU")
              }
            >
              <span>IOU Requests</span>
              <strong>{iouCount}</strong>
            </button>
          </section>

          <section className="requests-table-card">
            <div className="requests-table-heading">
              <div>
                <h2>{tableTitle}</h2>
              </div>

              <span className="request-count">
                {filteredRequests.length} records
              </span>
            </div>

            <div className="requests-filters">
              <label className="requests-search">
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Search request no, requester..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <label className="request-filter">
                <Filter size={15} />
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Supervisor Approved">Supervisor Approved</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Paid">Paid</option>
                </select>
              </label>

              <label className="request-filter">
                <select
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  <option value="All">All Types</option>
                  <option value="Petty Cash">Petty Cash</option>
                  <option value="IOU">IOU</option>
                </select>
              </label>
            </div>

            {errorMsg && (
              <p
                style={{
                  color: "#e04b4b",
                  fontSize: "12px",
                  padding: "0 22px 12px",
                  margin: 0,
                }}
              >
                {errorMsg}
              </p>
            )}

            <div className="requests-table-wrap">
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>REQUEST NO.</th>
                    <th>REQUESTER</th>
                    <th>TYPE</th>
                    <th>AMOUNT (LKR)</th>
                    <th>REQUEST DATE</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7}>
                        <div className="requests-empty-state">
                          <span>Loading requests...</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((request) => (
                      <tr key={request.id}>
                        <td>
                          <strong className="request-number">
                            {request.requestNo}
                          </strong>
                        </td>

                        <td>
                          <div className="requester-cell">
                            <span className="requester-avatar">
                              {request.requester.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <strong>{request.requester}</strong>
                              <small>{request.department}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`request-type-badge ${
                              request.type === "IOU" ? "iou" : "petty-cash"
                            }`}
                          >
                            {request.type}
                          </span>
                        </td>

                        <td className="request-amount">
                          {formatAmount(request.amount)}
                        </td>

                        <td>{request.date}</td>

                        <td>
                          <span
                            className={`request-status-badge ${getStatusClass(
                              request.status
                            )}`}
                          >
                            {request.status}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="request-view-button"
                            onClick={() => openRequest(request)}
                          >
                            <Eye size={15} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!loading && filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan={7}>
                        <div className="requests-empty-state">
                          <FileText size={28} />
                          <strong>No requests found</strong>
                          <span>Try changing your search or filters.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      <style jsx>{`
        .requests-page {
          padding-bottom: 40px;
        }

        .requests-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 26px;
        }

        .requests-heading h1 {
          color: #07515b;
          font-size: 29px;
          font-weight: 700;
          margin: 0 0 8px;
        }

        .create-request-wrapper {
          position: relative;
        }

        .create-request-button {
          height: 42px;
          padding: 0 16px;
          border: 0;
          border-radius: 7px;
          background: #087d7c;
          color: white;
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }

        .create-request-button:hover {
          background: #066766;
        }

        .rotate-icon {
          transform: rotate(180deg);
        }

        .create-request-menu {
          position: absolute;
          z-index: 20;
          top: 49px;
          right: 0;
          width: 260px;
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 9px;
          padding: 6px;
          box-shadow: 0 8px 25px rgba(0, 40, 45, 0.12);
        }

        .create-request-menu button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border: 0;
          border-radius: 6px;
          background: white;
          color: #087d7c;
          text-align: left;
          cursor: pointer;
        }

        .create-request-menu button:hover {
          background: #eef8f6;
        }

        .create-request-menu span {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .create-request-menu strong {
          color: #17434a;
          font-size: 12px;
        }

        .create-request-menu small {
          color: #82999e;
          font-size: 11px;
        }

        .request-summary-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 20px;
        }

        .request-summary-card {
          min-width: 0;
          min-height: 94px;
          padding: 17px;
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 10px;
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .summary-card-icon {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .summary-card-icon.total {
          background: #e8f3f5;
          color: #176b79;
        }

        .summary-card-icon.pending {
          background: #fff4dd;
          color: #d79516;
        }

        .summary-card-icon.supervisor {
          background: #e8f1fc;
          color: #2c67b2;
        }

        .summary-card-icon.approved {
          background: #e5f6ef;
          color: #19976d;
        }

        .summary-card-icon.rejected {
          background: #fff0ef;
          color: #dc5a56;
        }

        .summary-card-icon.paid {
          background: #eef6f6;
          color: #087d7c;
        }

        .request-summary-card p {
          color: #82999e;
          font-size: 12px;
          margin: 0 0 7px;
          white-space: nowrap;
        }

        .request-summary-card h2 {
          color: #084c55;
          font-size: 22px;
          margin: 0;
          font-weight: 700;
        }

        .request-type-overview {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
          margin-bottom: 22px;
        }

        .request-type-card {
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 9px;
          padding: 15px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #54747a;
          cursor: pointer;
          text-align: left;
        }

        .request-type-card span {
          font-size: 13px;
        }

        .request-type-card strong {
          color: #075c61;
          font-size: 19px;
        }

        .request-type-card.selected {
          border-color: #087d7c;
          background: #eff9f7;
        }

        .requests-table-card {
          background: white;
          border: 1px solid #dce8ea;
          border-radius: 11px;
          overflow: hidden;
        }

        .requests-table-heading {
          padding: 21px 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .requests-table-heading h2 {
          color: #12454d;
          font-size: 17px;
          margin: 0 0 6px;
        }

        .request-count {
          color: #087d7c;
          background: #eaf7f4;
          padding: 7px 11px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
        }

        .requests-filters {
          padding: 0 22px 18px;
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .requests-search,
        .request-filter {
          height: 39px;
          display: flex;
          align-items: center;
          gap: 9px;
          border: 1px solid #dce8ea;
          border-radius: 7px;
          padding: 0 11px;
          color: #82999e;
          background: white;
        }

        .requests-search {
          flex: 1;
          min-width: 220px;
        }

        .requests-search input {
          width: 100%;
          border: 0;
          outline: 0;
          font-size: 12px;
          color: #17434a;
        }

        .request-filter select {
          border: 0;
          outline: 0;
          background: transparent;
          color: #54747a;
          font-size: 12px;
          cursor: pointer;
        }

        .requests-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .requests-table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .requests-table thead {
          background: #f4f8f8;
        }

        .requests-table th {
          padding: 14px 15px;
          color: #779096;
          font-size: 10px;
          font-weight: 700;
          text-align: left;
          letter-spacing: 0.35px;
        }

        .requests-table td {
          padding: 15px;
          border-top: 1px solid #edf1f2;
          color: #527078;
          font-size: 12px;
        }

        .request-number {
          color: #087d7c;
          font-size: 12px;
        }

        .requester-cell {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .requester-avatar {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #e7f5f2;
          color: #087d7c;
          font-weight: 700;
        }

        .requester-cell div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .requester-cell strong {
          color: #214c53;
          font-size: 12px;
        }

        .requester-cell small {
          color: #91a4a8;
          font-size: 10px;
        }

        .request-type-badge {
          padding: 6px 9px;
          border-radius: 5px;
          font-size: 10px;
          font-weight: 600;
        }

        .request-type-badge.petty-cash {
          background: #eaf5f5;
          color: #087d7c;
        }

        .request-type-badge.iou {
          background: #f1edff;
          color: #7860b7;
        }

        .request-amount {
          color: #17434a !important;
          font-weight: 700;
        }

        .request-status-badge {
          display: inline-block;
          padding: 6px 10px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 600;
        }

        .request-status-badge.pending {
          background: #fff2d4;
          color: #b67c08;
        }

        .request-status-badge.supervisor-approved {
          background: #e8f1fc;
          color: #2c67b2;
        }

        .request-status-badge.approved {
          background: #e3f5eb;
          color: #168451;
        }

        .request-status-badge.rejected {
          background: #ffebeb;
          color: #cc4b4b;
        }

        .request-status-badge.paid,
        .request-status-badge.settled {
          background: #e8f0fc;
          color: #4277b9;
        }

        .request-view-button {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 7px 10px;
          border: 1px solid #cce5e2;
          border-radius: 6px;
          color: #087d7c;
          background: white;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }

        .request-view-button:hover {
          background: #eaf7f4;
        }

        .requests-empty-state {
          min-height: 180px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 9px;
          color: #91a4a8;
        }

        .requests-empty-state strong {
          color: #315d64;
          font-size: 13px;
        }

        .requests-empty-state span {
          font-size: 11px;
        }

        @media (max-width: 1280px) {
          .request-summary-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .requests-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .request-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .request-type-overview {
            grid-template-columns: 1fr;
          }

          .requests-table-heading {
            padding: 17px;
          }

          .requests-filters {
            padding: 0 17px 16px;
          }

          .requests-search {
            flex-basis: 100%;
          }
        }
      `}</style>
    </div>
  );
}
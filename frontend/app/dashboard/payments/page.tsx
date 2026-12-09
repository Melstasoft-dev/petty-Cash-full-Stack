"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../utils/session";
import { navigate } from "../../utils/navigation";
import {
  Wallet,
  Clock,
  CheckCircle,
  ArrowRight,
  CreditCard,
  Banknote,
  Receipt,
  TrendingUp,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiPaymentRow = {
  payment_id: number;
  request_id: number;
  request_type?: string;
  payee_name?: string;
  department_code?: string;
  payment_method: string;
  paid_amount: string | number;
  paid_at: string;
  voucher_no?: string | null;
};

type PaymentOverviewItem = {
  id: string;
  paymentNo: string;
  requestNo: string;
  employee: string;
  method: string;
  amount: number;
  date: string;
  status: "Completed" | "Pending";
};

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export default function PaymentsPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<PaymentOverviewItem[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function loadOverview() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/payments`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load payments overview.");
          return;
        }

        const mapped: PaymentOverviewItem[] = (data.payments || []).map(
          (row: ApiPaymentRow) => {
            const pId = Number(row.payment_id);
            const rId = Number(row.request_id);
            const isIOU =
              String(row.request_type || "").toUpperCase() === "IOU";
            return {
              id: String(pId),
              paymentNo: `PAY-${String(pId).padStart(4, "0")}`,
              requestNo: `${isIOU ? "IOU" : "PC"}-${String(rId).padStart(
                4,
                "0"
              )}`,
              employee: row.payee_name || `User #${rId}`,
              method: row.payment_method || "Cash",
              amount: Number(row.paid_amount || 0),
              date: formatDate(row.paid_at),
              status: "Completed",
            };
          }
        );

        setPayments(mapped);
        setPendingCount((data.approvedRequests || []).length);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    loadOverview();
  }, []);

  const paymentOptions = [
    {
      title: "Payment Processing",
      icon: CreditCard,
      color: "blue",
      path: "/dashboard/payments/process",
      action: "Process Payments",
    },
    {
      title: "Payment History",
      icon: Receipt,
      color: "green",
      path: "/dashboard/payments/history",
      action: "View Payment History",
    },
  ];

  const completedCount = payments.length;
  const totalTransactionsCount = completedCount + pendingCount;
  const totalPaidAmount = useMemo(
    () => payments.reduce((sum, item) => sum + item.amount, 0),
    [payments]
  );

  const initials = useMemo(() => {
    const parts = profileName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
  }, [profileName]);

  const money = (amount: number) =>
    new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Payments"
        onNavigate={(page: string) => navigate(router, page)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <h2>Payments</h2>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">{initials || "AD"}</div>
            <div>
              <strong>{profileName}</strong>
              <span>{profileRole}</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="page-heading">
            <div>
              <h1>Payment Management</h1>
            </div>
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

          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-icon blue">
                <Wallet size={21} />
              </div>
              <div>
                <span>Total Payments</span>
                <h2>{String(totalTransactionsCount).padStart(2, "0")}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon green">
                <CheckCircle size={21} />
              </div>
              <div>
                <span>Completed Payments</span>
                <h2>{String(completedCount).padStart(2, "0")}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon orange">
                <Clock size={21} />
              </div>
              <div>
                <span>Pending Payments</span>
                <h2>{String(pendingCount).padStart(2, "0")}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon teal">
                <TrendingUp size={21} />
              </div>
              <div>
                <span>Total Paid Amount</span>
                <h2>{money(totalPaidAmount)}</h2>
              </div>
            </div>
          </div>

          <div className="section-title">
            <div>
              <h3>Payment Operations</h3>
            </div>
          </div>

          <div className="operation-grid">
            {paymentOptions.map((option) => {
              const Icon = option.icon;

              return (
                <div className="operation-card" key={option.title}>
                  <div className={`operation-icon ${option.color}`}>
                    <Icon size={25} />
                  </div>

                  <div className="operation-content">
                    <h3>{option.title}</h3>
                    <button onClick={() => router.push(option.path)}>
                      {option.action}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <section className="content-card">
            <div className="table-heading">
              <div>
                <h3>Recent Payments</h3>
              </div>

              <button
                className="history-btn"
                onClick={() => router.push("/dashboard/payments/history")}
              >
                View All
                <ArrowRight size={15} />
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Payment No</th>
                    <th>Request No</th>
                    <th>Employee</th>
                    <th>Payment Method</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7}>Loading payments...</td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={7}>No payments recorded yet.</td>
                    </tr>
                  ) : (
                    payments.slice(0, 5).map((payment) => (
                      <tr key={payment.id}>
                        <td>
                          <strong>{payment.paymentNo}</strong>
                        </td>
                        <td>{payment.requestNo}</td>
                        <td>{payment.employee}</td>
                        <td>
                          <span className="method">
                            {payment.method === "Cash" ? (
                              <Banknote size={15} />
                            ) : (
                              <CreditCard size={15} />
                            )}
                            {payment.method}
                          </span>
                        </td>
                        <td className="amount">{money(payment.amount)}</td>
                        <td>{payment.date}</td>
                        <td>
                          <span
                            className={`status ${payment.status.toLowerCase()}`}
                          >
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      <style jsx>{`
        .admin-layout {
          display: flex;
          min-height: 100vh;
          background: #f5f8fa;
        }

        .admin-main {
          flex: 1;
          min-width: 0;
        }

        .admin-topbar {
          height: 76px;
          background: white;
          border-bottom: 1px solid #e8eef0;
          padding: 0 30px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .admin-topbar h2 {
          font-size: 17px;
          margin: 0;
          color: #173b40;
        }

        .topbar-user {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .user-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: #e1f3f0;
          color: #087d7c;
          display: grid;
          place-items: center;
          font-weight: 700;
          font-size: 13px;
        }

        .topbar-user strong,
        .topbar-user span {
          display: block;
        }

        .topbar-user strong {
          font-size: 13px;
          color: #26464a;
        }

        .topbar-user span {
          font-size: 11px;
          color: #8a999d;
          margin-top: 3px;
        }

        .dashboard-content {
          padding: 28px 30px;
          max-width: 1600px;
          margin: auto;
        }

        .page-heading {
          margin-bottom: 22px;
        }

        .page-heading h1 {
          font-size: 23px;
          color: #183e43;
          margin: 0;
        }

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 17px;
          margin-bottom: 30px;
        }

        .summary-card {
          background: white;
          border: 1px solid #eaf0f1;
          border-radius: 11px;
          padding: 19px;
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .summary-icon {
          width: 43px;
          height: 43px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .summary-icon.blue {
          color: #3776c8;
          background: #edf4ff;
        }
        .summary-icon.green {
          color: #26966c;
          background: #e9f8f0;
        }
        .summary-icon.orange {
          color: #d18a25;
          background: #fff5e6;
        }
        .summary-icon.teal {
          color: #087d7c;
          background: #e5f6f3;
        }

        .summary-card span {
          color: #829195;
          font-size: 12px;
        }

        .summary-card h2 {
          color: #203f44;
          font-size: 20px;
          margin: 5px 0;
        }

        .section-title {
          margin-bottom: 15px;
        }

        .section-title h3 {
          margin: 0;
          font-size: 16px;
          color: #214348;
        }

        .operation-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 18px;
          margin-bottom: 28px;
        }

        .operation-card {
          display: flex;
          gap: 17px;
          background: white;
          border: 1px solid #e9eff0;
          border-radius: 12px;
          padding: 23px;
          transition: 0.2s;
        }

        .operation-card:hover {
          border-color: #9bd4ce;
          box-shadow: 0 5px 18px #0c77790d;
          transform: translateY(-2px);
        }

        .operation-icon {
          width: 49px;
          height: 49px;
          border-radius: 11px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .operation-icon.blue {
          background: #edf4ff;
          color: #3776c8;
        }
        .operation-icon.green {
          background: #e5f6ed;
          color: #26966c;
        }

        .operation-content {
          flex: 1;
        }

        .operation-content h3 {
          color: #23454a;
          font-size: 15px;
          margin: 2px 0 12px;
        }

        .operation-content button {
          border: 0;
          background: #087d7c;
          color: white;
          border-radius: 6px;
          padding: 9px 13px;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }

        .content-card {
          background: white;
          border: 1px solid #e9eff0;
          border-radius: 12px;
          padding: 22px;
        }

        .table-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 19px;
        }

        .table-heading h3 {
          margin: 0;
          font-size: 16px;
          color: #214348;
        }

        .history-btn {
          border: 1px solid #dcebea;
          background: #f2f9f8;
          color: #087d7c;
          border-radius: 6px;
          padding: 8px 11px;
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          cursor: pointer;
        }

        .table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 850px;
        }

        th {
          text-align: left;
          padding: 13px 11px;
          font-size: 10px;
          color: #849599;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          background: #f8fafb;
        }

        td {
          padding: 14px 11px;
          border-bottom: 1px solid #edf1f2;
          font-size: 11px;
          color: #53696d;
          white-space: nowrap;
        }

        td strong {
          color: #29494d;
          font-size: 11px;
        }
        .amount {
          color: #29494d;
          font-weight: 600;
        }

        .method {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .status {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 600;
        }

        .status.completed {
          background: #e5f6ed;
          color: #25845c;
        }
        .status.pending {
          background: #fff4df;
          color: #bd8124;
        }

        @media (max-width: 1100px) {
          .summary-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 700px) {
          .dashboard-content {
            padding: 18px 14px;
          }
          .admin-topbar {
            padding: 0 14px;
          }
          .topbar-user {
            display: none;
          }
          .summary-grid,
          .operation-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
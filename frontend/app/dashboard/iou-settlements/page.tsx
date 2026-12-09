
"use client";

import { useMemo, useState } from "react";
import Sidebar from "../../components/Sidebar";
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Receipt,
  Wallet,
  Clock,
  X,
  AlertCircle,
} from "lucide-react";

type SettlementStatus = "Pending" | "Verified" | "Rejected";

type Settlement = {
  id: string;
  iouNo: string;
  requestNo: string;
  employee: string;
  department: string;
  company: string;
  issuedAmount: number;
  spentAmount: number;
  settlementDate: string;
  receiptCount: number;
  status: SettlementStatus;
  remarks: string;
};

const initialSettlements: Settlement[] = [
  {
    id: "1",
    iouNo: "IOU-2026-001",
    requestNo: "PC-2026-005",
    employee: "Amaya Perera",
    department: "Finance",
    company: "Melsta",
    issuedAmount: 10000,
    spentAmount: 8500,
    settlementDate: "2026-10-28",
    receiptCount: 3,
    status: "Pending",
    remarks: "Travel and office expenses",
  },
  {
    id: "2",
    iouNo: "IOU-2026-002",
    requestNo: "PC-2026-008",
    employee: "Kasun Fernando",
    department: "Administration",
    company: "Melsta",
    issuedAmount: 15000,
    spentAmount: 15000,
    settlementDate: "2026-10-29",
    receiptCount: 4,
    status: "Verified",
    remarks: "Office maintenance expenses",
  },
  {
    id: "3",
    iouNo: "IOU-2026-003",
    requestNo: "PC-2026-010",
    employee: "Nimal Silva",
    department: "Operations",
    company: "Melsta",
    issuedAmount: 8000,
    spentAmount: 6500,
    settlementDate: "2026-10-30",
    receiptCount: 2,
    status: "Pending",
    remarks: "Transport expenses",
  },
  {
    id: "4",
    iouNo: "IOU-2026-004",
    requestNo: "PC-2026-012",
    employee: "Saman Kumara",
    department: "Finance",
    company: "Melsta",
    issuedAmount: 12000,
    spentAmount: 13000,
    settlementDate: "2026-10-31",
    receiptCount: 3,
    status: "Rejected",
    remarks: "Receipt details incomplete",
  },
  {
    id: "5",
    iouNo: "IOU-2026-005",
    requestNo: "PC-2026-015",
    employee: "Dilini Perera",
    department: "HR",
    company: "Melsta",
    issuedAmount: 5000,
    spentAmount: 4200,
    settlementDate: "2026-11-01",
    receiptCount: 2,
    status: "Pending",
    remarks: "Staff welfare expenses",
  },
];

const money = (amount: number) =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function IOUSettlementVerificationPage() {
  const [settlements, setSettlements] = useState(initialSettlements);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState<Settlement | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const filtered = useMemo(() => {
    return settlements.filter((item) => {
      const searchMatch = [
        item.iouNo,
        item.requestNo,
        item.employee,
        item.department,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const statusMatch =
        statusFilter === "All" || item.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [settlements, search, statusFilter]);

  const pendingCount = settlements.filter(
    (item) => item.status === "Pending"
  ).length;

  const verifiedCount = settlements.filter(
    (item) => item.status === "Verified"
  ).length;

  const totalSpent = settlements
    .filter((item) => item.status === "Verified")
    .reduce((sum, item) => sum + item.spentAmount, 0);

  const verifySettlement = () => {
    if (!selected) return;

    setSettlements((current) =>
      current.map((item) =>
        item.id === selected.id
          ? { ...item, status: "Verified" }
          : item
      )
    );

    setSelected(null);
    setShowDetails(false);
  };

  const rejectSettlement = () => {
    if (!selected || !rejectReason.trim()) {
      alert("Please enter a rejection reason.");
      return;
    }

    setSettlements((current) =>
      current.map((item) =>
        item.id === selected.id
          ? {
              ...item,
              status: "Rejected",
              remarks: rejectReason,
            }
          : item
      )
    );

    setSelected(null);
    setShowReject(false);
    setShowDetails(false);
    setRejectReason("");
  };

  const openDetails = (item: Settlement) => {
    setSelected(item);
    setShowDetails(true);
  };

  const balance = selected
    ? selected.issuedAmount - selected.spentAmount
    : 0;

  return (
    <div className="admin-layout">
      <Sidebar activePage="IOU Settlement Verification" />

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <h2>IOU Settlement Verification</h2>
            
          </div>

          <div className="topbar-user">
            <div className="user-avatar">FU</div>
            <div>
              <strong>Financial User</strong>
              <span>Finance Department</span>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="page-heading">
            <div>
              <h1>IOU Settlements</h1>
              
            </div>
          </div>

          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-icon blue">
                <Wallet size={21} />
              </div>
              <div>
                <span>Total Settlements</span>
                <h2>{settlements.length}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon orange">
                <Clock size={21} />
              </div>
              <div>
                <span>Pending Verification</span>
                <h2>{pendingCount}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon green">
                <CheckCircle size={21} />
              </div>
              <div>
                <span>Verified Settlements</span>
                <h2>{verifiedCount}</h2>
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-icon teal">
                <Receipt size={21} />
              </div>
              <div>
                <span>Verified Expenses</span>
                <h2>{money(totalSpent)}</h2>
              </div>
            </div>
          </div>

          <section className="content-card">
            <div className="section-heading">
              <div>
                <h3>Settlement Records</h3>
                
              </div>
            </div>

            <div className="filters">
              <div className="search-box">
                <Search size={18} />
                <input
                  placeholder="Search IOU, request or employee..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Verified">Verified</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>IOU Number</th>
                    <th>Employee</th>
                    <th>Issued Amount</th>
                    <th>Spent Amount</th>
                    <th>Balance</th>
                    <th>Receipts</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.iouNo}</strong>
                        <small>{item.requestNo}</small>
                      </td>
                      <td>
                        <strong>{item.employee}</strong>
                        <small>{item.department}</small>
                      </td>
                      <td>{money(item.issuedAmount)}</td>
                      <td>{money(item.spentAmount)}</td>
                      <td
                        className={
                          item.issuedAmount - item.spentAmount < 0
                            ? "negative"
                            : "positive"
                        }
                      >
                        {money(item.issuedAmount - item.spentAmount)}
                      </td>
                      <td>
                        <span className="receipt-count">
                          <Receipt size={14} />
                          {item.receiptCount}
                        </span>
                      </td>
                      <td>{item.settlementDate}</td>
                      <td>
                        <span className={`status ${item.status.toLowerCase()}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="view-btn"
                          onClick={() => openDetails(item)}
                        >
                          <Eye size={16} />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="empty-state">
                        No settlement records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {showDetails && selected && (
        <div className="modal-overlay" onClick={() => setShowDetails(false)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Settlement Details</h2>
                <p>{selected.iouNo}</p>
              </div>
              <button
                className="close-btn"
                onClick={() => setShowDetails(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <span>Employee</span>
                <strong>{selected.employee}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selected.department}</strong>
              </div>
              <div>
                <span>Company</span>
                <strong>{selected.company}</strong>
              </div>
              <div>
                <span>Request Number</span>
                <strong>{selected.requestNo}</strong>
              </div>
              <div>
                <span>Settlement Date</span>
                <strong>{selected.settlementDate}</strong>
              </div>
              <div>
                <span>Submitted Receipts</span>
                <strong>{selected.receiptCount} receipts</strong>
              </div>
            </div>

            <div className="amount-panel">
              <div>
                <span>Issued IOU Amount</span>
                <strong>{money(selected.issuedAmount)}</strong>
              </div>
              <div>
                <span>Actual Expenses</span>
                <strong>{money(selected.spentAmount)}</strong>
              </div>
              <div className="balance-row">
                <span>
                  {balance > 0
                    ? "Refund Due"
                    : balance < 0
                    ? "Additional Amount"
                    : "Remaining Balance"}
                </span>
                <strong>{money(Math.abs(balance))}</strong>
              </div>
            </div>

            <div className="receipt-section">
              <h4>
                <Receipt size={17} /> Submitted Receipts
              </h4>
              <div className="receipt-placeholder">
                <AlertCircle size={18} />
                <span>
                  {selected.receiptCount} receipt(s) recorded. Actual receipt
                  previews will be connected when the attachment API is
                  available.
                </span>
              </div>
            </div>

            <div className="remarks-box">
              <span>Remarks</span>
              <p>{selected.remarks || "No remarks provided."}</p>
            </div>

            {selected.status === "Pending" ? (
              <div className="modal-actions">
                <button
                  className="reject-btn"
                  onClick={() => setShowReject(true)}
                >
                  <XCircle size={17} /> Reject
                </button>
                <button
                  className="verify-btn"
                  onClick={verifySettlement}
                >
                  <CheckCircle size={17} /> Verify Settlement
                </button>
              </div>
            ) : (
              <div className="readonly-status">
                This settlement is already {selected.status.toLowerCase()}.
              </div>
            )}
          </div>
        </div>
      )}

      {showReject && selected && (
        <div className="modal-overlay" onClick={() => setShowReject(false)}>
          <div
            className="reject-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Reject Settlement</h3>
            <p>Please provide a reason for rejecting this settlement.</p>

            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={4}
            />

            <div className="modal-actions">
              <button
                className="cancel-btn"
                onClick={() => setShowReject(false)}
              >
                Cancel
              </button>
              <button className="reject-btn" onClick={rejectSettlement}>
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .admin-layout { display: flex; min-height: 100vh; background: #f5f8fa; }
        .admin-main { flex: 1; min-width: 0; }
        .admin-topbar { height: 76px; background: white; border-bottom: 1px solid #e8eef0; padding: 0 30px; display: flex; align-items: center; justify-content: space-between; }
        .admin-topbar h2 { font-size: 17px; margin: 0; color: #173b40; }
        .admin-topbar p { margin: 4px 0 0; color: #84969a; font-size: 12px; }
        .topbar-user { display: flex; align-items: center; gap: 10px; }
        .user-avatar { width: 38px; height: 38px; border-radius: 50%; background: #e1f3f0; color: #087d7c; display: grid; place-items: center; font-weight: 700; font-size: 13px; }
        .topbar-user strong, .topbar-user span { display: block; }
        .topbar-user strong { font-size: 13px; color: #26464a; }
        .topbar-user span { font-size: 11px; color: #8a999d; margin-top: 3px; }
        .dashboard-content { padding: 28px 30px; max-width: 1600px; margin: auto; }
        .page-heading { margin-bottom: 22px; }
        .page-heading h1 { font-size: 23px; color: #183e43; margin: 0; }
        .page-heading p { color: #819296; font-size: 13px; margin: 7px 0 0; }
        .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 17px; margin-bottom: 24px; }
        .summary-card { background: white; border: 1px solid #eaf0f1; border-radius: 11px; padding: 19px; display: flex; align-items: center; gap: 14px; }
        .summary-icon { width: 43px; height: 43px; border-radius: 10px; display: grid; place-items: center; }
        .summary-icon.blue { color: #3776c8; background: #edf4ff; }
        .summary-icon.orange { color: #d18a25; background: #fff5e6; }
        .summary-icon.green { color: #26966c; background: #e9f8f0; }
        .summary-icon.teal { color: #087d7c; background: #e5f6f3; }
        .summary-card span { color: #829195; font-size: 12px; }
        .summary-card h2 { color: #203f44; font-size: 21px; margin: 5px 0 0; }
        .content-card { background: white; border: 1px solid #e9eff0; border-radius: 12px; padding: 22px; }
        .section-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .section-heading h3 { margin: 0; font-size: 16px; color: #214348; }
        .section-heading p { margin: 5px 0 0; font-size: 12px; color: #89999c; }
        .filters { display: flex; gap: 12px; margin-bottom: 18px; }
        .search-box { height: 40px; border: 1px solid #dfe8e9; border-radius: 7px; display: flex; align-items: center; gap: 9px; padding: 0 12px; flex: 1; max-width: 420px; color: #829497; }
        .search-box input { border: 0; outline: none; flex: 1; min-width: 0; font-size: 12px; color: #29464a; background: transparent; }
        .filters select { height: 40px; border: 1px solid #dfe8e9; border-radius: 7px; padding: 0 12px; color: #52686c; background: white; font-size: 12px; min-width: 150px; }
        .table-wrap { width: 100%; overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; min-width: 950px; }
        th { text-align: left; padding: 13px 11px; font-size: 10px; color: #849599; text-transform: uppercase; letter-spacing: .4px; background: #f8fafb; font-weight: 700; }
        td { padding: 14px 11px; border-bottom: 1px solid #edf1f2; font-size: 11px; color: #53696d; white-space: nowrap; }
        td strong, td small { display: block; }
        td strong { color: #29494d; font-size: 11px; }
        td small { color: #98a5a8; font-size: 10px; margin-top: 4px; }
        .positive { color: #25865f; font-weight: 600; }
        .negative { color: #d05c54; font-weight: 600; }
        .receipt-count { display: inline-flex; gap: 5px; align-items: center; color: #087d7c; }
        .status { display: inline-block; padding: 5px 9px; border-radius: 20px; font-size: 10px; font-weight: 600; }
        .status.pending { background: #fff4df; color: #bd8124; }
        .status.verified { background: #e5f6ed; color: #25845c; }
        .status.rejected { background: #ffeded; color: #c65a56; }
        .view-btn { border: 1px solid #dcebea; background: #f2f9f8; color: #087d7c; border-radius: 6px; padding: 7px 10px; display: inline-flex; gap: 6px; align-items: center; font-size: 11px; cursor: pointer; }
        .empty-state { text-align: center; padding: 35px; color: #8b999c; }
        .modal-overlay { position: fixed; inset: 0; z-index: 1000; background: #102d30a8; display: flex; align-items: center; justify-content: center; padding: 20px; overflow-y: auto; }
        .modal, .reject-modal { background: white; width: 100%; max-width: 620px; border-radius: 13px; padding: 24px; box-shadow: 0 15px 50px #102d302b; margin: auto; }
        .modal-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 22px; }
        .modal-header h2 { color: #204247; font-size: 19px; margin: 0; }
        .modal-header p { color: #087d7c; font-size: 12px; margin: 5px 0 0; }
        .close-btn { border: 0; background: #f0f4f4; color: #607477; width: 32px; height: 32px; border-radius: 7px; display: grid; place-items: center; cursor: pointer; }
        .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 17px; padding-bottom: 20px; border-bottom: 1px solid #edf1f1; }
        .detail-grid span, .detail-grid strong { display: block; }
        .detail-grid span, .amount-panel span, .remarks-box span { color: #8a999c; font-size: 11px; }
        .detail-grid strong { color: #29484c; font-size: 12px; margin-top: 5px; }
        .amount-panel { background: #f5f9f9; border-radius: 9px; padding: 16px; margin-top: 18px; }
        .amount-panel div { display: flex; justify-content: space-between; padding: 7px 0; }
        .amount-panel strong { font-size: 12px; color: #29484c; }
        .amount-panel .balance-row { border-top: 1px solid #dfe9e9; margin-top: 7px; padding-top: 13px; }
        .balance-row strong { color: #087d7c; font-size: 14px; }
        .receipt-section { margin-top: 20px; }
        .receipt-section h4 { display: flex; align-items: center; gap: 8px; color: #29484c; font-size: 13px; margin: 0 0 10px; }
        .receipt-placeholder { display: flex; gap: 9px; align-items: flex-start; padding: 12px; background: #fff9eb; border: 1px solid #f5e9ca; border-radius: 7px; color: #98752e; font-size: 11px; line-height: 1.5; }
        .remarks-box { margin-top: 17px; }
        .remarks-box p { font-size: 12px; color: #53696d; margin: 6px 0 0; }
        .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 24px; }
        .modal-actions button { padding: 10px 15px; border-radius: 7px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
        .verify-btn { background: #087d7c; color: white; border: 1px solid #087d7c; }
        .reject-btn { background: #fff; color: #c65a56; border: 1px solid #edc9c7; }
        .cancel-btn { background: white; border: 1px solid #dfe8e9; color: #607477; }
        .readonly-status { margin-top: 20px; padding: 12px; border-radius: 7px; background: #f3f7f7; color: #607477; font-size: 12px; text-align: center; }
        .reject-modal { max-width: 420px; }
        .reject-modal h3 { margin: 0; color: #29484c; font-size: 17px; }
        .reject-modal p { color: #819195; font-size: 12px; margin: 8px 0 15px; }
        .reject-modal textarea { width: 100%; resize: vertical; border: 1px solid #dfe8e9; border-radius: 7px; padding: 11px; outline: none; font: inherit; font-size: 12px; }
        @media (max-width: 1100px) { .summary-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 650px) { .dashboard-content { padding: 18px 14px; } .admin-topbar { padding: 0 14px; } .topbar-user { display: none; } .summary-grid { grid-template-columns: 1fr; } .filters { flex-direction: column; } .search-box { max-width: none; } .detail-grid { grid-template-columns: 1fr 1fr; } .modal { padding: 18px; } }
      `}</style>
    </div>
  );
}

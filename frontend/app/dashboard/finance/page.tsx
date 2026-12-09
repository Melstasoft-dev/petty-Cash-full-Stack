
"use client";

import { useState } from "react";
import {
  Search,
  Users,
  Wallet,
  Clock,
  CircleDollarSign,
  CreditCard,
  CheckCircle2,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";

const approvedRequests = [
  {
    requestNo: "PCR-2026-0390",
    requestedBy: "Nimal Perera",
    type: "Expense",
    amount: "2,100.00",
  },
  {
    requestNo: "PCR-2026-0388",
    requestedBy: "Kasun Silva",
    type: "IOU",
    amount: "8,000.00",
  },
  {
    requestNo: "PCR-2026-0381",
    requestedBy: "Sanduni Fernando",
    type: "Reimbursement",
    amount: "950.00",
  },
  {
    requestNo: "PCR-2026-0377",
    requestedBy: "Finance (direct entry)",
    type: "Direct entry",
    amount: "1,800.00",
  },
];

const openIOUs = [
  { name: "Kasun Silva", amount: "Rs. 8,000.00" },
  { name: "Sanduni Fernando", amount: "Rs. 10,000.00" },
  { name: "Dilini Jayasinghe", amount: "12 days open" },
];

const activities = [
  { title: "Payment PAY-0231", value: "Rs. 2,100.00" },
  { title: "Cash box receipt CBR-018", value: "Rs. 20,000.00" },
  { title: "IOU settled IOU-0057", value: "Settled" },
];

export default function FinanceDashboardPage() {
  const [search, setSearch] = useState("");

  const [paidRequests, setPaidRequests] = useState<string[]>([]);

  const filteredRequests = approvedRequests.filter((request) =>
    `${request.requestNo} ${request.requestedBy} ${request.type}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handlePay = (requestNo: string) => {
    setPaidRequests((previous) => [...previous, requestNo]);
    alert(`${requestNo} marked as paid.`);
  };

  const summaryCards = [
    {
      title: "Account balance",
      value: "Rs. 105,850",
      icon: Wallet,
      color: "teal",
    },
    {
      title: "Approved, waiting for payment",
      value: String(approvedRequests.length - paidRequests.length + 2),
      icon: Clock,
      color: "amber",
    },
    {
      title: "Open IOUs",
      value: "4",
      icon: CircleDollarSign,
      color: "mint",
    },
    {
      title: "Paid today",
      value: "Rs. 2,100",
      icon: CreditCard,
      color: "dark",
    },
  ];

  return (
    <div className="admin-layout">
      <Sidebar activePage="Dashboard" />

      <div className="admin-main">
        {/* Top header */}
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="admin-profile">
            <div className="profile-avatar">
              <Users size={17} />
            </div>

            <div>
              <p className="profile-name">Financial User</p>
              <p className="profile-role">Finance administrator</p>
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="dashboard-content">
          <div className="finance-page">
            <div className="finance-heading">
              <div>
                <h1>Finance Dashboard</h1>
                
              </div>

              <div className="account-label">
                IT petty cash account
              </div>
            </div>

            {/* Summary cards */}
            <section className="finance-summary-grid">
              {summaryCards.map((card) => {
                const Icon = card.icon;

                return (
                  <article className="finance-summary-card" key={card.title}>
                    <p>{card.title}</p>

                    <h2>{card.value}</h2>
                  </article>
                );
              })}
            </section>

            {/* Dashboard panels */}
            <section className="finance-content-grid">
              {/* Approved requests */}
              <article className="finance-panel approved-panel">
                <div className="finance-panel-heading">
                  <h2>Approved requests waiting for payment</h2>
                </div>

                <div className="finance-table-wrapper">
                  <table className="finance-table">
                    <thead>
                      <tr>
                        <th>Request no.</th>
                        <th>Requested by</th>
                        <th>Type</th>
                        <th className="amount-cell">Amount (Rs.)</th>
                        <th></th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRequests.map((request) => {
                        const isPaid = paidRequests.includes(
                          request.requestNo
                        );

                        return (
                          <tr key={request.requestNo}>
                            <td className="request-number">
                              {request.requestNo}
                            </td>

                            <td>{request.requestedBy}</td>

                            <td>{request.type}</td>

                            <td className="amount-cell">
                              {request.amount}
                            </td>

                            <td className="pay-cell">
                              <button
                                type="button"
                                className={`pay-button ${
                                  isPaid ? "paid-button" : ""
                                }`}
                                disabled={isPaid}
                                onClick={() =>
                                  handlePay(request.requestNo)
                                }
                              >
                                {isPaid ? "Paid" : "Pay"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredRequests.length === 0 && (
                        <tr>
                          <td colSpan={5} className="empty-row">
                            No requests found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </article>

              {/* Right column */}
              <div className="finance-right-column">
                {/* Open IOUs */}
                <article className="finance-panel">
                  <h2>Open IOUs</h2>

                  <div className="finance-list">
                    {openIOUs.map((iou) => (
                      <div className="finance-list-row" key={iou.name}>
                        <span>{iou.name}</span>

                        {iou.amount.includes("days") ? (
                          <span className="iou-badge">
                            {iou.amount}
                          </span>
                        ) : (
                          <strong>{iou.amount}</strong>
                        )}
                      </div>
                    ))}
                  </div>
                </article>

                {/* Today's activity */}
                <article className="finance-panel">
                  <h2>Today’s activity</h2>

                  <div className="finance-list">
                    {activities.map((activity) => (
                      <div
                        className="finance-list-row"
                        key={activity.title}
                      >
                        <span>{activity.title}</span>

                        {activity.value === "Settled" ? (
                          <span className="settled-badge">
                            <CheckCircle2 size={12} />
                            Settled
                          </span>
                        ) : (
                          <strong>{activity.value}</strong>
                        )}
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            </section>
          </div>
        </main>
      </div>

      <style jsx>{`
        .finance-page {
          width: 100%;
          min-width: 0;
          color: #173e49;
        }

        .finance-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 20px;
        }

        .finance-heading h1 {
          margin: 0 0 6px;
          color: #005461;
          font-size: 25px;
          font-weight: 700;
        }

        .finance-heading p {
          margin: 0;
          color: #82969c;
          font-size: 13px;
        }

        .account-label {
          padding: 10px 15px;
          border: 1px solid #087d7c;
          border-radius: 8px;
          background: white;
          color: #173e49;
          font-size: 12px;
          white-space: nowrap;
        }

        .finance-summary-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 16px;
        }

        .finance-summary-card {
          min-width: 0;
          padding: 18px 16px;
          border: 1px solid #dce8e9;
          border-radius: 12px;
          background: white;
        }

        .finance-summary-card p {
          margin: 0 0 10px;
          color: #718991;
          font-size: 13px;
        }

        .finance-summary-card h2 {
          margin: 0;
          color: #005b68;
          font-size: 25px;
          font-weight: 700;
        }

        .finance-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(280px, 0.95fr);
          gap: 16px;
          align-items: start;
        }

        .finance-panel {
          min-width: 0;
          padding: 16px;
          border: 1px solid #dce8e9;
          border-radius: 12px;
          background: white;
        }

        .finance-panel h2 {
          margin: 0 0 16px;
          color: #173e49;
          font-size: 14px;
          font-weight: 700;
        }

        .finance-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .finance-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .finance-table th {
          padding: 12px 9px;
          border-bottom: 1px solid #dce8e9;
          color: #718991;
          font-size: 11px;
          font-weight: 500;
        }

        .finance-table td {
          padding: 11px 9px;
          border-bottom: 1px solid #edf1f1;
          color: #47636b;
          font-size: 12px;
        }

        .finance-table .request-number {
          color: #173e49;
          font-weight: 600;
        }

        .amount-cell {
          text-align: right !important;
        }

        .pay-cell {
          text-align: right;
        }

        .pay-button {
          min-width: 44px;
          height: 30px;
          padding: 0 12px;
          border: 0;
          border-radius: 7px;
          background: #005b68;
          color: white;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }

        .pay-button:hover:not(:disabled) {
          background: #087d7c;
        }

        .paid-button {
          background: #dff5ed;
          color: #07846d;
          cursor: default;
        }

        .empty-row {
          padding: 25px !important;
          text-align: center;
          color: #82969c !important;
        }

        .finance-right-column {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .finance-list {
          display: flex;
          flex-direction: column;
        }

        .finance-list-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 40px;
          border-bottom: 1px solid #edf1f1;
          color: #47636b;
          font-size: 12px;
        }

        .finance-list-row:last-child {
          border-bottom: 0;
        }

        .finance-list-row strong {
          color: #173e49;
          font-size: 12px;
          white-space: nowrap;
        }

        .iou-badge {
          padding: 5px 9px;
          border-radius: 20px;
          background: #fff0d5;
          color: #925800;
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
        }

        .settled-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 5px 9px;
          border-radius: 20px;
          background: #dff5ed;
          color: #07846d;
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
        }

        @media (max-width: 1050px) {
          .finance-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .finance-content-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .finance-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .finance-summary-grid {
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }

          .finance-summary-card {
            padding: 13px;
          }

          .finance-summary-card h2 {
            font-size: 19px;
          }

          .finance-panel {
            padding: 12px;
          }
        }
      `}</style>
    </div>
  );
}

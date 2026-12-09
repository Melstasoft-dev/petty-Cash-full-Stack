
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Users,
  Download,
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";

type Transaction = {
  date: string;
  reference: string;
  description: string;
  type: "Opening" | "In" | "Out";
  amountIn: number;
  amountOut: number;
  balance: number;
};

const transactions: Transaction[] = [
  {
    date: "01 Oct",
    reference: "OPEN",
    description: "Opening balance",
    type: "Opening",
    amountIn: 100000,
    amountOut: 0,
    balance: 100000,
  },
  {
    date: "05 Oct",
    reference: "PAY-0210",
    description: "Stationery",
    type: "Out",
    amountIn: 0,
    amountOut: 4200,
    balance: 95800,
  },
  {
    date: "12 Oct",
    reference: "CBR-016",
    description: "Cash added",
    type: "In",
    amountIn: 20000,
    amountOut: 0,
    balance: 115800,
  },
  {
    date: "18 Oct",
    reference: "PAY-0221",
    description: "Tea and milk",
    type: "Out",
    amountIn: 0,
    amountOut: 1500,
    balance: 114300,
  },
  {
    date: "23 Oct",
    reference: "PAY-0230",
    description: "IOU advance",
    type: "Out",
    amountIn: 0,
    amountOut: 8000,
    balance: 106300,
  },
  {
    date: "26 Oct",
    reference: "IOU-0055",
    description: "Cash returned",
    type: "In",
    amountIn: 1650,
    amountOut: 0,
    balance: 107950,
  },
  {
    date: "27 Oct",
    reference: "PAY-0231",
    description: "Office supplies",
    type: "Out",
    amountIn: 0,
    amountOut: 2100,
    balance: 105850,
  },
];

const formatAmount = (amount: number) =>
  amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function CashLedgerPage() {
  const [search, setSearch] = useState("");
  const [account, setAccount] = useState("IT petty cash account");
  const [dateRange, setDateRange] = useState(
    "1 Oct 2026 to 27 Oct 2026"
  );
  const [typeFilter, setTypeFilter] = useState("All types");

  const filteredTransactions = useMemo(() => {
    const term = search.toLowerCase().trim();

    return transactions.filter((item) => {
      const matchesSearch =
        !term ||
        item.reference.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.date.toLowerCase().includes(term);

      const matchesType =
        typeFilter === "All types" || item.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [search, typeFilter]);

  const openingBalance = 100000;
  const totalIn = transactions.reduce(
    (sum, item) => sum + item.amountIn,
    0
  ) - openingBalance;

  const totalOut = transactions.reduce(
    (sum, item) => sum + item.amountOut,
    0
  );

  const currentBalance =
    transactions[transactions.length - 1].balance;

  const handleExport = () => {
    const headers = [
      "Date",
      "Reference",
      "Description",
      "Type",
      "In",
      "Out",
      "Balance",
    ];

    const rows = filteredTransactions.map((item) => [
      item.date,
      item.reference,
      item.description,
      item.type,
      item.amountIn,
      item.amountOut,
      item.balance,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "cash-ledger.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="Cash Ledger" />

      <div className="admin-main">
        {/* Top Header */}
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search transactions"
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

        <main className="dashboard-content">
          <div className="ledger-page">
            {/* Page Heading */}
            <div className="ledger-heading">
              <div>
                <h1>Cash Ledger</h1>
                
              </div>

              <button
                type="button"
                className="export-button"
                onClick={handleExport}
              >
                <Download size={15} />
                Export
              </button>
            </div>

            {/* Summary Cards */}
            <section className="ledger-summary-grid">
              <article className="ledger-summary-card">
                <p>Opening balance</p>
                <h2>Rs. {formatAmount(openingBalance)}</h2>
              </article>

              <article className="ledger-summary-card">
                <p>Total in</p>
                <h2>Rs. {formatAmount(totalIn)}</h2>
              </article>

              <article className="ledger-summary-card">
                <p>Total out</p>
                <h2>Rs. {formatAmount(totalOut)}</h2>
              </article>

              <article className="ledger-summary-card">
                <p>Current balance</p>
                <h2>Rs. {formatAmount(currentBalance)}</h2>
              </article>
            </section>

            {/* Transactions */}
            <section className="ledger-panel">
              <h2>Transactions</h2>

              {/* Filters */}
              <div className="ledger-filters">
                <select
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  aria-label="Petty cash account"
                >
                  <option>IT petty cash account</option>
                  <option>Head Office petty cash account</option>
                  <option>Operations petty cash account</option>
                  <option>Administration petty cash account</option>
                </select>

                <input
                  type="text"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  aria-label="Date range"
                />

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  aria-label="Transaction type"
                >
                  <option>All types</option>
                  <option>Opening</option>
                  <option>In</option>
                  <option>Out</option>
                </select>
              </div>

              {/* Table */}
              <div className="ledger-table-wrapper">
                <table className="ledger-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Reference</th>
                      <th>Description</th>
                      <th>Type</th>
                      <th className="number-cell">In</th>
                      <th className="number-cell">Out</th>
                      <th className="number-cell">Balance</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredTransactions.map((item) => (
                      <tr key={item.reference}>
                        <td>{item.date}</td>

                        <td>{item.reference}</td>

                        <td>{item.description}</td>

                        <td>
                          <span
                            className={`transaction-badge ${item.type.toLowerCase()}`}
                          >
                            {item.type}
                          </span>
                        </td>

                        <td className="number-cell">
                          {item.amountIn > 0
                            ? formatAmount(item.amountIn)
                            : ""}
                        </td>

                        <td className="number-cell">
                          {item.amountOut > 0
                            ? formatAmount(item.amountOut)
                            : ""}
                        </td>

                        <td className="number-cell balance-cell">
                          {formatAmount(item.balance)}
                        </td>
                      </tr>
                    ))}

                    {filteredTransactions.length === 0 && (
                      <tr>
                        <td colSpan={7} className="empty-row">
                          No transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="ledger-footer">
                Showing {filteredTransactions.length} of{" "}
                {transactions.length} transactions
              </div>
            </section>
          </div>
        </main>
      </div>

      <style jsx>{`
        .ledger-page {
          width: 100%;
          min-width: 0;
          color: #173e49;
        }

        .ledger-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
        }

        .ledger-heading h1 {
          margin: 0 0 5px;
          color: #005461;
          font-size: 25px;
          font-weight: 700;
        }

        .ledger-heading p {
          margin: 0;
          color: #82969c;
          font-size: 13px;
        }

        .export-button {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          height: 36px;
          min-width: 90px;
          padding: 0 14px;
          border: 1px solid #087d7c;
          border-radius: 7px;
          background: white;
          color: #005b68;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        .export-button:hover {
          background: #eaf7f5;
        }

        .ledger-summary-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 15px;
        }

        .ledger-summary-card {
          min-width: 0;
          padding: 16px 15px;
          border: 1px solid #dce8e9;
          border-radius: 11px;
          background: white;
        }

        .ledger-summary-card p {
          margin: 0 0 8px;
          color: #718991;
          font-size: 12px;
        }

        .ledger-summary-card h2 {
          margin: 0;
          color: #005b68;
          font-size: 24px;
          font-weight: 700;
          white-space: nowrap;
        }

        .ledger-panel {
          padding: 16px;
          border: 1px solid #dce8e9;
          border-radius: 12px;
          background: white;
        }

        .ledger-panel > h2 {
          margin: 0 0 12px;
          color: #173e49;
          font-size: 14px;
          font-weight: 700;
        }

        .ledger-filters {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 9px;
          margin-bottom: 12px;
        }

        .ledger-filters select,
        .ledger-filters input {
          width: 100%;
          height: 36px;
          padding: 0 11px;
          border: 1px solid #48bdb5;
          border-radius: 7px;
          outline: none;
          background: white;
          color: #173e49;
          font-family: inherit;
          font-size: 11px;
        }

        .ledger-filters select:focus,
        .ledger-filters input:focus {
          border-color: #087d7c;
          box-shadow: 0 0 0 2px rgba(8, 125, 124, 0.08);
        }

        .ledger-table-wrapper {
          width: 100%;
          overflow-x: auto;
        }

        .ledger-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .ledger-table th {
          padding: 10px 9px;
          border-bottom: 1px solid #dce8e9;
          color: #718991;
          font-size: 10px;
          font-weight: 500;
        }

        .ledger-table td {
          padding: 10px 9px;
          border-bottom: 1px solid #edf1f1;
          color: #47636b;
          font-size: 11px;
        }

        .number-cell {
          text-align: right !important;
        }

        .balance-cell {
          color: #173e49 !important;
          font-weight: 500;
        }

        .transaction-badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 600;
        }

        .transaction-badge.opening {
          background: #edf1f2;
          color: #52666d;
        }

        .transaction-badge.in {
          background: #def4ef;
          color: #07846d;
        }

        .transaction-badge.out {
          background: #fff0d5;
          color: #986000;
        }

        .empty-row {
          padding: 28px !important;
          text-align: center;
          color: #82969c !important;
        }

        .ledger-footer {
          padding-top: 12px;
          color: #82969c;
          font-size: 11px;
        }

        @media (max-width: 1050px) {
          .ledger-summary-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .ledger-heading {
            align-items: flex-start;
          }

          .ledger-summary-grid {
            gap: 9px;
          }

          .ledger-summary-card {
            padding: 12px;
          }

          .ledger-summary-card h2 {
            font-size: 17px;
          }

          .ledger-filters {
            grid-template-columns: 1fr;
          }

          .ledger-panel {
            padding: 12px;
          }
        }
      `}</style>
    </div>
  );
}

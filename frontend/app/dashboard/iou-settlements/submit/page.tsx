
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Users, Upload } from "lucide-react";
import Sidebar from "../../../components/Sidebar";

type Expense = {
  id: number;
  date: string;
  category: string;
  description: string;
  amount: number;
  receipt: File | null;
};

const initialExpenses: Expense[] = [
  {
    id: 1,
    date: "2026-10-25",
    category: "Transport",
    description: "Taxi fare",
    amount: 2500,
    receipt: null,
  },
  {
    id: 2,
    date: "2026-10-25",
    category: "Fuel",
    description: "Vehicle fuel",
    amount: 3000,
    receipt: null,
  },
  {
    id: 3,
    date: "2026-10-26",
    category: "Meals",
    description: "Meeting refreshments",
    amount: 1500,
    receipt: null,
  },
];

const advanceAmount = 25000;

const formatCurrency = (amount: number) =>
  `Rs. ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function IOUSettlementSubmissionPage() {
  const router = useRouter();

  const [expenses, setExpenses] = useState(initialExpenses);
  const [submitting, setSubmitting] = useState(false);

  const actualSpent = expenses.reduce(
    (total, expense) => total + expense.amount,
    0
  );

  const cashReturned = Math.max(advanceAmount - actualSpent, 0);
  const extraPayable = Math.max(actualSpent - advanceAmount, 0);

  const updateReceipt = (id: number, file: File | null) => {
    setExpenses((previous) =>
      previous.map((expense) =>
        expense.id === id ? { ...expense, receipt: file } : expense
      )
    );
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSubmitting(true);

    // Connect this to the settlement API when backend is ready.
    alert("IOU Settlement submitted successfully.");

    setSubmitting(false);
    router.push("/dashboard/iou-settlements");
  };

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

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="IOU Settlements"
        onNavigate={(page) => {
          if (routes[page]) router.push(routes[page]);
        }}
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
              <p className="profile-name">Admin User</p>
              <p className="profile-role">System administrator</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="dashboard-title-row">
            <div>
              <h1>IOU Settlement Submission</h1>
              <p className="dashboard-subtitle">
                Submit expenses and settle your outstanding IOU.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <section
              style={{
                marginTop: "25px",
                background: "#fff",
                border: "1px solid #dce8ea",
                borderRadius: "12px",
                padding: "18px 20px",
                minHeight: "470px",
              }}
            >
              <h2
                style={{
                  fontSize: "17px",
                  color: "#073f46",
                  marginBottom: "32px",
                }}
              >
                IOU Settlement Submission
              </h2>

              {/* IOU summary */}
              <div
                style={{
                  background: "#eaf7f5",
                  border: "1px solid #bce5df",
                  borderRadius: "8px",
                  padding: "15px",
                  marginBottom: "20px",
                }}
              >
                <p
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#087d7c",
                    marginBottom: "12px",
                  }}
                >
                  IOU NO. IOU-2026-002
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "15px",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#174c52",
                  }}
                >
                  <span>
                    Advance amount: {formatCurrency(advanceAmount)}
                  </span>
                  <span>
                    Outstanding: {formatCurrency(advanceAmount)}
                  </span>
                  <span>Due: 2026-11-10</span>
                </div>
              </div>

              {/* Expense details */}
              <h3
                style={{
                  fontSize: "13px",
                  color: "#073f46",
                  marginBottom: "12px",
                }}
              >
                Expense details
              </h3>

              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    minWidth: "650px",
                    borderCollapse: "collapse",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr style={{ background: "#eff6f6" }}>
                      {[
                        "DATE",
                        "CATEGORY",
                        "DESCRIPTION",
                        "AMOUNT",
                        "RECEIPT",
                      ].map((heading) => (
                        <th
                          key={heading}
                          style={{
                            padding: "12px 10px",
                            fontSize: "11px",
                            color: "#17464c",
                          }}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {expenses.map((expense) => (
                      <tr
                        key={expense.id}
                        style={{ borderBottom: "1px solid #e2ebed" }}
                      >
                        <td style={cellStyle}>{expense.date}</td>
                        <td style={cellStyle}>{expense.category}</td>
                        <td style={cellStyle}>{expense.description}</td>
                        <td style={cellStyle}>
                          {formatCurrency(expense.amount)}
                        </td>
                        <td style={cellStyle}>
                          <label
                            style={{
                              color: "#087d7c",
                              fontSize: "11px",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px",
                            }}
                          >
                            <Upload size={13} />
                            {expense.receipt
                              ? expense.receipt.name
                              : "Choose file"}
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              hidden
                              onChange={(event) =>
                                updateReceipt(
                                  expense.id,
                                  event.target.files?.[0] || null
                                )
                              }
                            />
                          </label>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Settlement totals */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "15px",
                  marginTop: "16px",
                  paddingBottom: "30px",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#174c52",
                }}
              >
                <span>Actual spent: {formatCurrency(actualSpent)}</span>

                <span style={{ color: "#087d7c" }}>
                  Cash returned: {formatCurrency(cashReturned)}
                </span>

                <span>
                  Extra payable: {formatCurrency(extraPayable)}
                </span>
              </div>

              {/* Buttons */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "25px",
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    router.push("/dashboard/iou-settlements")
                  }
                  style={cancelButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={submitButtonStyle}
                >
                  {submitting ? "Submitting..." : "Submit Settlement"}
                </button>
              </div>
            </section>
          </form>
        </main>
      </div>
    </div>
  );
}

const cellStyle: React.CSSProperties = {
  padding: "14px 10px",
  fontSize: "11px",
  color: "#45666d",
};

const cancelButtonStyle: React.CSSProperties = {
  height: "32px",
  width: "95px",
  padding: "0 12px",
  border: "1px solid #087d7c",
  borderRadius: "6px",
  background: "#fff",
  color: "#087d7c",
  fontWeight: 600,
  fontSize: "11px",
  cursor: "pointer",
};

const submitButtonStyle: React.CSSProperties = {
  height: "32px",
  width: "120px",
  padding: "0 12px",
  border: 0,
  borderRadius: "6px",
  background: "#087d7c",
  color: "#fff",
  fontWeight: 600,
  fontSize: "11px",
  cursor: "pointer",
};
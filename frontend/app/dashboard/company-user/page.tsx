
"use client";

import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  LayoutDashboard,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";

const summaryCards = [
  {
    title: "My Requests",
    count: 12,
    letter: "M",
    color: "#087d7c",
  },
  {
    title: "Pending",
    count: 3,
    letter: "P",
    color: "#e5a01b",
  },
  {
    title: "Approved",
    count: 8,
    letter: "A",
    color: "#25a69a",
  },
  {
    title: "Rejected",
    count: 1,
    letter: "R",
    color: "#e34f5d",
  },
];

const requests = [
  {
    number: "PC-2026-005",
    type: "Petty Cash",
    amount: "Rs. 5,000",
    status: "Approved",
    date: "2026-10-25",
  },
  {
    number: "IOU-2026-002",
    type: "IOU Advance",
    amount: "Rs. 25,000",
    status: "Pending",
    date: "2026-10-24",
  },
  {
    number: "PC-2026-004",
    type: "Petty Cash",
    amount: "Rs. 12,500",
    status: "Rejected",
    date: "2026-10-22",
  },
];

export default function CompanyUserDashboard() {
  const router = useRouter();

  const routes: Record<string, string> = {
    Dashboard: "/dashboard/company-user",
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

  const statusStyle = (status: string) => {
    switch (status) {
      case "Approved":
        return {
          background: "#dcf5eb",
          color: "#07845e",
        };
      case "Pending":
        return {
          background: "#fff1d2",
          color: "#b77900",
        };
      default:
        return {
          background: "#ffe5e7",
          color: "#d93645",
        };
    }
  };

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Dashboard"
        onNavigate={(page) => {
          if (routes[page]) {
            router.push(routes[page]);
          }
        }}
      />

      <div className="admin-main">
        {/* Top navigation */}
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
              <p className="profile-role">
                System administrator
              </p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          {/* Page heading */}
          <div className="dashboard-title-row">
            <div>
              <h1>Company User Dashboard</h1>
            </div>
          </div>

          <h2
            style={{
              fontSize: "17px",
              color: "#073f46",
              marginTop: "20px",
              marginBottom: "28px",
            }}
          >
            Good morning, Amaya!
          </h2>

          {/* Summary cards */}
          <section
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(4, minmax(0, 1fr))",
              gap: "12px",
              marginBottom: "12px",
            }}
          >
            {summaryCards.map((card) => (
              <article
                key={card.title}
                style={{
                  background: "#fff",
                  border: "1px solid #dce8ea",
                  borderRadius: "11px",
                  padding: "13px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  minHeight: "66px",
                }}
              >
                <div
                  style={{
                    width: "25px",
                    height: "25px",
                    minWidth: "25px",
                    borderRadius: "7px",
                    background: card.color,
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                >
                  {card.letter}
                </div>

                <div>
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#789096",
                      marginBottom: "4px",
                    }}
                  >
                    {card.title}
                  </p>

                  <h3
                    style={{
                      fontSize: "18px",
                      color: "#073f46",
                      fontWeight: 700,
                    }}
                  >
                    {card.count}
                  </h3>
                </div>
              </article>
            ))}
          </section>

          {/* Recent requests and quick actions */}
          <section
            style={{
              background: "#fff",
              border: "1px solid #dce8ea",
              borderRadius: "11px",
              padding: "12px 14px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <h3
                style={{
                  fontSize: "13px",
                  color: "#073f46",
                }}
              >
                Recent requests
              </h3>

              <button
                type="button"
                onClick={() =>
                  router.push("/dashboard/requests/new")
                }
                style={primaryButtonStyle}
              >
                + New Request
              </button>
            </div>

            {/* Requests table */}
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  minWidth: "600px",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr style={{ background: "#eff6f6" }}>
                    {[
                      "REQUEST NO.",
                      "TYPE",
                      "AMOUNT",
                      "STATUS",
                      "DATE",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={tableHeaderStyle}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => (
                    <tr
                      key={request.number}
                      style={{
                        borderBottom: "1px solid #e4ecee",
                      }}
                    >
                      <td style={tableCellStyle}>
                        {request.number}
                      </td>

                      <td style={tableCellStyle}>
                        {request.type}
                      </td>

                      <td style={tableCellStyle}>
                        {request.amount}
                      </td>

                      <td style={tableCellStyle}>
                        <span
                          style={{
                            ...statusStyle(request.status),
                            padding: "4px 10px",
                            borderRadius: "20px",
                            fontSize: "10px",
                            fontWeight: 600,
                          }}
                        >
                          {request.status}
                        </span>
                      </td>

                      <td style={tableCellStyle}>
                        {request.date}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Quick actions */}
            <div
              style={{
                borderTop: "1px solid #e4ecee",
                marginTop: "20px",
                paddingTop: "16px",
              }}
            >
              <h3
                style={{
                  fontSize: "12px",
                  color: "#073f46",
                  marginBottom: "12px",
                }}
              >
                Quick actions
              </h3>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(3, minmax(0, 1fr))",
                  gap: "12px",
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    router.push("/dashboard/requests/new")
                  }
                  style={quickActionStyle}
                >
                  <span style={quickIconStyle("#087d7c")}>
                    P
                  </span>
                  Petty Cash Request
                </button>

                <button
                  type="button"
                  onClick={() =>
                    router.push("/dashboard/requests/iou")
                  }
                  style={quickActionStyle}
                >
                  <span style={quickIconStyle("#25a69a")}>
                    I
                  </span>
                  IOU Request
                </button>

                <button
                  type="button"
                  onClick={() =>
                    router.push("/dashboard/reports")
                  }
                  style={quickActionStyle}
                >
                  <span style={quickIconStyle("#4b91c9")}>
                    M
                  </span>
                  My Reports
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

const primaryButtonStyle: React.CSSProperties = {
  height: "27px",
  padding: "0 15px",
  border: 0,
  borderRadius: "6px",
  background: "#087d7c",
  color: "#fff",
  fontSize: "10px",
  fontWeight: 600,
  cursor: "pointer",
};

const tableHeaderStyle: React.CSSProperties = {
  padding: "10px 9px",
  fontSize: "10px",
  color: "#17464c",
};

const tableCellStyle: React.CSSProperties = {
  padding: "13px 9px",
  fontSize: "10px",
  color: "#45666d",
};

const quickActionStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "10px",
  minHeight: "44px",
  background: "#eaf7f5",
  border: "1px solid #dcebe8",
  borderRadius: "8px",
  color: "#174c52",
  fontSize: "10px",
  fontWeight: 600,
  cursor: "pointer",
  textAlign: "left",
};

const quickIconStyle = (
  background: string
): React.CSSProperties => ({
  width: "23px",
  height: "23px",
  minWidth: "23px",
  borderRadius: "7px",
  background,
  color: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "11px",
  fontWeight: 700,
});

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import { Search, Users, FileSpreadsheet, FileText } from "lucide-react";

import Sidebar from "@/app/components/Sidebar";

const reportTypes = [
  "Expense report",
  "Payment report",
  "Category report",
  "IOU report",
  "Ledger report",
  "Reconciliation report",
  "Audit report",
];

const previewData = [
  {
    date: "27 Oct 2026",
    paymentNo: "PAY-0231",
    category: "Stationery",
    payee: "Nimal Perera",
    amount: "2,100.00",
  },
  {
    date: "26 Oct 2026",
    paymentNo: "PAY-0230",
    category: "IOU advance",
    payee: "Kasun Silva",
    amount: "8,000.00",
  },
  {
    date: "25 Oct 2026",
    paymentNo: "PAY-0229",
    category: "Services",
    payee: "Waste collection",
    amount: "1,800.00",
  },
  {
    date: "24 Oct 2026",
    paymentNo: "PAY-0228",
    category: "Reimbursement",
    payee: "Sanduni Fernando",
    amount: "950.00",
  },
];

export default function AuditReportsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedReport, setSelectedReport] = useState("Payment report");

  const handleNavigate = (page: string) => {
    navigate(router, page);
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="Reports and Export" onNavigate={handleNavigate} />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand"></div>

          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search"
            />
          </label>

          <div className="admin-profile">
            <div className="profile-avatar">
              <Users size={17} />
            </div>

            <div>
              <p className="profile-name">Auditor</p>
              <p className="profile-role">Audit & Compliance</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="dashboard-title-row">
            <div>
              <h1>Reports and Export</h1>
              <p className="dashboard-subtitle">
                View or export reports for audit.
              </p>
            </div>
          </div>

          <div className="audit-reports-layout">
            <section className="dashboard-panel">
              <div className="panel-heading">
                <h2>Report type</h2>
              </div>

              <div className="audit-report-nav">
                {reportTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSelectedReport(type)}
                    className={`audit-report-tab ${
                      selectedReport === type ? "active" : ""
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </section>

            <div className="audit-reports-stack">
              <section className="dashboard-panel">
                <div className="panel-heading">
                  <h2>{selectedReport}</h2>
                </div>

                <div className="audit-filters-4">
                  <select className="audit-select">
                    <option>Bellvantage (Pvt) Ltd</option>
                  </select>
                  <select className="audit-select">
                    <option>All departments</option>
                  </select>
                  <select className="audit-select">
                    <option>All categories</option>
                  </select>
                  <select className="audit-select">
                    <option>1 Oct 2026 to 27 Oct 2026</option>
                  </select>
                </div>

                <div className="audit-export-row">
                  <button type="button" className="audit-btn-primary">
                    <FileSpreadsheet size={15} />
                    Export to Excel
                  </button>
                  <button type="button" className="audit-btn-ghost">
                    <FileText size={15} />
                    Export to PDF
                  </button>
                </div>
              </section>

              <section className="dashboard-panel">
                <div className="panel-heading">
                  <h2>Preview</h2>
                </div>

                <div className="audit-table-wrap">
                  <table className="audit-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Payment no.</th>
                        <th>Category</th>
                        <th>Payee</th>
                        <th className="audit-num">Amount (Rs.)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((row) => (
                        <tr key={row.paymentNo}>
                          <td>{row.date}</td>
                          <td>
                            <b>{row.paymentNo}</b>
                          </td>
                          <td>{row.category}</td>
                          <td>{row.payee}</td>
                          <td className="audit-num">{row.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="audit-footer-note">Total: Rs. 12,850.00</p>
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
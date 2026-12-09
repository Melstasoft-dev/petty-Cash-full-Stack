"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import {
  Search,
  Users,
  ArrowLeftRight,
  Banknote,
  Clock,
  AlertTriangle,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";

const statCards = [
  {
    title: "Transactions this month",
    value: "214",
    icon: ArrowLeftRight,
    color: "teal",
  },
  {
    title: "Payments this month",
    value: "Rs. 130,700",
    icon: Banknote,
    color: "dark",
  },
  {
    title: "Open IOUs",
    value: "7",
    icon: Clock,
    color: "mint",
  },
  {
    title: "Flagged activities",
    value: "3",
    icon: AlertTriangle,
    color: "amber",
  },
];

const unusualActivities = [
  "IOU open for more than 30 days (IOU-0049)",
  "Payment without a voucher file (PAY-0229)",
  "Request rejected and resubmitted 3 times (PCR-2026-0372)",
];

const categorySpending = [
  { name: "Stationery", percent: 80, amount: "Rs. 52,000" },
  { name: "Transport", percent: 55, amount: "Rs. 36,000" },
  { name: "Fuel", percent: 40, amount: "Rs. 26,500" },
  { name: "Refreshments", percent: 25, amount: "Rs. 12,100" },
];

const recentPayments = [
  {
    paymentNo: "PAY-0231",
    payee: "Nimal Perera",
    category: "Stationery",
    amount: "2,100.00",
    date: "27 Oct 2026",
  },
  {
    paymentNo: "PAY-0230",
    payee: "Kasun Silva",
    category: "IOU advance",
    amount: "8,000.00",
    date: "26 Oct 2026",
  },
  {
    paymentNo: "PAY-0229",
    payee: "Waste collection",
    category: "Services",
    amount: "1,800.00",
    date: "25 Oct 2026",
  },
];

export default function AuditDashboardPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");

  const handleNavigate = (page: string) => {
    navigate(router, page);
  };

  return (
    <div className="admin-layout">
      <Sidebar activePage="Dashboard" onNavigate={handleNavigate} />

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
              <h1>Audit Dashboard</h1>
              <p className="dashboard-subtitle">
                Transactions, payments, open IOUs, and unusual activity.
              </p>
            </div>
          </div>

          <section className="summary-grid">
            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <article className="summary-card" key={card.title}>
                  <div className={`summary-icon ${card.color}`}>
                    <Icon size={20} />
                  </div>

                  <div className="summary-details">
                    <p>{card.title}</p>
                    <h2>{card.value}</h2>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="audit-panels-equal">
            <article className="dashboard-panel">
              <div className="panel-heading">
                <h2>Unusual activity</h2>
              </div>

              <div className="audit-flag-list">
                {unusualActivities.map((item) => (
                  <div className="audit-flag-item" key={item}>
                    <span>{item}</span>
                    <span className="audit-badge-warn">Review</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="dashboard-panel">
              <div className="panel-heading">
                <h2>Spending by category</h2>
              </div>

              <div className="audit-category-grid">
                {categorySpending.map((cat) => (
                  <div key={cat.name} style={{ display: "contents" }}>
                    <span>{cat.name}</span>
                    <div className="audit-bar-track">
                      <i
                        className="audit-bar-fill"
                        style={{ width: `${cat.percent}%` }}
                      />
                    </div>
                    <b className="audit-num">{cat.amount}</b>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <h2>Recent payments</h2>
            </div>

            <div className="audit-table-wrap">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Payment no.</th>
                    <th>Payee</th>
                    <th>Category</th>
                    <th className="audit-num">Amount (Rs.)</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map((row) => (
                    <tr key={row.paymentNo}>
                      <td>
                        <b>{row.paymentNo}</b>
                      </td>
                      <td>{row.payee}</td>
                      <td>{row.category}</td>
                      <td className="audit-num">{row.amount}</td>
                      <td>{row.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
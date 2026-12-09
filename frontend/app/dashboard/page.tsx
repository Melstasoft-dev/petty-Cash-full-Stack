
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import {
  Search,
  Building2,
  Users,
  Network,
  Wallet,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

import Sidebar from "../components/Sidebar";

const summaryCards = [
  {
    title: "Companies",
    icon: Building2,
    color: "teal",
  },
  {
    title: "Users",
    icon: Users,
    color: "dark",
  },
  {
    title: "Departments",
    icon: Network,
    color: "mint",
  },
  {
    title: "Accounts",
    icon: Wallet,
    color: "amber",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");

 const handleNavigate = (page: string) => {
  navigate(router, page);
};

  return (
    <div className="admin-layout">
      <Sidebar
  activePage="Dashboard"
  onNavigate={handleNavigate}
/>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand"></div>

          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              aria-label="Search"
            />
          </label>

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
          <div className="dashboard-title-row">
            <div>
              <h1>Admin Dashboard</h1>
              <p className="dashboard-subtitle">
                Manage your petty cash workspace.
              </p>
            </div>
          </div>

          <section className="summary-grid">
            {summaryCards.map((card) => {
              const Icon = card.icon;

              return (
                <article
                  className="summary-card"
                  key={card.title}
                >
                  <div className={`summary-icon ${card.color}`}>
                    <Icon size={20} />
                  </div>

                  <div className="summary-details">
                    <p>{card.title}</p>
                    <h2>—</h2>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="dashboard-panels">
            <article className="dashboard-panel request-panel">
              <div className="panel-heading">
                <div>
                  <h2>Request Overview</h2>
                  <p>Requests by month</p>
                </div>
              </div>

              <div className="empty-chart">
                <div className="empty-state-icon">
                  <RefreshCw size={24} />
                </div>

                <p>No request data available</p>

                <span>
                  Request statistics will appear here when data is available.
                </span>
              </div>
            </article>

            <article className="dashboard-panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent Activity</h2>
                  <p>Latest workspace updates</p>
                </div>
              </div>

              <div className="empty-activity">
                <div className="activity-empty-icon">
                  <CheckCircle2 size={23} />
                </div>

                <p>No recent activity</p>

                <span>
                  New requests, payments and other updates will appear here.
                </span>
              </div>
            </article>
          </section>

          <section className="dashboard-panel coming-soon-panel">
            <div className="empty-state-icon">
              <CheckCircle2 size={24} />
            </div>

            <h2>Workspace</h2>

            <p>
              Select a page from the sidebar to manage your workspace.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, Plus, Wallet } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../utils/session";
import { navigate } from "../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiAccount = {
  account_id: number;
  department_id: number;
  department_code: string;
  department_status: string;
  company_id: number;
  company_name: string;
  company_code: string;
  opening_balance: string | number;
  current_balance: string | number;
  created_at: string;
};

type AccountRow = {
  id: number;
  code: string;
  department: string;
  company: string;
  openingBalance: number;
  currentBalance: number;
  status: "Active" | "Inactive";
};

function formatCurrency(amount: number) {
  return `Rs. ${Number(amount || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PettyCashAccountPage() {
  const router = useRouter();

  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  // Top-up modal state
  const [topUpTarget, setTopUpTarget] = useState<AccountRow | null>(null);
  const [topUpAmount, setTopUpAmount] = useState("");
  const [topUpRef, setTopUpRef] = useState("");
  const [topUpRemarks, setTopUpRemarks] = useState("");
  const [topUpSubmitting, setTopUpSubmitting] = useState(false);
  const [topUpError, setTopUpError] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const session = getActiveSession();
      setProfileName(session.fullName);
      setProfileRole(session.roleLabel);

      const res = await fetch(`${API_BASE_URL}/api/accounts`, {
        headers: getAuthHeaders(session.token),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || "Failed to load petty cash accounts.");
        return;
      }

      const rows: AccountRow[] = (data.accounts || []).map(
        (acc: ApiAccount) => ({
          id: Number(acc.account_id),
          code: `PCA-${acc.account_id}`,
          department: acc.department_code || `Dept #${acc.department_id}`,
          company: acc.company_name
            ? `${acc.company_name}${
                acc.company_code ? ` (${acc.company_code})` : ""
              }`
            : `Company #${acc.company_id}`,
          openingBalance: Number(acc.opening_balance || 0),
          currentBalance: Number(acc.current_balance || 0),
          status:
            String(acc.department_status || "ACTIVE").toUpperCase() === "ACTIVE"
              ? "Active"
              : "Inactive",
        })
      );

      setAccounts(rows);
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const filteredAccounts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesSearch =
        account.code.toLowerCase().includes(term) ||
        account.department.toLowerCase().includes(term) ||
        account.company.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || account.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [accounts, search, statusFilter]);

  function openTopUpModal(account: AccountRow) {
    setTopUpTarget(account);
    setTopUpAmount("");
    setTopUpRef("");
    setTopUpRemarks("");
    setTopUpError("");
  }

  async function handleTopUpSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topUpTarget) return;
    setTopUpError("");

    const numericAmount = Number(topUpAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setTopUpError("Please enter a valid top-up amount greater than 0.");
      return;
    }

    setTopUpSubmitting(true);
    try {
      const { token } = getActiveSession();
      const res = await fetch(
        `${API_BASE_URL}/api/accounts/${topUpTarget.id}/topup`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(token),
          },
          body: JSON.stringify({
            amount: numericAmount,
            reference_no: topUpRef.trim() || undefined,
            remarks: topUpRemarks.trim() || undefined,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setTopUpError(data.message || "Failed to top up account.");
        return;
      }

      const nextBalance = Number(
        data.account?.current_balance ??
          topUpTarget.currentBalance + numericAmount
      );

      setAccounts((prev) =>
        prev.map((row) =>
          row.id === topUpTarget.id
            ? { ...row, currentBalance: nextBalance }
            : row
        )
      );
      setTopUpTarget(null);
    } catch {
      setTopUpError("Unable to connect to backend server.");
    } finally {
      setTopUpSubmitting(false);
    }
  }

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Petty Cash Accounts"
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
              aria-label="Search anything"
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

        <main className="dashboard-content account-page">
          <h1>Petty Cash Account Management</h1>

          <section className="account-card">
            <div className="account-card-heading">
              <h2>Petty Cash Account Management</h2>

              <button
                type="button"
                className="account-add-button"
                onClick={() => router.push("/dashboard/accounts/add")}
              >
                <Plus size={14} />
                Add Account
              </button>
            </div>

            <div className="account-toolbar">
              <label className="account-search">
                <Search size={13} />
                <input
                  type="search"
                  placeholder="Search company or department..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search accounts"
                />
              </label>

              <label className="account-status-filter">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter by status"
                >
                  <option value="All">All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>

            {errorMsg && (
              <p
                style={{
                  color: "#e04b4b",
                  fontSize: "12px",
                  margin: "0 0 12px",
                }}
              >
                {errorMsg}
              </p>
            )}

            <div className="account-table-wrapper">
              <table className="account-table">
                <thead>
                  <tr>
                    <th>Account ID</th>
                    <th>Company</th>
                    <th>Department</th>
                    <th>Opening Balance</th>
                    <th>Current Balance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="account-empty">
                        Loading petty cash accounts...
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((account) => (
                      <tr key={account.id}>
                        <td className="account-name-cell">{account.code}</td>
                        <td>{account.company}</td>
                        <td>{account.department}</td>
                        <td>{formatCurrency(account.openingBalance)}</td>
                        <td>{formatCurrency(account.currentBalance)}</td>
                        <td>
                          <span
                            className={`account-status ${
                              account.status === "Active"
                                ? "account-status-active"
                                : "account-status-inactive"
                            }`}
                          >
                            {account.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="account-edit-button"
                            title={`Top up ${account.department}`}
                            aria-label={`Top up ${account.department}`}
                            onClick={() => openTopUpModal(account)}
                          >
                            <Wallet size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!loading && filteredAccounts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="account-empty">
                        No accounts found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {!loading && (
              <p className="account-count">
                Showing {filteredAccounts.length} of {accounts.length} accounts
              </p>
            )}
          </section>
        </main>
      </div>

      {topUpTarget && (
        <div
          className="role-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setTopUpTarget(null);
          }}
        >
          <section
            className="role-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="topup-modal-title"
          >
            <h2 id="topup-modal-title">
              Top Up Float — {topUpTarget.department}
            </h2>

            <form onSubmit={handleTopUpSubmit}>
              <label>
                Amount (LKR) <span>*</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 25000.00"
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  required
                />
              </label>

              <label>
                Reference No
                <input
                  type="text"
                  placeholder="Optional voucher or transfer ref"
                  value={topUpRef}
                  onChange={(e) => setTopUpRef(e.target.value)}
                />
              </label>

              <label>
                Remarks
                <textarea
                  rows={2}
                  placeholder="Optional float top-up note"
                  value={topUpRemarks}
                  onChange={(e) => setTopUpRemarks(e.target.value)}
                />
              </label>

              {topUpError && <p className="role-form-error">{topUpError}</p>}

              <div className="role-modal-actions">
                <button
                  type="button"
                  className="role-cancel-button"
                  onClick={() => setTopUpTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="role-primary-button"
                  disabled={topUpSubmitting}
                >
                  {topUpSubmitting ? "Topping up..." : "Add Float"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
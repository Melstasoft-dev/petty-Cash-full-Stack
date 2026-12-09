"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type DepartmentOption = {
  department_id: number;
  company_id: number;
  code: string;
  status: string;
  company_name?: string;
  company_code?: string;
  license_status?: string;
};

export default function AddPettyCashAccountPage() {
  const router = useRouter();

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [openingBalance, setOpeningBalance] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [remarks, setRemarks] = useState("");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function loadDepartments() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/accounts`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || "Failed to load departments.");
          return;
        }

        const activeDepts: DepartmentOption[] = (data.departments || []).filter(
          (d: DepartmentOption) =>
            String(d.status || "").toUpperCase() === "ACTIVE" &&
            String(d.license_status || "APPROVED").toUpperCase() === "APPROVED"
        );
        setDepartments(activeDepts);
        if (activeDepts.length > 0) {
          setDepartmentId(String(activeDepts[0].department_id));
        }
      } catch {
        setError("Unable to connect to backend server.");
      }
    }

    loadDepartments();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const numericOpening = Number(openingBalance);
    if (!departmentId || !Number.isFinite(numericOpening) || numericOpening < 0) {
      setError("Please select a department and enter a valid opening balance.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const res = await fetch(`${API_BASE_URL}/api/accounts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          department_id: Number(departmentId),
          opening_balance: numericOpening,
          reference_no: referenceNo.trim() || undefined,
          remarks: remarks.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to create petty cash account.");
        return;
      }

      router.push("/dashboard/accounts");
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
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

          <div className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search anything"
            />
          </div>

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

        <main className="dashboard-content add-account-page">
          <h1>Add Petty Cash Account</h1>

          <form className="add-account-card" onSubmit={handleSubmit}>
            <h2>Add Petty Cash Account</h2>

            <div className="add-account-section-title">FORM DETAILS</div>

            <div className="add-account-grid">
              <div className="add-account-field">
                <label htmlFor="accountDept">
                  Department <span>*</span>
                </label>

                <select
                  id="accountDept"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  required
                >
                  <option value="">Select department</option>
                  {departments.map((dept) => (
                    <option
                      key={dept.department_id}
                      value={String(dept.department_id)}
                    >
                      {dept.company_name ? `${dept.company_name} — ` : ""}
                      {dept.code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="add-account-field">
                <label htmlFor="openingBalance">
                  Opening balance (LKR) <span>*</span>
                </label>

                <input
                  id="openingBalance"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  required
                />
              </div>

              <div className="add-account-field">
                <label htmlFor="referenceNo">Reference No</label>

                <input
                  id="referenceNo"
                  type="text"
                  placeholder="e.g. OPEN-FIN-01"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                />
              </div>

              <div className="add-account-field">
                <label htmlFor="accountRemarks">Remarks</label>

                <input
                  id="accountRemarks"
                  type="text"
                  placeholder="Optional float notes"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <p
                style={{
                  color: "#e04b4b",
                  fontSize: "12px",
                  margin: "12px 0 0",
                }}
              >
                {error}
              </p>
            )}

            <div className="add-account-actions">
              <button
                type="button"
                className="add-account-cancel"
                onClick={() => router.push("/dashboard/accounts")}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="add-account-submit"
                disabled={submitting}
              >
                {submitting ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
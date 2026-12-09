"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Users } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession } from "../../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function AddCompanyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditing = Boolean(editId);

  const [companyName, setCompanyName] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [initialDeptCode, setInitialDeptCode] = useState("HQ");
  const [status, setStatus] = useState("Active");
  const [licenseStatus, setLicenseStatus] = useState("PENDING_APPROVAL");
  const [createdBy, setCreatedBy] = useState("Current admin user");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);
    setCreatedBy(session.fullName);

    if (!editId) return;

    async function loadExistingCompany() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/companies`, {
          headers: session.token
            ? { Authorization: `Bearer ${session.token}` }
            : {},
        });
        const data = await res.json();
        if (!res.ok) return;

        const target = (data.companies || []).find(
          (c: { company_id: number }) => Number(c.company_id) === Number(editId)
        );
        if (target) {
          setCompanyName(target.name || "");
          setCompanyCode(target.code || "");
          setStatus(
            String(target.status || "ACTIVE").toUpperCase() === "ACTIVE"
              ? "Active"
              : "Inactive"
          );
          setLicenseStatus(target.license_status || "APPROVED");
        }
      } catch {
        // Ignore load error; user can still type
      }
    }

    loadExistingCompany();
  }, [editId]);

  function handleNavigate(page: string) {
    const routes: Record<string, string> = {
      Dashboard: "/dashboard",
      Users: "/dashboard/users",
      "Roles & Permissions": "/dashboard/roles",
      Companies: "/dashboard/companies",
      Departments: "/dashboard/departments",
    };

    if (routes[page]) {
      router.push(routes[page]);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!companyName.trim() || !companyCode.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const endpoint = isEditing
        ? `${API_BASE_URL}/api/companies/${editId}`
        : `${API_BASE_URL}/api/companies`;
      const method = isEditing ? "PUT" : "POST";

      const payload = isEditing
        ? {
            name: companyName.trim(),
            code: companyCode.trim().toUpperCase(),
            status: status.toUpperCase(),
          }
        : {
            name: companyName.trim(),
            code: companyCode.trim().toUpperCase(),
            initial_department_code:
              initialDeptCode.trim().toUpperCase() || "HQ",
          };

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save company.");
        setSubmitting(false);
        return;
      }

      if (!isEditing) {
        setNotice(
          data.message ||
            "Company submitted and queued for platform approval before activation."
        );
      }

      router.push("/dashboard/companies");
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

  const pageTitle = isEditing ? "Edit Company" : "Add Company";

  return (
    <div className="admin-layout">
      <Sidebar activePage="Companies" onNavigate={handleNavigate} />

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

        <main className="dashboard-content add-company-page">
          <h1>{pageTitle}</h1>

          <section className="add-company-card">
            <h2>{pageTitle}</h2>

            <div className="add-company-section-label">FORM DETAILS</div>

            <form onSubmit={handleSubmit}>
              <div className="add-company-grid">
                <div className="add-company-field">
                  <label htmlFor="companyName">
                    Company name <span>*</span>
                  </label>

                  <input
                    id="companyName"
                    type="text"
                    placeholder="Enter company name"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                    required
                  />
                </div>

                <div className="add-company-field">
                  <label htmlFor="companyCode">
                    Company code <span>*</span>
                  </label>

                  <input
                    id="companyCode"
                    type="text"
                    placeholder="e.g. BV001"
                    value={companyCode}
                    onChange={(event) =>
                      setCompanyCode(event.target.value.toUpperCase())
                    }
                    required
                  />
                </div>

                {!isEditing ? (
                  <div className="add-company-field">
                    <label htmlFor="initialDeptCode">
                      Initial department code
                    </label>

                    <input
                      id="initialDeptCode"
                      type="text"
                      placeholder="HQ"
                      value={initialDeptCode}
                      onChange={(event) =>
                        setInitialDeptCode(event.target.value.toUpperCase())
                      }
                    />
                  </div>
                ) : (
                  <div className="add-company-field">
                    <label htmlFor="companyStatus">
                      Status <span>*</span>
                    </label>

                    <select
                      id="companyStatus"
                      value={status}
                      disabled={licenseStatus !== "APPROVED"}
                      onChange={(event) => setStatus(event.target.value)}
                      required
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                )}

                <div className="add-company-field">
                  <label htmlFor="createdBy">Created by</label>

                  <select
                    id="createdBy"
                    value={createdBy}
                    onChange={(event) => setCreatedBy(event.target.value)}
                  >
                    <option value={createdBy}>{createdBy}</option>
                  </select>
                </div>
              </div>

              {!isEditing && (
                <p className="text-xs text-slate-600 mt-3">
                  Note: Newly created companies are sent to the platform owner
                  for approval before they become active.
                </p>
              )}

              {notice && <p className="mt-3 text-sm text-teal-800">{notice}</p>}
              {error && <p className="add-company-error">{error}</p>}

              <div className="add-company-actions">
                <button
                  type="button"
                  className="add-company-cancel"
                  onClick={() => router.push("/dashboard/companies")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-company-submit"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : isEditing
                    ? "Save Changes"
                    : "Create"}
                </button>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}

export default function AddCompanyPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-layout">
          <main className="dashboard-content add-company-page">
            <p>Loading company form...</p>
          </main>
        </div>
      }
    >
      <AddCompanyForm />
    </Suspense>
  );
}
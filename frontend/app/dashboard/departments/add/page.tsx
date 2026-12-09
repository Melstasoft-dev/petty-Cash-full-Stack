"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Users } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession } from "../../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type CompanyOption = {
  company_id: number;
  name: string;
  code: string;
  status: string;
  license_status?: string;
};

function AddDepartmentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditing = Boolean(editId);

  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [departmentCode, setDepartmentCode] = useState("");
  const [status, setStatus] = useState("Active");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function loadDepartmentsAndCompanies() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/departments`, {
          headers: session.token
            ? { Authorization: `Bearer ${session.token}` }
            : {},
        });
        const data = await res.json();
        if (!res.ok) return;

        const loadedCompanies: CompanyOption[] = data.companies || [];
        setCompanies(loadedCompanies);

        if (!editId && loadedCompanies.length > 0) {
          const approvedCompany = loadedCompanies.find(
            (c) =>
              String(c.license_status || "APPROVED").toUpperCase() ===
                "APPROVED" && String(c.status || "").toUpperCase() === "ACTIVE"
          );
          const defaultComp = approvedCompany || loadedCompanies[0];
          setCompanyId(String(defaultComp.company_id));
        }

        if (editId) {
          const target = (data.departments || []).find(
            (d: { department_id: number }) =>
              Number(d.department_id) === Number(editId)
          );
          if (target) {
            setCompanyId(String(target.company_id));
            setDepartmentCode(target.code || "");
            setDepartmentName(target.code || "");
            setStatus(
              String(target.status || "ACTIVE").toUpperCase() === "ACTIVE"
                ? "Active"
                : "Inactive"
            );
          }
        }
      } catch {
        // Ignore load error; user can still interact with form
      }
    }

    loadDepartmentsAndCompanies();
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

    const resolvedCode = (departmentCode.trim() || departmentName.trim())
      .trim()
      .toUpperCase();

    if (!companyId || !resolvedCode) {
      setError("Please select a company and enter a department code.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const endpoint = isEditing
        ? `${API_BASE_URL}/api/departments/${editId}`
        : `${API_BASE_URL}/api/departments`;
      const method = isEditing ? "PUT" : "POST";

      const payload = isEditing
        ? {
            code: resolvedCode,
            status: status.toUpperCase(),
          }
        : {
            company_id: Number(companyId),
            code: resolvedCode,
            status: status.toUpperCase(),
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
        setError(data.message || "Failed to save department.");
        setSubmitting(false);
        return;
      }

      router.push("/dashboard/departments");
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

  const pageTitle = isEditing ? "Edit Department" : "Add Department";

  return (
    <div className="admin-layout">
      <Sidebar activePage="Departments" onNavigate={handleNavigate} />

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

        <main className="dashboard-content add-department-page">
          <h1>{pageTitle}</h1>

          <section className="add-department-card">
            <h2>{pageTitle}</h2>

            <div className="add-department-section-label">FORM DETAILS</div>

            <form onSubmit={handleSubmit}>
              <div className="add-department-grid">
                <div className="add-department-field">
                  <label htmlFor="departmentCompany">
                    Company <span>*</span>
                  </label>
                  <select
                    id="departmentCompany"
                    value={companyId}
                    disabled={isEditing}
                    onChange={(event) => setCompanyId(event.target.value)}
                    required
                  >
                    <option value="">Select company</option>
                    {companies.map((comp) => {
                      const isApproved =
                        String(comp.license_status || "APPROVED").toUpperCase() ===
                          "APPROVED" &&
                        String(comp.status || "").toUpperCase() === "ACTIVE";
                      return (
                        <option
                          key={comp.company_id}
                          value={String(comp.company_id)}
                        >
                          {comp.name} ({comp.code})
                          {!isApproved
                            ? ` — ${comp.license_status || comp.status}`
                            : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="add-department-field">
                  <label htmlFor="departmentName">
                    Department label / name
                  </label>
                  <input
                    id="departmentName"
                    type="text"
                    placeholder="e.g. Finance or FIN"
                    value={departmentName}
                    onChange={(event) => {
                      const val = event.target.value;
                      setDepartmentName(val);
                      if (!departmentCode.trim()) {
                        setDepartmentCode(
                          val
                            .trim()
                            .toUpperCase()
                            .replace(/[^A-Z0-9_-]/g, "")
                            .slice(0, 20)
                        );
                      }
                    }}
                  />
                </div>

                <div className="add-department-field">
                  <label htmlFor="departmentCode">
                    Department code <span>*</span>
                  </label>
                  <input
                    id="departmentCode"
                    type="text"
                    placeholder="e.g. FIN01"
                    value={departmentCode}
                    onChange={(event) =>
                      setDepartmentCode(event.target.value.toUpperCase())
                    }
                    required
                  />
                </div>

                <div className="add-department-field">
                  <label htmlFor="departmentStatus">
                    Status <span>*</span>
                  </label>
                  <select
                    id="departmentStatus"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    required
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {error && <p className="add-department-error">{error}</p>}

              <div className="add-department-actions">
                <button
                  type="button"
                  className="add-department-cancel"
                  onClick={() => router.push("/dashboard/departments")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-department-submit"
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

export default function AddDepartmentPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-layout">
          <main className="dashboard-content add-department-page">
            <p>Loading department form...</p>
          </main>
        </div>
      }
    >
      <AddDepartmentForm />
    </Suspense>
  );
}
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Users as UsersIcon } from "lucide-react";
import Sidebar from "../../../components/Sidebar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type CompanyOption = {
  company_id: number;
  name: string;
  code: string;
};

type DepartmentOption = {
  department_id: number;
  company_id: number;
  code: string;
};

type RoleOption = {
  role_id: number;
  role_name: string;
};

function toDisplayStatus(raw?: string): string {
  const upper = String(raw || "ACTIVE").toUpperCase();
  if (upper === "PENDING") return "Pending";
  if (upper === "INACTIVE") return "Inactive";
  return "Active";
}

function AddUserFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditMode = Boolean(editId);

  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);

  const [form, setForm] = useState({
    fullName: "",
    employeeNumber: "",
    email: "",
    contactNumber: "",
    companyId: "",
    departmentId: "",
    password: "",
    confirmPassword: "",
    role: "Company User",
    status: "Active",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("petty_cash_token");
    if (!token) {
      router.push("/");
      return;
    }

    fetch(`${API_URL}/users/meta`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.companies)) {
          setCompanies(data.companies);
          if (!isEditMode && data.companies.length > 0) {
            setForm((prev) => ({
              ...prev,
              companyId: String(data.companies[0].company_id),
            }));
          }
        }
        if (Array.isArray(data.departments)) {
          setDepartments(data.departments);
        }
        if (Array.isArray(data.roles)) {
          setRoles(data.roles);
        }
      })
      .catch(() => {
        setError("Failed to load companies and departments.");
      });
  }, [router, isEditMode]);

  useEffect(() => {
    if (!editId) return;
    const token = localStorage.getItem("petty_cash_token");
    if (!token) return;

    fetch(`${API_URL}/users/${editId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Failed to load user.");
        }
        const u = data.user;
        setForm({
          fullName: u.full_name || "",
          employeeNumber: u.epf_no || "",
          email: u.email || "",
          contactNumber: u.contact_no || "",
          companyId: u.company_id ? String(u.company_id) : "",
          departmentId: u.department_id ? String(u.department_id) : "",
          password: "",
          confirmPassword: "",
          role: u.role_name || "Company User",
          status: toDisplayStatus(u.status),
        });
      })
      .catch((err) => {
        setError(err.message || "Could not load user details.");
      });
  }, [editId]);

  const filteredDepartments = departments.filter(
    (d) => !form.companyId || String(d.company_id) === String(form.companyId)
  );

  function updateField(field: keyof typeof form, value: string) {
    setForm((previous) => {
      if (field === "companyId") {
        return { ...previous, companyId: value, departmentId: "" };
      }
      return { ...previous, [field]: value };
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!isEditMode || form.password || form.confirmPassword) {
      if (form.password !== form.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (form.password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem("petty_cash_token");
      const endpoint = isEditMode
        ? `${API_URL}/users/${editId}`
        : `${API_URL}/users`;
      const method = isEditMode ? "PUT" : "POST";

      const payload: Record<string, unknown> = {
        full_name: form.fullName.trim(),
        epf_no: form.employeeNumber.trim(),
        email: form.email.trim(),
        contact_no: form.contactNumber.trim() || null,
        company_id: form.companyId ? Number(form.companyId) : undefined,
        department_id: form.departmentId
          ? Number(form.departmentId)
          : undefined,
        role: form.role,
        status: form.status.toUpperCase(),
      };

      if (form.password) {
        payload.password = form.password;
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to save user.");
        setSubmitting(false);
        return;
      }

      router.push("/dashboard/users");
    } catch {
      setError("Cannot reach backend server on port 5000.");
      setSubmitting(false);
    }
  }

  function handleNavigate(page: string) {
    if (page === "Dashboard") {
      router.push("/dashboard");
    } else if (page === "Users") {
      router.push("/dashboard/users");
    }
  }

  const pageTitle = isEditMode ? "Edit User" : "Add User";

  return (
    <div className="admin-layout">
      <Sidebar activePage="Users" onNavigate={handleNavigate} />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand" />

          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search"
            />
          </label>

          <div className="admin-profile">
            <div className="profile-avatar">
              <UsersIcon size={17} />
            </div>
            <div>
              <p className="profile-name">Admin User</p>
              <p className="profile-role">System administrator</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content add-user-page">
          <h1>{pageTitle}</h1>

          <section className="add-user-card">
            <h2>{pageTitle}</h2>

            <div className="form-section-label">FORM DETAILS</div>

            <form onSubmit={handleSubmit}>
              <div className="add-user-grid">
                <div className="add-user-field">
                  <label htmlFor="fullName">
                    Full name <span>*</span>
                  </label>
                  <input
                    id="fullName"
                    value={form.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="add-user-field">
                  <label htmlFor="employeeNumber">
                    Employee number <span>*</span>
                  </label>
                  <input
                    id="employeeNumber"
                    value={form.employeeNumber}
                    onChange={(e) =>
                      updateField("employeeNumber", e.target.value)
                    }
                    placeholder="Enter employee number"
                    required
                  />
                </div>

                <div className="add-user-field">
                  <label htmlFor="email">
                    Email address <span>*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="name@company.com"
                    required
                  />
                </div>

                <div className="add-user-field">
                  <label htmlFor="contactNumber">Contact number</label>
                  <input
                    id="contactNumber"
                    type="tel"
                    value={form.contactNumber}
                    onChange={(e) =>
                      updateField("contactNumber", e.target.value)
                    }
                    placeholder="Enter contact number"
                  />
                </div>

                <div className="add-user-field">
                  <label htmlFor="company">
                    Company <span>*</span>
                  </label>
                  <select
                    id="company"
                    value={form.companyId}
                    onChange={(e) => updateField("companyId", e.target.value)}
                    required
                  >
                    <option value="">Select company</option>
                    {companies.map((c) => (
                      <option key={c.company_id} value={String(c.company_id)}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="add-user-field">
                  <label htmlFor="department">
                    Department <span>*</span>
                  </label>
                  <select
                    id="department"
                    value={form.departmentId}
                    onChange={(e) =>
                      updateField("departmentId", e.target.value)
                    }
                    required
                  >
                    <option value="">Select department</option>
                    {filteredDepartments.map((d) => (
                      <option
                        key={d.department_id}
                        value={String(d.department_id)}
                      >
                        {d.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="add-user-field">
                  <label htmlFor="password">
                    Password {!isEditMode && <span>*</span>}
                  </label>
                  <input
                    id="password"
                    type="password"
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    placeholder={
                      isEditMode
                        ? "Leave blank to keep current password"
                        : "Enter password"
                    }
                    minLength={isEditMode ? undefined : 8}
                    required={!isEditMode}
                  />
                </div>

                <div className="add-user-field">
                  <label htmlFor="confirmPassword">
                    Confirm Password {!isEditMode && <span>*</span>}
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) =>
                      updateField("confirmPassword", e.target.value)
                    }
                    placeholder={
                      isEditMode
                        ? "Re-enter new password if changing"
                        : "Re-enter password"
                    }
                    minLength={isEditMode ? undefined : 8}
                    required={!isEditMode}
                  />
                </div>

                <div className="add-user-field">
                  <label htmlFor="role">
                    User Role <span>*</span>
                  </label>
                  <select
                    id="role"
                    value={form.role}
                    onChange={(e) => updateField("role", e.target.value)}
                    required
                  >
                    <option value="">Select role</option>
                    {roles.length > 0 ? (
                      roles.map((r) => (
                        <option key={r.role_id} value={r.role_name}>
                          {r.role_name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Admin">Admin</option>
                        <option value="Company User">Company User</option>
                        <option value="Financial User">Financial User</option>
                        <option value="Approver">Approver</option>
                        <option value="Auditor">Auditor</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="add-user-field">
                  <label htmlFor="status">
                    Account status <span>*</span>
                  </label>
                  <select
                    id="status"
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value)}
                    required
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {error && <p className="add-user-error">{error}</p>}

              <div className="add-user-actions">
                <button
                  className="add-user-cancel"
                  type="button"
                  onClick={() => router.push("/dashboard/users")}
                >
                  Cancel
                </button>
                <button
                  className="add-user-submit"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : isEditMode
                    ? "Update"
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

export default function AddUserPage() {
  return (
    <Suspense fallback={<div className="dashboard-content">Loading user form...</div>}>
      <AddUserFormContent />
    </Suspense>
  );
}
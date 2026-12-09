"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Users } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type CompanyOption = {
  company_id: number;
  name: string;
  code: string;
  status: string;
  license_status?: string;
};

const styles: Record<string, React.CSSProperties> = {
  page: { padding: "28px 24px" },
  heading: {
    margin: "0 0 34px",
    color: "#064b50",
    fontSize: "26px",
    fontWeight: 700,
  },
  card: {
    width: "100%",
    maxWidth: "1000px",
    minHeight: "465px",
    margin: "0 auto",
    padding: "18px 21px",
    background: "#fff",
    border: "1px solid #d9e7e8",
    borderRadius: "11px",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
  },
  cardTitle: {
    margin: "0 0 42px",
    color: "#173d46",
    fontSize: "17px",
    fontWeight: 700,
  },
  sectionLabel: {
    color: "#087d7c",
    fontSize: "10px",
    fontWeight: 700,
    paddingBottom: "12px",
    marginBottom: "18px",
    borderBottom: "1px solid #e2ebec",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    columnGap: "24px",
    rowGap: "12px",
  },
  field: { display: "flex", flexDirection: "column", gap: "7px" },
  label: { color: "#173d46", fontSize: "11px", fontWeight: 600 },
  input: {
    width: "100%",
    height: "40px",
    padding: "0 12px",
    border: "1px solid #cbdfe1",
    borderRadius: "6px",
    background: "#fff",
    color: "#294b54",
    fontSize: "11px",
    outline: "none",
    boxSizing: "border-box",
  },
  error: {
    color: "#e04b4b",
    fontSize: "12px",
    margin: "14px 0 0",
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: "10px",
    marginTop: "auto",
    paddingTop: "25px",
    borderTop: "1px solid #e2ebec",
  },
  cancelButton: {
    height: "38px",
    minWidth: "110px",
    padding: "0 20px",
    border: "1px solid #087d7c",
    borderRadius: "7px",
    background: "#fff",
    color: "#087d7c",
    fontSize: "11px",
    fontWeight: 600,
    cursor: "pointer",
  },
  createButton: {
    height: "38px",
    minWidth: "110px",
    padding: "0 20px",
    border: "1px solid #087d7c",
    borderRadius: "7px",
    background: "#087d7c",
    color: "#fff",
    fontSize: "11px",
    fontWeight: 600,
    cursor: "pointer",
  },
};

function isCompanyUsable(comp: CompanyOption) {
  return (
    String(comp.license_status || "APPROVED").toUpperCase() === "APPROVED" &&
    String(comp.status || "").toUpperCase() === "ACTIVE"
  );
}

function AddCategoryForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isEditing = Boolean(editId);

  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [costElementCode, setCostElementCode] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Active");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    const headers = getAuthHeaders(session.token);

    async function loadData() {
      try {
        const [listRes, singleRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/categories`, { headers }),
          editId
            ? fetch(`${API_BASE_URL}/api/categories/${editId}`, { headers })
            : Promise.resolve(null),
        ]);

        const listData = await listRes.json();
        if (!listRes.ok) {
          setError(listData.message || "Failed to load companies.");
          return;
        }

        const loadedCompanies: CompanyOption[] = listData.companies || [];
        setCompanies(loadedCompanies);

        if (!editId) {
          const defaultComp =
            loadedCompanies.find(isCompanyUsable) || loadedCompanies[0];
          if (defaultComp) setCompanyId(String(defaultComp.company_id));
          return;
        }

        if (singleRes) {
          const singleData = await singleRes.json();
          if (!singleRes.ok) {
            setError(singleData.message || "Failed to load category.");
            return;
          }
          const c = singleData.category;
          setCompanyId(String(c.company_id));
          setCategoryName(c.name || "");
          setCostElementCode(c.cost_element_code || "");
          setDescription(c.description || "");
          setStatus(
            String(c.status || "ACTIVE").toUpperCase() === "ACTIVE"
              ? "Active"
              : "Inactive"
          );
        }
      } catch {
        setError("Unable to connect to backend server.");
      }
    }

    loadData();
  }, [editId]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmedName = categoryName.trim();
    if (!companyId || !trimmedName) {
      setError("Please select a company and enter a category name.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const endpoint = isEditing
        ? `${API_BASE_URL}/api/categories/${editId}`
        : `${API_BASE_URL}/api/categories`;
      const method = isEditing ? "PUT" : "POST";

      const basePayload = {
        name: trimmedName,
        cost_element_code: costElementCode.trim(),
        description: description.trim(),
        status: status.toUpperCase(),
      };
      const payload = isEditing
        ? basePayload
        : { company_id: Number(companyId), ...basePayload };

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save category.");
        return;
      }

      router.push("/dashboard/categories");
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

  const pageTitle = isEditing ? "Edit Category" : "Add Category";

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Categories"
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

        <main style={styles.page}>
          <h1 style={styles.heading}>{pageTitle}</h1>

          <section style={styles.card}>
            <h2 style={styles.cardTitle}>{pageTitle}</h2>

            <div style={styles.sectionLabel}>FORM DETAILS</div>

            <form
              onSubmit={handleSubmit}
              style={{ display: "flex", flexDirection: "column", flex: 1 }}
            >
              <div style={styles.grid}>
                <div style={styles.field}>
                  <label htmlFor="categoryCompany" style={styles.label}>
                    Company <span style={{ color: "#e04b4b" }}>*</span>
                  </label>
                  <select
                    id="categoryCompany"
                    style={{
                      ...styles.input,
                      ...(isEditing ? { background: "#f3f7f7" } : {}),
                    }}
                    value={companyId}
                    disabled={isEditing}
                    onChange={(e) => setCompanyId(e.target.value)}
                    required
                  >
                    <option value="">Select company</option>
                    {companies.map((comp) => (
                      <option
                        key={comp.company_id}
                        value={String(comp.company_id)}
                      >
                        {comp.name} ({comp.code})
                        {!isCompanyUsable(comp)
                          ? ` — ${comp.license_status || comp.status}`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={styles.field}>
                  <label htmlFor="categoryName" style={styles.label}>
                    Category name <span style={{ color: "#e04b4b" }}>*</span>
                  </label>
                  <input
                    id="categoryName"
                    style={styles.input}
                    type="text"
                    placeholder="e.g. Stationery"
                    maxLength={120}
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    required
                  />
                </div>

                <div style={styles.field}>
                  <label htmlFor="costElementCode" style={styles.label}>
                    Cost element code
                  </label>
                  <input
                    id="costElementCode"
                    style={styles.input}
                    type="text"
                    placeholder="Enter finance cost code"
                    maxLength={50}
                    value={costElementCode}
                    onChange={(e) => setCostElementCode(e.target.value)}
                  />
                </div>

                <div style={styles.field}>
                  <label htmlFor="categoryDescription" style={styles.label}>
                    Description
                  </label>
                  <input
                    id="categoryDescription"
                    style={styles.input}
                    type="text"
                    placeholder="Describe allowed expenses"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div style={styles.field}>
                  <label htmlFor="categoryStatus" style={styles.label}>
                    Status <span style={{ color: "#e04b4b" }}>*</span>
                  </label>
                  <select
                    id="categoryStatus"
                    style={styles.input}
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    required
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {error && <p style={styles.error}>{error}</p>}

              <div style={styles.actions}>
                <button
                  type="button"
                  style={styles.cancelButton}
                  onClick={() => router.push("/dashboard/categories")}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = "#eaf7f5";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "#fff";
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    ...styles.createButton,
                    opacity: submitting ? 0.7 : 1,
                    cursor: submitting ? "not-allowed" : "pointer",
                  }}
                  onMouseOver={(e) => {
                    if (!submitting) e.currentTarget.style.background = "#066968";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = "#087d7c";
                  }}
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

export default function AddCategoryPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-layout">
          <main style={styles.page}>
            <p>Loading category form...</p>
          </main>
        </div>
      }
    >
      <AddCategoryForm />
    </Suspense>
  );
}
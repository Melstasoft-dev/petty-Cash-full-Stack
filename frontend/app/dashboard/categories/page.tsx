"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, Plus, Pencil, Tags } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../utils/session";
import { navigate } from "../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiCategory = {
  category_id: number;
  company_id: number;
  name: string;
  cost_element_code: string | null;
  description: string | null;
  status: string;
  company_name?: string;
  company_code?: string;
};

type CategoryRow = {
  id: number;
  name: string;
  code: string;
  description: string;
  company: string;
  status: "Active" | "Inactive";
};

function mapStatus(status?: string): "Active" | "Inactive" {
  return String(status || "").toUpperCase() === "ACTIVE"
    ? "Active"
    : "Inactive";
}

export default function CategoryManagementPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function fetchCategories() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/categories`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load categories.");
          return;
        }

        const rows: CategoryRow[] = (data.categories || []).map(
          (c: ApiCategory) => ({
            id: Number(c.category_id),
            name: c.name,
            code: c.cost_element_code || "—",
            description: c.description || "—",
            company: c.company_name
              ? `${c.company_name}${
                  c.company_code ? ` (${c.company_code})` : ""
                }`
              : `Company #${c.company_id}`,
            status: mapStatus(c.status),
          })
        );
        setCategories(rows);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    const term = search.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        category.name.toLowerCase().includes(term) ||
        category.code.toLowerCase().includes(term) ||
        category.description.toLowerCase().includes(term) ||
        category.company.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || category.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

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

        <main className="dashboard-content category-page">
          <h1>Category Management</h1>

          <section className="category-card">
            <div className="category-card-heading">
              <h2>Category Management</h2>

              <button
                type="button"
                className="category-add-button"
                onClick={() => router.push("/dashboard/categories/add")}
              >
                <Plus size={15} />
                Add Category
              </button>
            </div>

            <div className="category-toolbar">
              <label className="category-search">
                <Search size={13} />
                <input
                  type="search"
                  placeholder="Search..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search categories"
                />
              </label>

              <label className="category-status-filter">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter categories by status"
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

            <div className="category-table-wrapper">
              <table className="category-table">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Company</th>
                    <th>Cost Code</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="category-empty">
                        <span>Loading categories...</span>
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((category) => (
                      <tr key={category.id}>
                        <td className="category-name-cell">{category.name}</td>
                        <td>{category.company}</td>
                        <td>{category.code}</td>
                        <td>{category.description}</td>
                        <td>
                          <span
                            className={`category-status ${
                              category.status === "Active"
                                ? "category-status-active"
                                : "category-status-inactive"
                            }`}
                          >
                            {category.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="category-edit-button"
                            aria-label={`Edit ${category.name}`}
                            title={`Edit ${category.name}`}
                            onClick={() =>
                              router.push(
                                `/dashboard/categories/add?edit=${category.id}`
                              )
                            }
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!loading && filteredCategories.length === 0 && (
                    <tr>
                      <td colSpan={6} className="category-empty">
                        <Tags size={24} />
                        <span>No categories found</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {!loading && (
              <p className="category-count">
                Showing {filteredCategories.length} of {categories.length}{" "}
                categories
              </p>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
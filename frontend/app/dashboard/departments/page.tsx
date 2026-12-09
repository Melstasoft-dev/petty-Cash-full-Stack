"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, Plus, Pencil } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { getActiveSession } from "../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiDepartment = {
  department_id: number;
  company_id: number;
  code: string;
  status: string;
  company_name?: string;
  company_code?: string;
  user_count?: number;
};

type DepartmentRow = {
  id: number;
  name: string;
  company: string;
  users: number;
  status: "Active" | "Inactive";
};

function mapDepartmentStatus(status?: string): "Active" | "Inactive" {
  return String(status || "").toUpperCase() === "ACTIVE"
    ? "Active"
    : "Inactive";
}

export default function DepartmentsPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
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

    async function fetchDepartments() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/departments`, {
          headers: session.token
            ? { Authorization: `Bearer ${session.token}` }
            : {},
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load departments.");
          setLoading(false);
          return;
        }

        const rows: DepartmentRow[] = (data.departments || []).map(
          (d: ApiDepartment) => ({
            id: Number(d.department_id),
            name: d.code,
            company: d.company_name
              ? `${d.company_name}${d.company_code ? ` (${d.company_code})` : ""}`
              : `Company #${d.company_id}`,
            users: Number(d.user_count || 0),
            status: mapDepartmentStatus(d.status),
          })
        );
        setDepartments(rows);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    fetchDepartments();
  }, []);

  const filteredDepartments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return departments.filter((department) => {
      const matchesSearch =
        department.name.toLowerCase().includes(term) ||
        department.company.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || department.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [departments, search, statusFilter]);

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

        <main className="dashboard-content departments-page">
          <h1>Department Management</h1>

          <section className="departments-card">
            <div className="departments-card-heading">
              <h2>Department Management</h2>

              <button
                type="button"
                className="department-add-button"
                onClick={() => router.push("/dashboard/departments/add")}
              >
                <Plus size={15} />
                Add Department
              </button>
            </div>

            <div className="departments-toolbar">
              <label className="department-search">
                <Search size={14} />
                <input
                  type="search"
                  placeholder="Search..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <label className="department-status-filter">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter departments by status"
                >
                  <option value="All">All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>

            {errorMsg && <p className="add-department-error">{errorMsg}</p>}

            <div className="departments-table-wrapper">
              <table className="departments-table">
                <thead>
                  <tr>
                    <th>DEPARTMENT CODE</th>
                    <th>COMPANY</th>
                    <th>USERS</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="department-empty">
                        Loading departments...
                      </td>
                    </tr>
                  ) : (
                    filteredDepartments.map((department) => (
                      <tr key={department.id}>
                        <td>{department.name}</td>
                        <td>{department.company}</td>
                        <td>{department.users}</td>
                        <td>
                          <span
                            className={`department-status ${
                              department.status === "Active"
                                ? "department-status-active"
                                : "department-status-inactive"
                            }`}
                          >
                            {department.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="department-action-button"
                            title="Edit department"
                            aria-label={`Edit ${department.name}`}
                            onClick={() =>
                              router.push(
                                `/dashboard/departments/add?edit=${department.id}`
                              )
                            }
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!loading && filteredDepartments.length === 0 && (
                    <tr>
                      <td colSpan={5} className="department-empty">
                        No departments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock3,
  X,
  Plus,
  Search,
  Eye,
  Pencil,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Users as UsersIcon,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type UserStatus = "Active" | "Pending" | "Inactive";

type UserRecord = {
  user_id: number;
  full_name: string;
  email: string;
  epf_no: string | null;
  contact_no: string | null;
  company_id: number;
  company_name: string | null;
  department_id: number | null;
  department_code: string | null;
  role_name: string;
  status: string;
};

type UserRow = {
  id: number;
  name: string;
  email: string;
  employeeNo: string;
  department: string;
  company: string;
  role: string;
  status: UserStatus;
};

const statusOptions: UserStatus[] = ["Active", "Pending", "Inactive"];

function toDisplayStatus(raw?: string): UserStatus {
  const upper = String(raw || "ACTIVE").toUpperCase();
  if (upper === "PENDING") return "Pending";
  if (upper === "INACTIVE") return "Inactive";
  return "Active";
}

function mapApiUser(u: UserRecord): UserRow {
  return {
    id: u.user_id,
    name: u.full_name,
    email: u.email,
    employeeNo: u.epf_no || "-",
    department: u.department_code || "-",
    company: u.company_name || "-",
    role: u.role_name || "Company User",
    status: toDisplayStatus(u.status),
  };
}

export default function UsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("System administrator");

  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [department, setDepartment] = useState("All");
  const [role, setRole] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);

  const pageSize = 5;

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem("petty_cash_user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed?.fullName) setProfileName(parsed.fullName);
        if (Array.isArray(parsed?.roles) && parsed.roles.length > 0) {
          setProfileRole(parsed.roles.join(", "));
        }
      }
    } catch {
      // ignore storage parse error
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const token = localStorage.getItem("petty_cash_token");
      if (!token) {
        router.push("/");
        return;
      }

      const response = await fetch(`${API_URL}/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("petty_cash_token");
        localStorage.removeItem("petty_cash_user");
        router.push("/");
        return;
      }

      if (!response.ok) {
        setErrorMsg(data.message || "Failed to load users from database.");
        setLoading(false);
        return;
      }

      const mapped = Array.isArray(data.users)
        ? data.users.map(mapApiUser)
        : [];
      setUsers(mapped);
    } catch {
      setErrorMsg("Unable to reach backend server on port 5000.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const companies = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(
          users
            .map((user) => user.company)
            .filter((c) => c && c !== "-")
        )
      ),
    ],
    [users]
  );

  const departments = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(
          users
            .map((user) => user.department)
            .filter((d) => d && d !== "-")
        )
      ),
    ],
    [users]
  );

  const roles = useMemo(
    () => [
      "All",
      ...Array.from(new Set(users.map((user) => user.role).filter(Boolean))),
    ],
    [users]
  );

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim();

    return users.filter((user) => {
      const matchesSearch =
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.employeeNo.toLowerCase().includes(term) ||
        user.company.toLowerCase().includes(term) ||
        user.department.toLowerCase().includes(term) ||
        user.role.toLowerCase().includes(term);

      return (
        matchesSearch &&
        (companyFilter === "All" || user.company === companyFilter) &&
        (department === "All" || user.department === department) &&
        (role === "All" || user.role === role) &&
        (status === "All" || user.status === status)
      );
    });
  }, [users, search, companyFilter, department, role, status]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const visibleUsers = filteredUsers.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const counts = {
    total: users.length,
    active: users.filter((user) => user.status === "Active").length,
    pending: users.filter((user) => user.status === "Pending").length,
    inactive: users.filter((user) => user.status === "Inactive").length,
  };

  function handleNavigate(selectedPage: string) {
    const routes: Record<string, string> = {
      Dashboard: "/dashboard",
      Users: "/dashboard/users",
      "Roles & Permissions": "/dashboard/roles",
      Companies: "/dashboard/companies",
      Departments: "/dashboard/departments",
    };

    if (routes[selectedPage]) {
      router.push(routes[selectedPage]);
    }
  }

  function editUser(user: UserRow) {
    router.push(`/dashboard/users/add?edit=${user.id}`);
  }

  async function changeStatus(id: number) {
    try {
      const token = localStorage.getItem("petty_cash_token");
      const response = await fetch(`${API_URL}/users/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.message || "Failed to update user status.");
        return;
      }

      const nextDisplayStatus = toDisplayStatus(data.status);
      setUsers((current) =>
        current.map((user) =>
          user.id === id ? { ...user, status: nextDisplayStatus } : user
        )
      );
    } catch {
      setErrorMsg("Unable to update status right now.");
    }
  }

  function viewUser(user: UserRow) {
    window.alert(
      `Name: ${user.name}\nEmail: ${user.email}\nEmployee No: ${user.employeeNo}\nCompany: ${user.company}\nDepartment: ${user.department}\nRole: ${user.role}\nStatus: ${user.status}`
    );
  }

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
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              aria-label="Search users"
            />
          </label>

          <div className="admin-profile">
            <div className="profile-avatar">
              <UsersIcon size={17} />
            </div>
            <div>
              <p className="profile-name">{profileName}</p>
              <p className="profile-role">{profileRole}</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <section className="users-page">
            <div className="users-page-heading">
              <div>
                <h1>User Management</h1>
                <p>Manage users and their workspace access.</p>
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="login-error" style={{ marginBottom: 16 }}>
                {errorMsg}
              </div>
            )}

            <div className="user-stats-grid">
              <article className="user-stat-card">
                <div className="user-stat-icon stat-total">
                  <UsersIcon size={17} />
                </div>
                <div>
                  <p>Total Users</p>
                  <h2>{counts.total}</h2>
                </div>
              </article>

              <article className="user-stat-card">
                <div className="user-stat-icon stat-active">
                  <Check size={17} />
                </div>
                <div>
                  <p>Active Users</p>
                  <h2>{counts.active}</h2>
                </div>
              </article>

              <article className="user-stat-card">
                <div className="user-stat-icon stat-pending">
                  <Clock3 size={17} />
                </div>
                <div>
                  <p>Pending Users</p>
                  <h2>{counts.pending}</h2>
                </div>
              </article>

              <article className="user-stat-card">
                <div className="user-stat-icon stat-inactive">
                  <X size={17} />
                </div>
                <div>
                  <p>Inactive Users</p>
                  <h2>{counts.inactive}</h2>
                </div>
              </article>
            </div>

            <section className="users-table-card">
              <div className="users-table-heading">
                <h2>All users</h2>
                <button
                  className="add-user-button"
                  onClick={() => router.push("/dashboard/users/add")}
                  type="button"
                >
                  <Plus size={15} />
                  Add User
                </button>
              </div>

              <div className="users-filters">
                <label className="users-search">
                  <Search size={15} />
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search name, email or employee no."
                    aria-label="Search users"
                  />
                </label>

                <select
                  value={companyFilter}
                  onChange={(event) => {
                    setCompanyFilter(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by company"
                >
                  {companies.map((item) => (
                    <option key={item} value={item}>
                      {item === "All" ? "Company" : item}
                    </option>
                  ))}
                </select>

                <select
                  value={department}
                  onChange={(event) => {
                    setDepartment(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by department"
                >
                  {departments.map((item) => (
                    <option key={item} value={item}>
                      {item === "All" ? "Department" : item}
                    </option>
                  ))}
                </select>

                <select
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by role"
                >
                  {roles.map((item) => (
                    <option key={item} value={item}>
                      {item === "All" ? "Role" : item}
                    </option>
                  ))}
                </select>

                <select
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by status"
                >
                  {["All", ...statusOptions].map((item) => (
                    <option key={item} value={item}>
                      {item === "All" ? "Status" : item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="users-table-wrap">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>USER</th>
                      <th>EMPLOYEE NO.</th>
                      <th>COMPANY</th>
                      <th>DEPARTMENT</th>
                      <th>ROLE</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading && (
                      <tr>
                        <td colSpan={7} className="users-empty-row">
                          Loading users from database...
                        </td>
                      </tr>
                    )}

                    {!loading &&
                      visibleUsers.map((user) => (
                        <tr key={user.id}>
                          <td className="user-name-cell">{user.name}</td>
                          <td>{user.employeeNo}</td>
                          <td>{user.company}</td>
                          <td>{user.department}</td>
                          <td>{user.role}</td>
                          <td>
                            <span
                              className={`user-status status-${user.status.toLowerCase()}`}
                            >
                              {user.status}
                            </span>
                          </td>
                          <td>
                            <div className="user-row-actions">
                              <button
                                type="button"
                                onClick={() => viewUser(user)}
                                aria-label={`View ${user.name}`}
                                title="View user"
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => editUser(user)}
                                aria-label={`Edit ${user.name}`}
                                title="Edit user"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => changeStatus(user.id)}
                                aria-label={`Change status for ${user.name}`}
                                title="Change status"
                              >
                                <RefreshCw size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                    {!loading && visibleUsers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="users-empty-row">
                          No users match your filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="users-table-footer">
                <span>
                  Showing{" "}
                  {filteredUsers.length === 0
                    ? 0
                    : (currentPage - 1) * pageSize + 1}
                  –
                  {Math.min(currentPage * pageSize, filteredUsers.length)} of{" "}
                  {filteredUsers.length} users
                </span>

                <div className="users-pagination">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span>
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setPage((value) => Math.min(totalPages, value + 1))
                    }
                    aria-label="Next page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </section>
          </section>
        </main>
      </div>
    </div>
  );
}
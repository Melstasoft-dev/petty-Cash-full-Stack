"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, Plus, Pencil } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { getActiveSession } from "../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiCompany = {
  company_id: number;
  name: string;
  code: string;
  status: string;
  license_status?: string;
  rejection_reason?: string | null;
  created_at?: string;
};

type CompanyRow = {
  id: number;
  name: string;
  code: string;
  status: "Active" | "Inactive" | "Pending";
  licenseStatus: string;
  rejectionReason?: string | null;
  createdDate: string;
};

function formatDateOnly(iso?: string): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return String(iso).slice(0, 10);
  return parsed.toISOString().slice(0, 10);
}

function mapStatusLabel(
  status?: string,
  licenseStatus?: string
): "Active" | "Inactive" | "Pending" {
  const lic = String(licenseStatus || "").toUpperCase();
  const st = String(status || "").toUpperCase();
  if (lic === "PENDING_APPROVAL" || st === "PENDING") return "Pending";
  if (lic === "APPROVED" && st === "ACTIVE") return "Active";
  return "Inactive";
}

export default function CompaniesPage() {
  const router = useRouter();

  const [companies, setCompanies] = useState<CompanyRow[]>([]);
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

    async function fetchCompanies() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE_URL}/api/companies`, {
          headers: session.token
            ? { Authorization: `Bearer ${session.token}` }
            : {},
        });
        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load companies.");
          setLoading(false);
          return;
        }

        const rows: CompanyRow[] = (data.companies || []).map(
          (c: ApiCompany) => ({
            id: Number(c.company_id),
            name: c.name,
            code: c.code,
            status: mapStatusLabel(c.status, c.license_status),
            licenseStatus: c.license_status || c.status,
            rejectionReason: c.rejection_reason,
            createdDate: formatDateOnly(c.created_at),
          })
        );
        setCompanies(rows);
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      } finally {
        setLoading(false);
      }
    }

    fetchCompanies();
  }, []);

  const filteredCompanies = useMemo(() => {
    const term = search.trim().toLowerCase();

    return companies.filter((company) => {
      const matchesSearch =
        company.name.toLowerCase().includes(term) ||
        company.code.toLowerCase().includes(term) ||
        company.licenseStatus.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" || company.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [companies, search, statusFilter]);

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

        <main className="dashboard-content companies-page">
          <h1>Company Management</h1>

          <section className="companies-card">
            <div className="companies-card-heading">
              <h2>Company Management</h2>

              <button
                type="button"
                className="company-add-button"
                onClick={() => router.push("/dashboard/companies/add")}
              >
                <Plus size={15} />
                Add Company
              </button>
            </div>

            <div className="companies-toolbar">
              <label className="company-search">
                <Search size={14} />
                <input
                  type="search"
                  placeholder="Search..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <label className="company-status-filter">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter companies by status"
                >
                  <option value="All">All</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>

            {errorMsg && <p className="add-company-error">{errorMsg}</p>}

            <div className="companies-table-wrapper">
              <table className="companies-table">
                <thead>
                  <tr>
                    <th>COMPANY NAME</th>
                    <th>COMPANY CODE</th>
                    <th>STATUS</th>
                    <th>CREATED DATE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="company-empty">
                        Loading companies...
                      </td>
                    </tr>
                  ) : (
                    filteredCompanies.map((company) => (
                      <tr key={company.id}>
                        <td>
                          <div>{company.name}</div>
                          {company.rejectionReason && (
                            <small className="text-red-600 block">
                              Reason: {company.rejectionReason}
                            </small>
                          )}
                        </td>
                        <td>{company.code}</td>
                        <td>
                          <span
                            className={`company-status ${
                              company.status === "Active"
                                ? "company-status-active"
                                : "company-status-inactive"
                            }`}
                          >
                            {company.licenseStatus === "PENDING_APPROVAL"
                              ? "Pending Approval"
                              : company.licenseStatus === "SUSPENDED"
                              ? "Suspended"
                              : company.licenseStatus === "REJECTED"
                              ? "Rejected"
                              : company.status}
                          </span>
                        </td>
                        <td>{company.createdDate}</td>
                        <td>
                          <button
                            type="button"
                            className="company-action-button"
                            aria-label={`Edit ${company.name}`}
                            title="Edit company"
                            onClick={() =>
                              router.push(
                                `/dashboard/companies/add?edit=${company.id}`
                              )
                            }
                          >
                            <Pencil size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}

                  {!loading && filteredCompanies.length === 0 && (
                    <tr>
                      <td colSpan={5} className="company-empty">
                        No companies found.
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
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import {
  Search,
  Users,
  Plus,
  Pencil,
  ShieldCheck,
  Check,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Role = {
  id: number;
  name: string;
  description: string;
  users: number;
  status: "Active" | "Inactive";
};

type ApiRole = {
  role_id: number;
  role_name: string;
  description: string | null;
  status: string;
  user_count?: number;
};

type ApiAction = {
  action_id: number;
  action_name: string;
  action_code: string;
  module_name: string;
  status: string;
};

type ApiAssignment = {
  role_action_id: number;
  role_id: number;
  role_name: string;
  action_id: number;
  action_name: string;
  action_code: string;
  module_name: string;
  status: string;
};

function toDisplayStatus(raw?: string): "Active" | "Inactive" {
  return String(raw || "ACTIVE").toUpperCase() === "INACTIVE"
    ? "Inactive"
    : "Active";
}

export default function RolesPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"Roles" | "Permissions">("Roles");
  const [roles, setRoles] = useState<Role[]>([]);
  const [actionsCatalog, setActionsCatalog] = useState<ApiAction[]>([]);
  const [assignments, setAssignments] = useState<ApiAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("System administrator");

  const loadRolesData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const session = getActiveSession();
      setProfileName(session.fullName);
      setProfileRole(session.roleLabel);

      const headers = getAuthHeaders(session.token);

      const [rolesRes, actionsRes, assignRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/roles`, { headers }),
        fetch(`${API_BASE_URL}/api/roles/actions`, { headers }),
        fetch(`${API_BASE_URL}/api/roles/assignments`, { headers }),
      ]);

      const [rolesData, actionsData, assignData] = await Promise.all([
        rolesRes.json(),
        actionsRes.json(),
        assignRes.json(),
      ]);

      if (!rolesRes.ok) {
        setError(rolesData.message || "Failed to load roles.");
        setLoading(false);
        return;
      }

      const mappedRoles: Role[] = Array.isArray(rolesData.roles)
        ? rolesData.roles.map((r: ApiRole) => ({
            id: Number(r.role_id),
            name: r.role_name,
            description: r.description || "",
            users: Number(r.user_count || 0),
            status: toDisplayStatus(r.status),
          }))
        : [];

      setRoles(mappedRoles);

      if (actionsRes.ok && Array.isArray(actionsData.actions)) {
        setActionsCatalog(actionsData.actions);
      }
      if (assignRes.ok && Array.isArray(assignData.assignments)) {
        setAssignments(assignData.assignments);
      }
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRolesData();
  }, [loadRolesData]);

  function handleNavigate(page: string) {
    navigate(router, page);
  }

  const filteredRoles = roles.filter((role) =>
    `${role.name} ${role.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function openEdit(role: Role) {
    setEditingRole(role);
    setRoleName(role.name);
    setDescription(role.description);
    setError("");
    setShowCreate(true);
  }

  async function saveRole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!roleName.trim() || !description.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setSaving(true);
    try {
      const { token } = getActiveSession();
      const endpoint = editingRole
        ? `${API_BASE_URL}/api/roles/${editingRole.id}`
        : `${API_BASE_URL}/api/roles`;
      const method = editingRole ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          role_name: roleName.trim(),
          description: description.trim(),
          status: editingRole ? editingRole.status.toUpperCase() : "ACTIVE",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save role.");
        setSaving(false);
        return;
      }

      if (editingRole) {
        setRoles((current) =>
          current.map((role) =>
            role.id === editingRole.id
              ? {
                  ...role,
                  name: data.role?.role_name || roleName.trim(),
                  description: data.role?.description || description.trim(),
                }
              : role
          )
        );
      } else if (data.role) {
        setRoles((current) => [
          ...current,
          {
            id: Number(data.role.role_id),
            name: data.role.role_name,
            description: data.role.description || "",
            users: 0,
            status: toDisplayStatus(data.role.status),
          },
        ]);
      }

      setShowCreate(false);
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(id: number) {
    setError("");
    try {
      const { token } = getActiveSession();
      const res = await fetch(`${API_BASE_URL}/api/roles/${id}/status`, {
        method: "PATCH",
        headers: getAuthHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to update role status.");
        return;
      }

      const nextStatus = toDisplayStatus(data.role?.status);
      setRoles((current) =>
        current.map((role) =>
          role.id === id ? { ...role, status: nextStatus } : role
        )
      );
    } catch {
      setError("Unable to update role status.");
    }
  }

  const enabledActionCodes = new Set(
    assignments
      .filter((a) => String(a.status || "").toUpperCase() === "ENABLED")
      .map((a) => a.action_code)
  );

  const groupedActions = actionsCatalog.reduce<Record<string, ApiAction[]>>(
    (acc, act) => {
      const mod = act.module_name || "General";
      if (!acc[mod]) acc[mod] = [];
      acc[mod].push(act);
      return acc;
    },
    {}
  );

  return (
    <div className="admin-layout">
      <Sidebar activePage="Roles & Permissions" onNavigate={handleNavigate} />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand" />

          <label className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search roles"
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

        <main className="dashboard-content roles-page">
          <h1>Role &amp; Permission Management</h1>

          <section className="roles-card">
            <div className="roles-card-heading">
              <h2>Role &amp; Permission Management</h2>

              {activeTab === "Roles" && (
                <button
                  type="button"
                  className="role-primary-button"
                  onClick={() => router.push("/dashboard/roles/create")}
                >
                  <Plus size={15} />
                  Create Role
                </button>
              )}
            </div>

            <div className="role-tabs">
              <button
                type="button"
                className={activeTab === "Roles" ? "selected" : ""}
                onClick={() => setActiveTab("Roles")}
              >
                Roles
              </button>
              <button
                type="button"
                className={activeTab === "Permissions" ? "selected" : ""}
                onClick={() => setActiveTab("Permissions")}
              >
                Permissions
              </button>
            </div>

            {error && !showCreate && <p className="role-form-error">{error}</p>}

            {activeTab === "Roles" ? (
              <>
                <label className="role-search">
                  <Search size={15} />
                  <input
                    placeholder="Search roles..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>

                <div className="roles-table-wrap">
                  <table className="roles-table">
                    <thead>
                      <tr>
                        <th>ROLE NAME</th>
                        <th>DESCRIPTION</th>
                        <th>USERS</th>
                        <th>STATUS</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && (
                        <tr>
                          <td colSpan={5} className="role-empty">
                            Loading roles...
                          </td>
                        </tr>
                      )}

                      {!loading &&
                        filteredRoles.map((role) => (
                          <tr key={role.id}>
                            <td className="role-name-cell">{role.name}</td>
                            <td>{role.description}</td>
                            <td>{role.users}</td>
                            <td>
                              <span
                                className={`role-status ${role.status.toLowerCase()}`}
                              >
                                {role.status}
                              </span>
                            </td>
                            <td>
                              <div className="role-actions">
                                <button
                                  type="button"
                                  title="Edit role"
                                  aria-label={`Edit ${role.name}`}
                                  onClick={() => openEdit(role)}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  title="Change status"
                                  aria-label={`Change ${role.name} status`}
                                  onClick={() => toggleStatus(role.id)}
                                >
                                  {role.status === "Active" ? (
                                    <X size={15} />
                                  ) : (
                                    <Check size={15} />
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                      {!loading && filteredRoles.length === 0 && (
                        <tr>
                          <td colSpan={5} className="role-empty">
                            No roles found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="permission-groups">
                <div className="permissions-intro">
                  <ShieldCheck size={20} />
                  <div>
                    <h3>Permission Catalogue</h3>
                    <p>
                      Actions from PostgreSQL and their current enabled assignment
                      status. Use Assign Actions to Role to modify assignments.
                    </p>
                  </div>
                </div>

                {Object.entries(groupedActions).map(([moduleTitle, items]) => (
                  <section className="permission-group" key={moduleTitle}>
                    <h3>{moduleTitle}</h3>
                    <div className="permission-options">
                      {items.map((permission) => {
                        const isEnabled = enabledActionCodes.has(
                          permission.action_code
                        );
                        return (
                          <label key={permission.action_id}>
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              readOnly
                              onClick={() =>
                                router.push("/dashboard/roles/assign-actions")
                              }
                            />
                            <span>
                              {permission.action_name} ({permission.action_code})
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </section>
                ))}

                {Object.keys(groupedActions).length === 0 && (
                  <p className="permission-note">
                    No actions configured yet. Add actions under Actions → Add.
                  </p>
                )}
              </div>
            )}
          </section>
        </main>
      </div>

      {showCreate && (
        <div
          className="role-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowCreate(false);
          }}
        >
          <section
            className="role-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="role-modal-title"
          >
            <h2 id="role-modal-title">
              {editingRole ? "Edit Role" : "Create Role"}
            </h2>

            <form onSubmit={saveRole}>
              <label>
                Role name <span>*</span>
                <input
                  value={roleName}
                  onChange={(event) => setRoleName(event.target.value)}
                  placeholder="Enter role name"
                  required
                />
              </label>

              <label>
                Description <span>*</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the role"
                  required
                  rows={3}
                />
              </label>

              {error && <p className="role-form-error">{error}</p>}

              <div className="role-modal-actions">
                <button
                  type="button"
                  className="role-cancel-button"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="role-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingRole
                    ? "Save Changes"
                    : "Create Role"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
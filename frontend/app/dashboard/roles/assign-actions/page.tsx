"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import { Search, ShieldCheck, ChevronDown } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type RoleItem = {
  role_id: number;
  role_name: string;
};

type ActionItem = {
  action_id: number;
  action_name: string;
  action_code: string;
  module_name: string;
};

type Assignment = {
  id: number;
  role: string;
  action: string;
  status: "Enabled" | "Disabled";
  assignedBy: string;
};

export default function AssignActionsToRolePage() {
  const router = useRouter();

  const [roleOptions, setRoleOptions] = useState<RoleItem[]>([]);
  const [actionOptions, setActionOptions] = useState<ActionItem[]>([]);
  const [roleId, setRoleId] = useState("");
  const [actionId, setActionId] = useState("");
  const [status, setStatus] = useState<"Enabled" | "Disabled">("Enabled");
  const [assignedBy, setAssignedBy] = useState("Current admin user");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("System administrator");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const session = getActiveSession();
      setProfileName(session.fullName);
      setProfileRole(session.roleLabel);
      setAssignedBy(session.fullName);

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

      if (rolesRes.ok && Array.isArray(rolesData.roles)) {
        setRoleOptions(rolesData.roles);
      }
      if (actionsRes.ok && Array.isArray(actionsData.actions)) {
        setActionOptions(actionsData.actions);
      }
      if (assignRes.ok && Array.isArray(assignData.assignments)) {
        setAssignments(
          assignData.assignments.map(
            (row: {
              role_action_id: number;
              role_name: string;
              action_name: string;
              action_code: string;
              status: string;
              assigned_by_name?: string;
            }) => ({
              id: Number(row.role_action_id),
              role: row.role_name,
              action: row.action_name || row.action_code,
              status:
                String(row.status || "ENABLED").toUpperCase() === "ENABLED"
                  ? "Enabled"
                  : "Disabled",
              assignedBy: row.assigned_by_name || session.fullName,
            })
          )
        );
      } else if (!assignRes.ok) {
        setErrorMsg(assignData.message || "Failed to load role assignments.");
      }
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleNavigate(page: string) {
    navigate(router, page);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg("");

    if (!roleId || !actionId) {
      setErrorMsg("Please select both a role and an action.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const res = await fetch(`${API_BASE_URL}/api/roles/assignments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          role_id: Number(roleId),
          action_id: Number(actionId),
          status: status.toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to assign action to role.");
        setSubmitting(false);
        return;
      }

      const created = data.assignment;
      setAssignments((old) => [
        {
          id: Number(created.role_action_id),
          role: created.role_name,
          action: created.action_name || created.action_code,
          status:
            String(created.status || "ENABLED").toUpperCase() === "ENABLED"
              ? "Enabled"
              : "Disabled",
          assignedBy: created.assigned_by_name || assignedBy,
        },
        ...old,
      ]);

      setRoleId("");
      setActionId("");
      setStatus("Enabled");
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(assignmentId: number) {
    setErrorMsg("");
    try {
      const { token } = getActiveSession();
      const res = await fetch(
        `${API_BASE_URL}/api/roles/assignments/${assignmentId}/toggle`,
        {
          method: "PATCH",
          headers: getAuthHeaders(token),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to toggle status.");
        return;
      }

      const nextStatus: "Enabled" | "Disabled" =
        String(data.assignment?.status || "").toUpperCase() === "ENABLED"
          ? "Enabled"
          : "Disabled";

      setAssignments((old) =>
        old.map((item) =>
          item.id === assignmentId ? { ...item, status: nextStatus } : item
        )
      );
    } catch {
      setErrorMsg("Unable to update permission status.");
    }
  }

  const filtered = assignments.filter((x) =>
    `${x.role} ${x.action} ${x.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="admin-layout">
      <Sidebar activePage="Roles & Permissions" onNavigate={handleNavigate} />
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input placeholder="Search anything..." />
          </div>
          <div className="admin-profile">
            <div className="profile-avatar">
              {profileName.charAt(0).toUpperCase() || "A"}
            </div>
            <div>
              <p className="profile-name">{profileName}</p>
              <p className="profile-role">{profileRole}</p>
            </div>
          </div>
        </header>

        <main className="dashboard-content assign-page">
          <h1>Assign Actions to Role</h1>
          <section className="assign-card">
            <h2>
              <ShieldCheck size={19} /> Assign Actions to Role
            </h2>
            <form onSubmit={submit}>
              <div className="section-label">FORM DETAILS</div>
              <div className="assign-grid">
                <label>
                  Role <span className="required-star">*</span>
                  <div className="select-wrap">
                    <select
                      required
                      value={roleId}
                      onChange={(e) => setRoleId(e.target.value)}
                    >
                      <option value="">Select role</option>
                      {roleOptions.map((r) => (
                        <option key={r.role_id} value={String(r.role_id)}>
                          {r.role_name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={15} />
                  </div>
                </label>
                <label>
                  Action <span className="required-star">*</span>
                  <div className="select-wrap">
                    <select
                      required
                      value={actionId}
                      onChange={(e) => setActionId(e.target.value)}
                    >
                      <option value="">Select action</option>
                      {actionOptions.map((a) => (
                        <option key={a.action_id} value={String(a.action_id)}>
                          {a.action_name} ({a.action_code})
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={15} />
                  </div>
                </label>
                <label>
                  Permission status <span className="required-star">*</span>
                  <div className="select-wrap">
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as "Enabled" | "Disabled")
                      }
                    >
                      <option value="Enabled">Enabled</option>
                      <option value="Disabled">Disabled</option>
                    </select>
                    <ChevronDown size={15} />
                  </div>
                </label>
                <label>
                  Assigned by
                  <div className="select-wrap">
                    <input value={assignedBy} readOnly />
                  </div>
                </label>
              </div>

              {errorMsg && <p className="add-company-error">{errorMsg}</p>}

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel"
                  onClick={() => {
                    setRoleId("");
                    setActionId("");
                    setStatus("Enabled");
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Submit"}
                </button>
              </div>
            </form>
          </section>

          <section className="assign-card list-card">
            <div className="list-heading">
              <h2>Assigned Actions</h2>
              <div className="list-search">
                <Search size={15} />
                <input
                  placeholder="Search role or action..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Action</th>
                    <th>Permission Status</th>
                    <th>Assigned By</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={5} className="empty">
                        Loading assigned actions...
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    filtered.map((x) => (
                      <tr key={x.id}>
                        <td>{x.role}</td>
                        <td>{x.action}</td>
                        <td>
                          <span className={`status ${x.status.toLowerCase()}`}>
                            {x.status}
                          </span>
                        </td>
                        <td>{x.assignedBy}</td>
                        <td>
                          <button
                            type="button"
                            className="toggle"
                            onClick={() => handleToggle(x.id)}
                          >
                            {x.status === "Enabled" ? "Disable" : "Enable"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  {!loading && !filtered.length && (
                    <tr>
                      <td colSpan={5} className="empty">
                        No assigned actions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      <style jsx global>{`
        .assign-page h1 {
          font-size: 25px;
          font-weight: 750;
          color: #173f69;
          margin-bottom: 24px;
        }
        .assign-card {
          background: #fff;
          border: 1px solid #dce8e9;
          border-radius: 12px;
          padding: 22px 24px;
        }
        .assign-card h2 {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 16px;
          color: #21464c;
          font-weight: 750;
          margin-bottom: 35px;
        }
        .assign-card h2 :global(svg) {
          color: #087d7c;
        }
        .section-label {
          font-size: 10px;
          font-weight: 750;
          color: #087d7c;
          border-bottom: 1px solid #dce8e9;
          padding-bottom: 10px;
          margin-bottom: 20px;
        }
        .assign-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 22px 25px;
        }
        .assign-grid label {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 12px;
          font-weight: 650;
          color: #28494e;
        }
        .select-wrap {
          position: relative;
        }
        .select-wrap select,
        .select-wrap input {
          appearance: none;
          width: 100%;
          height: 43px;
          border: 1px solid #d3e1e3;
          border-radius: 7px;
          padding: 0 36px 0 12px;
          background: #fff;
          color: #31545a;
          font-size: 12px;
          outline: none;
        }
        .select-wrap svg {
          position: absolute;
          right: 12px;
          top: 14px;
          color: #668286;
          pointer-events: none;
        }
        .select-wrap input {
          background: #f8fbfb;
        }
        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          border-top: 1px solid #e8eeee;
          margin-top: 210px;
          padding-top: 16px;
        }
        .form-actions button {
          min-width: 112px;
          height: 39px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
        }
        .cancel {
          color: #087d7c;
          background: #fff;
          border: 1px solid #087d7c;
        }
        .submit {
          color: #fff;
          background: #087d7c;
          border: 1px solid #087d7c;
        }
        .list-card {
          margin-top: 22px;
        }
        .list-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 17px;
        }
        .list-heading h2 {
          margin: 0;
        }
        .list-search {
          display: flex;
          align-items: center;
          gap: 8px;
          border: 1px solid #dce6e7;
          border-radius: 7px;
          padding: 0 10px;
          width: 290px;
          color: #829396;
        }
        .list-search input {
          height: 37px;
          width: 100%;
          border: 0;
          outline: 0;
          font-size: 12px;
        }
        .table-wrap {
          overflow-x: auto;
        }
        .assign-card table {
          width: 100%;
          min-width: 650px;
          border-collapse: collapse;
          text-align: left;
        }
        .assign-card th {
          background: #f3f8f8;
          color: #627a7e;
          font-size: 11px;
          padding: 12px;
        }
        .assign-card td {
          border-bottom: 1px solid #edf1f1;
          padding: 13px 12px;
          color: #50676b;
          font-size: 12px;
        }
        .status {
          display: inline-block;
          border-radius: 20px;
          padding: 5px 10px;
          font-size: 11px;
          font-weight: 700;
        }
        .status.enabled {
          background: #e1f5ef;
          color: #138263;
        }
        .status.disabled {
          background: #fff0df;
          color: #b36a12;
        }
        .toggle {
          border: 1px solid #cbdedd;
          border-radius: 6px;
          padding: 6px 10px;
          color: #087d7c;
          background: #fff;
          cursor: pointer;
          font-size: 11px;
        }
        .empty {
          text-align: center;
          padding: 28px !important;
          color: #87999c !important;
        }
        .required-star {
          color: #e53935 !important;
          font-weight: 700;
          margin-left: 2px;
        }
        @media (max-width: 700px) {
          .assign-grid {
            grid-template-columns: 1fr;
          }
          .form-actions {
            margin-top: 45px;
          }
          .list-heading {
            align-items: stretch;
            flex-direction: column;
          }
          .list-search {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
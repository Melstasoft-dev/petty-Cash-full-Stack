"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import { Search, Users } from "lucide-react";
import Sidebar from "../../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function CreateActionPage() {
  const router = useRouter();

  const [actionName, setActionName] = useState("");
  const [actionCode, setActionCode] = useState("");
  const [moduleName, setModuleName] = useState("Petty Cash Request");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Active");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("System administrator");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);
  }, []);

  function handleNavigate(page: string) {
    navigate(router, page);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!actionName.trim() || !actionCode.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const res = await fetch(`${API_BASE_URL}/api/roles/actions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          action_name: actionName.trim(),
          action_code: actionCode.trim().toUpperCase(),
          module_name: moduleName,
          description: description.trim() || null,
          status: status.toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to create action.");
        setSubmitting(false);
        return;
      }

      router.push("/dashboard/roles/assign-actions");
    } catch {
      setError("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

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

        <main className="dashboard-content create-action-page">
          <h1>Create Action</h1>

          <section className="create-action-card">
            <h2>Create Action</h2>

            <div className="action-form-section-label">FORM DETAILS</div>

            <form onSubmit={handleSubmit}>
              <div className="create-action-grid">
                <div className="action-form-field">
                  <label htmlFor="action-name">
                    Action name <span>*</span>
                  </label>
                  <input
                    id="action-name"
                    type="text"
                    placeholder="e.g. Approve Request"
                    value={actionName}
                    onChange={(event) => setActionName(event.target.value)}
                    required
                  />
                </div>

                <div className="action-form-field">
                  <label htmlFor="action-code">
                    Action code <span>*</span>
                  </label>
                  <input
                    id="action-code"
                    type="text"
                    placeholder="e.g. REQUEST_APPROVE"
                    value={actionCode}
                    onChange={(event) =>
                      setActionCode(event.target.value.toUpperCase())
                    }
                    required
                  />
                </div>

                <div className="action-form-field">
                  <label htmlFor="module-name">
                    Module name <span>*</span>
                  </label>
                  <select
                    id="module-name"
                    value={moduleName}
                    onChange={(event) => setModuleName(event.target.value)}
                    required
                  >
                    <option value="Petty Cash Request">Petty Cash Request</option>
                    <option value="User Management">User Management</option>
                    <option value="Role & Permissions">Role & Permissions</option>
                    <option value="Company Management">Company Management</option>
                    <option value="Department Management">
                      Department Management
                    </option>
                    <option value="Category Management">Category Management</option>
                    <option value="Petty Cash Accounts">
                      Petty Cash Accounts
                    </option>
                    <option value="Payments">Payments</option>
                    <option value="IOU Settlements">IOU Settlements</option>
                    <option value="Reports">Reports</option>
                  </select>
                </div>

                <div className="action-form-field">
                  <label htmlFor="action-description">Description</label>
                  <input
                    id="action-description"
                    type="text"
                    placeholder="Describe permitted action"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>

                <div className="action-form-field">
                  <label htmlFor="action-status">
                    Active status <span>*</span>
                  </label>
                  <select
                    id="action-status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    required
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {error && <p className="add-company-error">{error}</p>}

              <div className="create-action-buttons">
                <button
                  type="button"
                  className="action-cancel-button"
                  onClick={() => router.push("/dashboard/roles")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="action-create-button"
                  disabled={submitting}
                >
                  {submitting ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
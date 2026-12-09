"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { navigate } from "@/app/utils/navigation";
import { Search, Users } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function CreateRolePage() {
  const router = useRouter();

  const [roleName, setRoleName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Active");
  const [createdBy, setCreatedBy] = useState("Current admin user");
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("System administrator");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);
    setCreatedBy(session.fullName);
  }, []);

  function handleNavigate(page: string) {
    navigate(router, page);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!roleName.trim() || !description.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const res = await fetch(`${API_BASE_URL}/api/roles`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          role_name: roleName.trim(),
          description: description.trim(),
          status: status.toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to create role.");
        setSubmitting(false);
        return;
      }

      router.push("/dashboard/roles");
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
              aria-label="Search"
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

        <main className="dashboard-content create-role-page">
          <h1>Create Role</h1>

          <section className="create-role-card">
            <h2>Create Role</h2>

            <div className="create-role-section-label">FORM DETAILS</div>

            <form onSubmit={handleSubmit}>
              <div className="create-role-grid">
                <div className="create-role-field">
                  <label htmlFor="roleName">
                    Role name <span>*</span>
                  </label>
                  <input
                    id="roleName"
                    value={roleName}
                    onChange={(event) => setRoleName(event.target.value)}
                    placeholder="e.g. Financial User"
                    required
                  />
                </div>

                <div className="create-role-field">
                  <label htmlFor="description">
                    Description <span>*</span>
                  </label>
                  <input
                    id="description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Describe role responsibilities"
                    required
                  />
                </div>

                <div className="create-role-field">
                  <label htmlFor="status">
                    Status <span>*</span>
                  </label>
                  <select
                    id="status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    required
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="create-role-field">
                  <label htmlFor="createdBy">Created by</label>
                  <select
                    id="createdBy"
                    value={createdBy}
                    onChange={(event) => setCreatedBy(event.target.value)}
                  >
                    <option value={createdBy}>{createdBy}</option>
                  </select>
                </div>
              </div>

              {error && <p className="create-role-error">{error}</p>}

              <div className="create-role-actions">
                <button
                  type="button"
                  className="create-role-cancel"
                  onClick={() => router.push("/dashboard/roles")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="create-role-submit"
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
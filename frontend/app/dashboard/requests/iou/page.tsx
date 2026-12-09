"use client";

import { useEffect, useMemo, useState, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, Upload, FileText, X } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type UserOption = {
  user_id: number;
  company_id: number;
  department_id: number | null;
  full_name: string;
  email: string;
};

type CategoryOption = {
  category_id: number;
  company_id: number;
  name: string;
  status: string;
};

export default function IOURequestPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [requestedBy, setRequestedBy] = useState("");
  const [companyId, setCompanyId] = useState<number | null>(null);
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [settlementDate, setSettlementDate] = useState("2026-12-21");
  const [file, setFile] = useState<File | null>(null);
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function loadOptions() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/requests`, {
          headers: getAuthHeaders(session.token),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.message || "Failed to load form options.");
          return;
        }

        // const loadedUsers: UserOption[] = data.users || [];

        const allUsers: UserOption[] = data.users || [];

const loadedUsers =
  session.roleLabel?.trim().toLowerCase() === "company user"
    ? allUsers.filter(
        (u) =>
          u.full_name.trim().toLowerCase() ===
          session.fullName.trim().toLowerCase()
      )
    : allUsers;

        const activeCats: CategoryOption[] = (data.categories || []).filter(
          (c: CategoryOption) => String(c.status).toUpperCase() === "ACTIVE"
        );

        setUsers(loadedUsers);
        setCategories(activeCats);

        const defaultUser =
  loadedUsers.find(
    (u) =>
      u.full_name.trim().toLowerCase() ===
      session.fullName.trim().toLowerCase()
  ) || loadedUsers[0];

        if (defaultUser) {
          setRequestedBy(String(defaultUser.user_id));
          setCompanyId(Number(defaultUser.company_id));
          setDepartmentId(
            defaultUser.department_id ? Number(defaultUser.department_id) : null
          );
        }
      } catch {
        setErrorMsg("Unable to connect to backend server.");
      }
    }

    loadOptions();
  }, []);

  const availableCategories = useMemo(() => {
    if (!companyId) return categories;
    const filtered = categories.filter(
      (c) => Number(c.company_id) === Number(companyId)
    );
    return filtered.length > 0 ? filtered : categories;
  }, [categories, companyId]);

  function handleRequestedByChange(nextUserId: string) {
    setRequestedBy(nextUserId);
    setCategoryId("");
    const found = users.find((u) => String(u.user_id) === nextUserId);
    if (found) {
      setCompanyId(Number(found.company_id));
      setDepartmentId(
        found.department_id ? Number(found.department_id) : null
      );
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] || null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg("");

    if (
      !requestedBy ||
      !categoryId ||
      !amount ||
      Number(amount) <= 0 ||
      !purpose.trim() ||
      !settlementDate
    ) {
      setErrorMsg("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { token } = getActiveSession();
      const combinedPurpose = `${purpose.trim()} (Expected settlement: ${settlementDate})`;

      const res = await fetch(`${API_BASE_URL}/api/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(token),
        },
        body: JSON.stringify({
          requested_by: Number(requestedBy),
          company_id: companyId || undefined,
          department_id: departmentId || undefined,
          category_id: Number(categoryId),
          request_type: "IOU",
          amount: Number(amount),
          purpose: combinedPurpose,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to submit IOU request.");
        return;
      }

      router.push("/dashboard/requests");
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = {
    width: "100%",
    height: "42px",
    border: "1px solid #d8e5e7",
    borderRadius: "7px",
    padding: "0 12px",
    fontSize: "13px",
    color: "#123f46",
    outline: "none",
    background: "#fff",
    boxSizing: "border-box" as const,
  };

  const labelStyle = {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    color: "#173e45",
    marginBottom: "9px",
  };

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Requests"
        onNavigate={(page: string) => navigate(router, page)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search"
            />
          </div>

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

        <main className="dashboard-content">
          <div className="dashboard-title-row">
            <div>
              <h1>IOU Request</h1>
              <p className="dashboard-subtitle">
                Create and submit an IOU request.
              </p>
            </div>
          </div>

          <section
            style={{
              maxWidth: "900px",
              margin: "25px auto",
              padding: "28px 30px",
              background: "#fff",
              border: "1px solid #dce8ea",
              borderRadius: "12px",
            }}
          >
            <h2
              style={{
                fontSize: "19px",
                fontWeight: 700,
                color: "#073f46",
                marginBottom: "48px",
              }}
            >
              Create IOU Request
            </h2>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "20px" }}>
                <label htmlFor="iouRequestBy" style={labelStyle}>
                  Request By <span style={{ color: "#e34c5b" }}>*</span>
                </label>
                <select
                  id="iouRequestBy"
                  value={requestedBy}
                  onChange={(e) => handleRequestedByChange(e.target.value)}
                  style={inputStyle}
                  required
                >
                  <option value="">Select user</option>
                  {users.map((u) => (
                    <option key={u.user_id} value={String(u.user_id)}>
                      {u.full_name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label htmlFor="iouCategory" style={labelStyle}>
                  Expense Category <span style={{ color: "#e34c5b" }}>*</span>
                </label>
                <select
                  id="iouCategory"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={inputStyle}
                  required
                >
                  <option value="">Select category</option>
                  {availableCategories.map((cat) => (
                    <option
                      key={cat.category_id}
                      value={String(cat.category_id)}
                    >
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label htmlFor="iouAmount" style={labelStyle}>
                  Amount (LKR) <span style={{ color: "#e34c5b" }}>*</span>
                </label>
                <input
                  id="iouAmount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label htmlFor="iouPurpose" style={labelStyle}>
                  Purpose <span style={{ color: "#e34c5b" }}>*</span>
                </label>
                <input
                  id="iouPurpose"
                  type="text"
                  placeholder="Enter purpose for the IOU request"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div style={{ marginBottom: "20px", maxWidth: "350px" }}>
                <label htmlFor="iouSettlementDate" style={labelStyle}>
                  Expected settlement date{" "}
                  <span style={{ color: "#e34c5b" }}>*</span>
                </label>
                <input
                  id="iouSettlementDate"
                  type="date"
                  value={settlementDate}
                  onChange={(e) => setSettlementDate(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div style={{ marginBottom: "40px" }}>
                <label style={labelStyle}>
                  Supporting documents (optional)
                </label>

                <label
                  style={{
                    minHeight: "48px",
                    border: "1px dashed #9bd8cf",
                    borderRadius: "8px",
                    background: "#eaf7f4",
                    color: "#087d7c",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "9px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: 600,
                    padding: "12px",
                  }}
                >
                  <Upload size={17} />
                  Attach supporting document
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    hidden
                  />
                </label>

                {file && (
                  <div
                    style={{
                      marginTop: "12px",
                      padding: "12px",
                      border: "1px solid #dce8ea",
                      borderRadius: "7px",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <FileText size={19} color="#087d7c" />
                    <span style={{ flex: 1, fontSize: "13px" }}>
                      {file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      aria-label="Remove attachment"
                      style={{
                        border: 0,
                        background: "transparent",
                        cursor: "pointer",
                        color: "#e34c5b",
                      }}
                    >
                      <X size={17} />
                    </button>
                  </div>
                )}

                <p
                  style={{ fontSize: "11px", color: "#82999e", marginTop: "8px" }}
                >
                  PDF, JPG or PNG files are supported.
                </p>
              </div>

              {errorMsg && (
                <p
                  style={{
                    color: "#e04b4b",
                    fontSize: "12px",
                    margin: "0 0 16px",
                  }}
                >
                  {errorMsg}
                </p>
              )}

              <div
                style={{
                  borderTop: "1px solid #e2ebed",
                  paddingTop: "24px",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/requests")}
                  style={{
                    height: "34px",
                    minWidth: "80px",
                    padding: "0 12px",
                    border: "1px solid #087d7c",
                    borderRadius: "6px",
                    background: "#fff",
                    color: "#087d7c",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    height: "34px",
                    minWidth: "110px",
                    padding: "0 14px",
                    border: 0,
                    borderRadius: "6px",
                    background: "#087d7c",
                    color: "#fff",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: submitting ? "not-allowed" : "pointer",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
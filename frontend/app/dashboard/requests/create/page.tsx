"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, Upload, FileText, X, CheckCircle2 } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import { getActiveSession, getAuthHeaders } from "../../../utils/session";
import { navigate } from "../../../utils/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type RequestType = "Petty Cash" | "IOU";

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
  cost_element_code?: string | null;
  status: string;
};

export default function CreatePettyCashRequestPage() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [requestedBy, setRequestedBy] = useState("");
  const [companyId, setCompanyId] = useState<number | null>(null);
  const [departmentId, setDepartmentId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");
  const [requestType, setRequestType] = useState<RequestType>("Petty Cash");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [profileName, setProfileName] = useState("Admin User");
  const [profileRole, setProfileRole] = useState("Admin");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const session = getActiveSession();
    setProfileName(session.fullName);
    setProfileRole(session.roleLabel);

    async function loadFormOptions() {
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

    loadFormOptions();
  }, []);

  const availableCategories = useMemo(() => {
    if (!companyId) return categories;
    const filtered = categories.filter(
      (c) => Number(c.company_id) === Number(companyId)
    );
    return filtered.length > 0 ? filtered : categories;
  }, [categories, companyId]);

  const selectedUser = useMemo(
    () => users.find((u) => String(u.user_id) === requestedBy),
    [users, requestedBy]
  );

  const selectedCategory = useMemo(
    () => availableCategories.find((c) => String(c.category_id) === categoryId),
    [availableCategories, categoryId]
  );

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

  function handleFiles(files: FileList | null) {
    if (!files) return;
    setAttachments((previous) => [...previous, ...Array.from(files)]);
  }

  function removeFile(index: number) {
    setAttachments((previous) => previous.filter((_, i) => i !== index));
  }

  function handleNextStep() {
    setErrorMsg("");
    if (step === 1) {
      if (
        !requestedBy ||
        !categoryId ||
        !amount ||
        Number(amount) <= 0 ||
        !purpose.trim()
      ) {
        setErrorMsg(
          "Please select Request By, Category, a valid Amount, and Purpose."
        );
        return;
      }
    }
    setStep((prev) => prev + 1);
  }

  async function handleSubmit() {
    setErrorMsg("");
    setSubmitting(true);
    try {
      const { token } = getActiveSession();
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
          request_type: requestType === "IOU" ? "IOU" : "PETTY_CASH",
          amount: Number(amount),
          purpose: purpose.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to submit request.");
        return;
      }

      router.push("/dashboard/requests");
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-layout">
      <Sidebar
        activePage="Requests"
        onNavigate={(page: string) => navigate(router, page)}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="dashboard-brand" />

          <div className="admin-search">
            <Search size={17} />
            <input placeholder="Search anything..." aria-label="Search" />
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

        <main className="dashboard-content create-request-page">
          <h1>Create Petty Cash Request</h1>

          <section className="request-wizard-card">
            <h2>Create Petty Cash Request</h2>

            <div className="request-steps">
              {["Request details", "Attachments", "Review & submit"].map(
                (label, index) => {
                  const number = index + 1;
                  const completed = step > number;

                  return (
                    <div className="request-step-item" key={label}>
                      <div
                        className={`request-step-number ${
                          step === number ? "current" : ""
                        } ${completed ? "completed" : ""}`}
                      >
                        {completed ? <CheckCircle2 size={15} /> : number}
                      </div>
                      <span className={step === number ? "selected" : ""}>
                        {label}
                      </span>
                      {number !== 3 && <div className="request-step-line" />}
                    </div>
                  );
                }
              )}
            </div>

            {step === 1 && (
              <div className="request-step-content">
                <div className="request-form-grid">
                  <div className="request-field">
                    <label htmlFor="requestBySelect">Request By *</label>
                    <select
                      id="requestBySelect"
                      value={requestedBy}
                      onChange={(e) => handleRequestedByChange(e.target.value)}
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

                  <div className="request-field">
                    <label htmlFor="requestCategorySelect">Category *</label>
                    <select
                      id="requestCategorySelect"
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      required
                    >
                      <option value="">Select category</option>
                      {availableCategories.map((cat) => (
                        <option
                          key={cat.category_id}
                          value={String(cat.category_id)}
                        >
                          {cat.name}
                          {cat.cost_element_code
                            ? ` (${cat.cost_element_code})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="request-form-grid" style={{ marginTop: "14px" }}>
                  <div className="request-field">
                    <label htmlFor="requestAmountInput">Amount (LKR) *</label>
                    <input
                      id="requestAmountInput"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>

                  <div className="request-type-field">
                    <label>Request type</label>
                    <div className="request-radio-options">
                      <label>
                        <input
                          type="radio"
                          name="requestType"
                          checked={requestType === "Petty Cash"}
                          onChange={() => setRequestType("Petty Cash")}
                        />
                        Petty Cash
                      </label>

                      <label>
                        <input
                          type="radio"
                          name="requestType"
                          checked={requestType === "IOU"}
                          onChange={() => setRequestType("IOU")}
                        />
                        IOU (Advance)
                      </label>
                    </div>
                  </div>
                </div>

                <div className="request-field request-purpose">
                  <label htmlFor="requestPurposeInput">Purpose *</label>
                  <input
                    id="requestPurposeInput"
                    type="text"
                    placeholder="Enter purpose for the request"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="request-step-content">
                <div className="request-field">
                  <label>Supporting documents</label>

                  <label className="request-upload-area">
                    <Upload size={20} />
                    <strong>Drag files here or browse</strong>
                    <span>PDF, JPG or PNG files are supported</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      multiple
                      onChange={(e) => handleFiles(e.target.files)}
                    />
                  </label>
                </div>

                {attachments.length > 0 && (
                  <div className="request-file-list">
                    {attachments.map((file, index) => (
                      <div
                        className="request-file-item"
                        key={`${file.name}-${index}`}
                      >
                        <FileText size={17} />
                        <span>{file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          aria-label="Remove attachment"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="request-step-content request-review">
                <h3>Review your request</h3>

                <div className="request-review-row">
                  <span>Request By</span>
                  <strong>{selectedUser?.full_name || "—"}</strong>
                </div>

                <div className="request-review-row">
                  <span>Category</span>
                  <strong>{selectedCategory?.name || "—"}</strong>
                </div>

                <div className="request-review-row">
                  <span>Amount</span>
                  <strong>
                    LKR{" "}
                    {Number(amount || 0).toLocaleString("en-LK", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                </div>

                <div className="request-review-row">
                  <span>Purpose</span>
                  <strong>{purpose}</strong>
                </div>

                <div className="request-review-row">
                  <span>Request type</span>
                  <strong>{requestType}</strong>
                </div>

                <div className="request-review-row">
                  <span>Attachments</span>
                  <strong>{attachments.length} file(s)</strong>
                </div>
              </div>
            )}

            {errorMsg && (
              <p
                style={{
                  color: "#e04b4b",
                  fontSize: "12px",
                  margin: "12px 0 0",
                }}
              >
                {errorMsg}
              </p>
            )}

            <div className="request-wizard-actions">
              <button
                type="button"
                className="request-cancel-button"
                onClick={() => router.push("/dashboard/requests")}
              >
                Cancel
              </button>

              <div>
                {step > 1 && (
                  <button
                    type="button"
                    className="request-back-button"
                    onClick={() => setStep(step - 1)}
                  >
                    Back
                  </button>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    className="request-next-button"
                    onClick={handleNextStep}
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    className="request-next-button"
                    disabled={submitting}
                    onClick={handleSubmit}
                  >
                    {submitting ? "Submitting..." : "Submit Request"}
                  </button>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
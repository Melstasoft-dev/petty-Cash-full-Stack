"use client";

import React, { useEffect, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PLATFORM_TOKEN_KEY = "pc_platform_token";
const PLATFORM_EMAIL_KEY = "pc_platform_email";

interface CompanyRecord {
  company_id: number;
  company_name: string;
  company_code: string;
  company_status: string;
  license_status: string;
  rejection_reason: string | null;
  created_at: string;
  admin_user_id: number | null;
  admin_name: string | null;
  admin_email: string | null;
  admin_contact: string | null;
  admin_status: string | null;
}

interface PendingAdminRecord {
  user_id: number;
  full_name: string;
  email: string;
  epf_no: string | null;
  contact_no: string | null;
  user_status: string;
  created_at: string;
  company_id: number;
  company_name: string;
  company_code: string;
  license_status: string;
  role_name: string;
}

interface OverviewCounts {
  pendingCompanies: number;
  approvedCompanies: number;
  rejectedCompanies: number;
  suspendedCompanies: number;
  pendingAdmins: number;
}

export default function PlatformApprovalsPage() {
  const [platformToken, setPlatformToken] = useState<string | null>(null);
  const [approverEmail, setApproverEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loadingData, setLoadingData] = useState(false);
  const [actionBusyKey, setActionBusyKey] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<
    "PENDING" | "ADMINS" | "APPROVED" | "REJECTED" | "SUSPENDED"
  >("PENDING");

  const [counts, setCounts] = useState<OverviewCounts>({
    pendingCompanies: 0,
    approvedCompanies: 0,
    rejectedCompanies: 0,
    suspendedCompanies: 0,
    pendingAdmins: 0,
  });
  const [companies, setCompanies] = useState<CompanyRecord[]>([]);
  const [pendingAdmins, setPendingAdmins] = useState<PendingAdminRecord[]>([]);

  useEffect(() => {
    const savedToken = sessionStorage.getItem(PLATFORM_TOKEN_KEY);
    const savedEmail = sessionStorage.getItem(PLATFORM_EMAIL_KEY);
    if (savedEmail) setApproverEmail(savedEmail);
    if (savedToken) {
      setPlatformToken(savedToken);
    }
  }, []);

  async function loadOverview(tokenToUse: string) {
    setLoadingData(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/platform/overview`, {
        headers: {
          Authorization: `Bearer ${tokenToUse}`,
        },
      });
      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        sessionStorage.removeItem(PLATFORM_TOKEN_KEY);
        setPlatformToken(null);
        setAuthError(data.message || "Platform session expired.");
        setLoadingData(false);
        return;
      }

      if (!res.ok) {
        setErrorMsg(data.message || "Failed to load platform data.");
        setLoadingData(false);
        return;
      }

      setCounts(data.counts);
      setCompanies(data.companies || []);
      setPendingAdmins(data.pendingAdmins || []);
    } catch {
      setErrorMsg("Unable to connect to backend server.");
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (platformToken) {
      loadOverview(platformToken);
    }
  }, [platformToken]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/platform/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: approverEmail }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.message || "Failed to send OTP.");
        setAuthLoading(false);
        return;
      }

      sessionStorage.setItem(PLATFORM_EMAIL_KEY, approverEmail.trim().toLowerCase());
      setOtpSent(true);
      setAuthMessage(
        data.message || "Verification code sent to approver email(s)."
      );
    } catch {
      setAuthError("Network error while requesting code.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/platform/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: approverEmail, code: otpCode }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.message || "Invalid verification code.");
        setAuthLoading(false);
        return;
      }

      sessionStorage.setItem(PLATFORM_TOKEN_KEY, data.token);
      setPlatformToken(data.token);
      setOtpCode("");
    } catch {
      setAuthError("Network error while verifying code.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLockConsole() {
    sessionStorage.removeItem(PLATFORM_TOKEN_KEY);
    setPlatformToken(null);
    setOtpSent(false);
    setOtpCode("");
  }

  async function runAction(
    busyKey: string,
    endpoint: string,
    body?: Record<string, unknown>
  ) {
    if (!platformToken) return;
    setActionBusyKey(busyKey);
    setBannerMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${platformToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || "Action failed.");
        setActionBusyKey(null);
        return;
      }

      setBannerMsg(data.message || "Action completed.");
      await loadOverview(platformToken);
    } catch {
      setErrorMsg("Network error while executing action.");
    } finally {
      setActionBusyKey(null);
    }
  }

  async function handleRejectCompany(comp: CompanyRecord) {
    const reason = window.prompt(
      `Enter rejection reason for "${comp.company_name}" (${comp.company_code}):`,
      "Unauthorized or unverified company registration."
    );
    if (reason === null) return;
    await runAction(
      `reject-comp-${comp.company_id}`,
      `/api/platform/companies/${comp.company_id}/reject`,
      { reason }
    );
  }

  async function handleRejectAdmin(adm: PendingAdminRecord) {
    const reason = window.prompt(
      `Enter rejection reason for Admin "${adm.full_name}" (${adm.email}):`,
      "Admin role assignment not approved."
    );
    if (reason === null) return;
    await runAction(
      `reject-adm-${adm.user_id}`,
      `/api/platform/users/${adm.user_id}/reject`,
      { reason }
    );
  }

  // OTP Login Screen when not authenticated
  if (!platformToken) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-lg border border-slate-200 p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">
            Platform Access Verification
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Enter a registered approver email to send a one-time code to all
            active platform approvers.
          </p>

          {authError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {authError}
            </div>
          )}
          {authMessage && (
            <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-800">
              {authMessage}
            </div>
          )}

          <form onSubmit={handleRequestOtp} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Approver Email
              </label>
              <input
                type="email"
                required
                value={approverEmail}
                onChange={(e) => setApproverEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-lg bg-teal-800 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50"
            >
              {authLoading ? "Sending Code..." : "Send One-Time Code"}
            </button>
          </form>

          {otpSent && (
            <form
              onSubmit={handleVerifyOtp}
              className="mt-5 pt-5 border-t border-slate-200 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  6-Digit Code from Email
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tracking-widest text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {authLoading ? "Verifying..." : "Verify & Open Console"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const filteredCompanies = companies.filter((c) => {
    const lic = String(c.license_status || "").toUpperCase();
    const st = String(c.company_status || "").toUpperCase();
    if (activeTab === "PENDING") {
      return lic === "PENDING_APPROVAL" || st === "PENDING";
    }
    if (activeTab === "APPROVED") {
      return lic === "APPROVED" && st === "ACTIVE";
    }
    if (activeTab === "REJECTED") {
      return lic === "REJECTED";
    }
    if (activeTab === "SUSPENDED") {
      return lic === "SUSPENDED";
    }
    return false;
  });

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-xl border border-slate-200 p-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Platform Approvals & License Control
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Signed in as <strong>{approverEmail}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadOverview(platformToken)}
              disabled={loadingData}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {loadingData ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={handleLockConsole}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
            >
              Lock Console
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Pending Companies</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">
              {counts.pendingCompanies}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Pending Admins</div>
            <div className="text-2xl font-bold text-orange-600 mt-1">
              {counts.pendingAdmins}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Approved / Active</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {counts.approvedCompanies}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Rejected</div>
            <div className="text-2xl font-bold text-red-600 mt-1">
              {counts.rejectedCompanies}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Suspended</div>
            <div className="text-2xl font-bold text-slate-700 mt-1">
              {counts.suspendedCompanies}
            </div>
          </div>
        </div>

        {bannerMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {bannerMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: "PENDING", label: `Pending Companies (${counts.pendingCompanies})` },
            { key: "ADMINS", label: `Pending Admins (${counts.pendingAdmins})` },
            { key: "APPROVED", label: `Approved (${counts.approvedCompanies})` },
            { key: "REJECTED", label: `Rejected (${counts.rejectedCompanies})` },
            { key: "SUSPENDED", label: `Suspended (${counts.suspendedCompanies})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.key
                  ? "bg-teal-800 text-white"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "ADMINS" ? (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Email / Contact</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Role / Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingAdmins.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No pending Admin role requests.
                    </td>
                  </tr>
                ) : (
                  pendingAdmins.map((adm) => (
                    <tr key={adm.user_id} className="border-b border-slate-100">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {adm.full_name}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <div>{adm.email}</div>
                        {adm.contact_no && (
                          <div className="text-xs text-slate-500">{adm.contact_no}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {adm.company_name} ({adm.company_code})
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          {adm.role_name} — {adm.user_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          disabled={actionBusyKey === `approve-adm-${adm.user_id}`}
                          onClick={() =>
                            runAction(
                              `approve-adm-${adm.user_id}`,
                              `/api/platform/users/${adm.user_id}/approve`
                            )
                          }
                          className="rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyKey === `reject-adm-${adm.user_id}`}
                          onClick={() => handleRejectAdmin(adm)}
                          className="rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Requested Admin</th>
                  <th className="py-3 px-4">Status / License</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCompanies.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No companies in this view.
                    </td>
                  </tr>
                ) : (
                  filteredCompanies.map((comp) => {
                    const isApproved =
                      comp.license_status === "APPROVED" &&
                      comp.company_status === "ACTIVE";
                    return (
                      <tr
                        key={comp.company_id}
                        className="border-b border-slate-100"
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {comp.company_name}
                          </div>
                          <div className="text-xs text-slate-500">
                            Code: {comp.company_code} | ID: #{comp.company_id}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          <div>{comp.admin_name || "—"}</div>
                          <div className="text-xs text-slate-500">
                            {comp.admin_email || ""}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                            {comp.license_status} ({comp.company_status})
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                          {comp.rejection_reason || "—"}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          {!isApproved && (
                            <button
                              type="button"
                              disabled={
                                actionBusyKey === `approve-comp-${comp.company_id}`
                              }
                              onClick={() =>
                                runAction(
                                  `approve-comp-${comp.company_id}`,
                                  `/api/platform/companies/${comp.company_id}/approve`
                                )
                              }
                              className="rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              Approve
                            </button>
                          )}
                          {comp.license_status !== "REJECTED" && (
                            <button
                              type="button"
                              disabled={
                                actionBusyKey === `reject-comp-${comp.company_id}`
                              }
                              onClick={() => handleRejectCompany(comp)}
                              className="rounded bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          )}
                          {isApproved && (
                            <button
                              type="button"
                              disabled={
                                actionBusyKey === `suspend-comp-${comp.company_id}`
                              }
                              onClick={() =>
                                runAction(
                                  `suspend-comp-${comp.company_id}`,
                                  `/api/platform/companies/${comp.company_id}/suspend`
                                )
                              }
                              className="rounded bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                            >
                              Suspend
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
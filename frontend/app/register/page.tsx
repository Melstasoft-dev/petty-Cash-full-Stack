"use client";

import React, { useState } from "react";
import Link from "next/link";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function RegisterPage() {
  const [companyName, setCompanyName] = useState("");
  const [companyCode, setCompanyCode] = useState("");
  const [departmentCode, setDepartmentCode] = useState("HQ");
  const [fullName, setFullName] = useState("");
  const [epfNo, setEpfNo] = useState("");
  const [contactNo, setContactNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingInfo, setPendingInfo] = useState<{
    message: string;
    companyName: string;
    companyCode: string;
    email: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: companyName,
          company_code: companyCode,
          department_code: departmentCode,
          full_name: fullName,
          epf_no: epfNo,
          contact_no: contactNo,
          email,
          password,
          confirm_password: confirmPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.message || "Registration failed.");
        setSubmitting(false);
        return;
      }

      if (data.pendingApproval) {
        // Ensure no stale auth token is stored
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setPendingInfo({
          message:
            data.message ||
            "Your company and administrator account are pending platform approval before sign-in access is enabled.",
          companyName: data.company?.name || companyName,
          companyCode: data.company?.code || companyCode.toUpperCase(),
          email: data.user?.email || email,
        });
      }
    } catch {
      setErrorMsg("Unable to reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-teal-950">
            Company & Admin Registration
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Register a new company workspace. New company registrations are
            reviewed and activated by the platform team.
          </p>
        </div>

        {pendingInfo ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-5 space-y-3">
            <div className="text-base font-semibold text-amber-900">
              Pending Platform Approval
            </div>
            <p className="text-sm text-amber-800">{pendingInfo.message}</p>
            <div className="text-xs text-amber-900 bg-white/80 rounded p-3 border border-amber-200 space-y-1">
              <div>
                <strong>Company:</strong> {pendingInfo.companyName} (
                {pendingInfo.companyCode})
              </div>
              <div>
                <strong>Admin Email:</strong> {pendingInfo.email}
              </div>
              <div>
                <strong>Status:</strong> PENDING_APPROVAL
              </div>
            </div>
            <div className="pt-2 flex items-center gap-4">
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-900"
              >
                Back to Sign In
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPendingInfo(null);
                  setCompanyName("");
                  setCompanyCode("");
                  setEmail("");
                  setPassword("");
                  setConfirmPassword("");
                }}
                className="text-sm text-slate-600 hover:text-slate-900 underline"
              >
                Register another company
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Holdings"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Company Code *
                </label>
                <input
                  type="text"
                  required
                  value={companyCode}
                  onChange={(e) => setCompanyCode(e.target.value)}
                  placeholder="e.g. ACM01"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Initial Unit / Dept Code
                </label>
                <input
                  type="text"
                  value={departmentCode}
                  onChange={(e) => setDepartmentCode(e.target.value)}
                  placeholder="HQ"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admin Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  EPF / Employee No
                </label>
                <input
                  type="text"
                  value={epfNo}
                  onChange={(e) => setEpfNo(e.target.value)}
                  placeholder="EPF-001"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Number
                </label>
                <input
                  type="text"
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                  placeholder="07XXXXXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, letter, number, symbol"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-teal-800 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-50"
            >
              {submitting ? "Submitting Request..." : "Submit Company Sign-Up"}
            </button>

            <div className="text-center text-sm text-slate-600 pt-2">
              Already approved?{" "}
              <Link href="/" className="font-semibold text-teal-800 hover:underline">
                Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
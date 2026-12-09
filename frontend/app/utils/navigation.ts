import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export const routes: Record<string, string> = {
  Login: "/",
  Register: "/register",

  Dashboard: "/dashboard",
  Users: "/dashboard/users",
  "Roles & Permissions": "/dashboard/roles",
  "Role Management": "/dashboard/roles",
  "Create Role": "/dashboard/roles/create",
  "Action Management": "/dashboard/roles/actions/add",
  "Assign Actions to Role": "/dashboard/roles/assign-actions",

  Companies: "/dashboard/companies",
  Departments: "/dashboard/departments",
  Categories: "/dashboard/categories",
  "Approval Hierarchy": "/dashboard/approvals/hierarchy",
  "Petty Cash Accounts": "/dashboard/accounts",
  "GRN Management": "/dashboard/grn",
  Settings: "/dashboard/settings",

  Requests: "/dashboard/requests",
  "My Requests": "/dashboard/requests",
  "Department Requests": "/dashboard/requests",
  "Create IOU Request": "/dashboard/requests/iou",
  Payments: "/dashboard/payments",
  "Payment Management": "/dashboard/payments",
  "Payment Processing": "/dashboard/payments/process",
  "Payment History": "/dashboard/payments/history",
  "IOU Chit": "/dashboard/iou-chit",
  "IOU Settlements": "/dashboard/iou-settlements",
  "Settlement Submission": "/dashboard/iou-settlements/submit",

  "Approval Dashboard": "/dashboard/approvals",
  "Approval History": "/dashboard/approvals/history",
  "Request Approval Details": "/dashboard/approvals/review",

  "Finance Dashboard": "/dashboard/finance",
  "Cash Ledger": "/dashboard/finance/ledger",
  "Cash Box Receipt": "/dashboard/finance/cash-box-receipt",

  "Audit Dashboard": "/dashboard/audit",
  "Audit Logs": "/dashboard/audit/logs",
  "Reports and Export": "/dashboard/audit/reports",
  Reports: "/dashboard/reports",

  "Receipt / Attachment Management": "/dashboard/receipts",
  "Receipt Management": "/dashboard/receipts",
};

export function navigate(router: AppRouterInstance, page: string) {
  const path = routes[page];

  if (path) {
    router.push(path);
  } else {
    console.warn(`Route not found: ${page}`);
  }
}
"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Building2,
  Network,
  Tags,
  Wallet,
  ClipboardList,
  CreditCard,
  RefreshCw,
  ScrollText,
  ChartNoAxesColumn,
  Settings,
  ClipboardCheck,
  History,
  FileCheck,
  Banknote,
  BookOpen,
  Receipt,
  FileText,
  ChevronDown,
  PackageCheck,
  PlusCircle,
  FileSpreadsheet,
  FileSearch,
  LogOut,
} from "lucide-react";

type MenuItem = {
  label: string;
  path: string;
  icon: React.ElementType;
};

type MenuSection = {
  label: string;
  icon: React.ElementType;
  items: MenuItem[];
};

export type SidebarRole =
  | "Admin"
  | "Finance"
  | "Company User"
  | "Supervisor"
  | "Approver"
  | "Auditor";

type SidebarProps = {
  activePage?: string;
  onNavigate?: (page: string) => void;
  userRole?: SidebarRole;
};

const companyUserMenuItems: MenuItem[] = [
  { label: "Dashboard", path: "/dashboard/company-user", icon: LayoutDashboard },
  { label: "My Requests", path: "/dashboard/requests", icon: ClipboardList },
  { label: "Create IOU Request", path: "/dashboard/requests/iou", icon: PlusCircle },
  { label: "IOU Settlements", path: "/dashboard/iou-settlements", icon: RefreshCw },
  { label: "Settlement Submission", path: "/dashboard/iou-settlements/submit", icon: FileCheck },
  { label: "Receipt / Attachment Management", path: "/dashboard/receipts", icon: FileText },
];

const supervisorMenuItems: MenuItem[] = [
  { label: "Dashboard", path: "/dashboard/company-user", icon: LayoutDashboard },
  { label: "Department Requests", path: "/dashboard/requests", icon: ClipboardList },
  { label: "Create IOU Request", path: "/dashboard/requests/iou", icon: PlusCircle },
  { label: "IOU Settlements", path: "/dashboard/iou-settlements", icon: RefreshCw },
  { label: "Settlement Submission", path: "/dashboard/iou-settlements/submit", icon: FileCheck },
  { label: "Receipt / Attachment Management", path: "/dashboard/receipts", icon: FileText },
];

const menuSections: MenuSection[] = [
  {
    label: "Admin",
    icon: ShieldCheck,
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { label: "Users", path: "/dashboard/users", icon: Users },
      { label: "Role Management", path: "/dashboard/roles", icon: ShieldCheck },
      { label: "Create Role", path: "/dashboard/roles/create", icon: PlusCircle },
      { label: "Action Management", path: "/dashboard/roles/actions/add", icon: Settings },
      { label: "Assign Actions to Role", path: "/dashboard/roles/assign-actions", icon: ShieldCheck },
      { label: "Companies", path: "/dashboard/companies", icon: Building2 },
      { label: "Departments", path: "/dashboard/departments", icon: Network },
      { label: "Categories", path: "/dashboard/categories", icon: Tags },
      { label: "Approval Hierarchy", path: "/dashboard/approvals/hierarchy", icon: ClipboardCheck },
      { label: "Petty Cash Accounts", path: "/dashboard/accounts", icon: Wallet },
      { label: "GRN Management", path: "/dashboard/grn", icon: PackageCheck },
      { label: "Audit Logs", path: "/dashboard/audit-logs", icon: ScrollText },
      { label: "Reports", path: "/dashboard/reports", icon: ChartNoAxesColumn },
      { label: "Settings", path: "/dashboard/settings", icon: Settings },
    ],
  },
  {
    label: "Finance",
    icon: Banknote,
    items: [
      { label: "Finance Dashboard", path: "/dashboard/finance", icon: LayoutDashboard },
      { label: "Payment Management", path: "/dashboard/payments", icon: CreditCard },
      { label: "Payment Processing", path: "/dashboard/payments/process", icon: Wallet },
      { label: "Payment History", path: "/dashboard/payments/history", icon: History },
      { label: "Cash Ledger", path: "/dashboard/finance/ledger", icon: BookOpen },
      { label: "Cash Box Receipt", path: "/dashboard/finance/cash-box-receipt", icon: Receipt },
      { label: "IOU Chit", path: "/dashboard/iou-chit", icon: FileSpreadsheet },
      { label: "IOU Settlements", path: "/dashboard/iou-settlements", icon: RefreshCw },
      { label: "Settlement Submission", path: "/dashboard/iou-settlements/submit", icon: FileCheck },
      { label: "Receipt Management", path: "/dashboard/receipts", icon: FileText },
    ],
  },
  {
    label: "Company User",
    icon: Building2,
    items: companyUserMenuItems,
  },
  {
    label: "Supervisor",
    icon: ClipboardCheck,
    items: supervisorMenuItems,
  },
  {
    label: "Approver",
    icon: ClipboardCheck,
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { label: "Approval Dashboard", path: "/dashboard/approvals", icon: ClipboardCheck },
      { label: "Request Approval Details", path: "/dashboard/approvals/review", icon: FileCheck },
      { label: "Approval History", path: "/dashboard/approvals/history", icon: History },
    ],
  },
  {
    label: "Auditor",
    icon: FileSearch,
    items: [
      { label: "Audit Dashboard", path: "/dashboard/audit", icon: LayoutDashboard },
      { label: "Audit Logs", path: "/dashboard/audit/logs", icon: ScrollText },
      { label: "Reports and Export", path: "/dashboard/audit/reports", icon: ChartNoAxesColumn },
    ],
  },
];

function normalizeRoleToSection(rawRole: string): SidebarRole | null {
  const cleaned = rawRole.trim().toLowerCase();
  if (cleaned === "admin" || cleaned === "system administrator") return "Admin";
  if (cleaned === "financial user" || cleaned === "finance") return "Finance";
  if (cleaned === "company user") return "Company User";
  if (cleaned === "supervisor" || cleaned === "department supervisor") {
    return "Supervisor";
  }
  if (cleaned === "approver") return "Approver";
  if (cleaned === "auditor") return "Auditor";
  return null;
}

export default function Sidebar({
  activePage,
  onNavigate,
  userRole,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [storedSections, setStoredSections] = useState<SidebarRole[] | null>(
    null
  );
  const [openMenus, setOpenMenus] = useState<string[]>([]);

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem("petty_cash_user");
      if (!rawUser) {
        setStoredSections([]);
        return;
      }

      const parsed = JSON.parse(rawUser);
      const rawRoles: string[] = Array.isArray(parsed?.roles)
        ? parsed.roles
        : parsed?.role
        ? [parsed.role]
        : [];

      const mapped = Array.from(
        new Set(
          rawRoles
            .map(normalizeRoleToSection)
            .filter((r): r is SidebarRole => r !== null)
        )
      );

      setStoredSections(mapped);
    } catch {
      setStoredSections([]);
    }
  }, []);

  const allowedSections = useMemo<SidebarRole[]>(() => {
    if (storedSections && storedSections.length > 0) {
      if (storedSections.includes("Admin")) {
        return [
          "Admin",
          "Finance",
          "Company User",
          "Supervisor",
          "Approver",
          "Auditor",
        ];
      }
      return storedSections;
    }
    if (userRole) {
      if (userRole === "Admin") {
        return [
          "Admin",
          "Finance",
          "Company User",
          "Supervisor",
          "Approver",
          "Auditor",
        ];
      }
      return [userRole];
    }
    return [];
  }, [storedSections, userRole]);

  const visibleSections = useMemo(
    () =>
      menuSections.filter((section) =>
        allowedSections.includes(section.label as SidebarRole)
      ),
    [allowedSections]
  );

  const isActive = (item: MenuItem) => {
    return (
      pathname === item.path ||
      (item.path !== "/dashboard" &&
        pathname.startsWith(item.path + "/")) ||
      activePage === item.label
    );
  };

  useEffect(() => {
    if (visibleSections.length === 0) return;

    const activeSection =
      visibleSections.find((section) => section.items.some(isActive)) ||
      visibleSections[0];

    if (activeSection) {
      setOpenMenus((previous) =>
        previous.includes(activeSection.label)
          ? previous
          : [...previous, activeSection.label]
      );
    }
  }, [pathname, activePage, visibleSections]);

  const toggleMenu = (label: string) => {
    setOpenMenus((previous) =>
      previous.includes(label)
        ? previous.filter((item) => item !== label)
        : [...previous, label]
    );
  };

  const handleNavigate = (item: MenuItem) => {
    onNavigate?.(item.label);
    router.push(item.path);
  };

  const handleLogout = () => {
    localStorage.removeItem("petty_cash_token");
    localStorage.removeItem("petty_cash_user");
    router.push("/");
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img
          src="/petty-cash-logo2.png"
          alt="Petty Cash System"
          className="sidebar-logo-image"
        />
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {visibleSections.map((section) => {
          const SectionIcon = section.icon;
          const isOpen = openMenus.includes(section.label);
          const hasActiveItem = section.items.some(isActive);

          return (
            <div className="sidebar-menu-group" key={section.label}>
              <button
                type="button"
                className={`sidebar-link sidebar-dropdown-trigger ${
                  hasActiveItem ? "active" : ""
                }`}
                onClick={() => toggleMenu(section.label)}
                aria-expanded={isOpen}
              >
                <SectionIcon size={18} strokeWidth={1.8} />
                <span>{section.label}</span>
                <ChevronDown
                  size={16}
                  className={`sidebar-chevron ${isOpen ? "rotated" : ""}`}
                />
              </button>

              {isOpen && (
                <div className="sidebar-submenu">
                  {section.items.map((item) => {
                    const ItemIcon = item.icon;
                    const active = isActive(item);

                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => handleNavigate(item)}
                        className={`sidebar-link sidebar-sublink ${
                          active ? "active" : ""
                        }`}
                        aria-current={active ? "page" : undefined}
                      >
                        <ItemIcon size={16} strokeWidth={1.8} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div style={{ marginTop: "auto", paddingTop: "12px" }}>
        <button
          type="button"
          onClick={handleLogout}
          className="sidebar-link"
        >
          <LogOut size={16} strokeWidth={1.8} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
export interface ActiveSession {
  token: string | null;
  fullName: string;
  roleLabel: string;
}

export function getAuthHeaders(token?: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const jsonStr = atob(padded);
    return JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractUserMeta(
  obj: unknown
): { fullName?: string; roleLabel?: string; token?: string } {
  if (!obj || typeof obj !== "object") return {};
  const record = obj as Record<string, unknown>;
  const userObj =
    record.user && typeof record.user === "object"
      ? (record.user as Record<string, unknown>)
      : record;

  const roles = Array.isArray(userObj.roles)
    ? userObj.roles.filter((r): r is string => typeof r === "string" && r.trim().length > 0)
    : [];

  const fullName =
    (typeof userObj.fullName === "string" && userObj.fullName.trim()) ||
    (typeof userObj.full_name === "string" && userObj.full_name.trim()) ||
    (typeof userObj.name === "string" && userObj.name.trim()) ||
    (typeof userObj.username === "string" && userObj.username.trim()) ||
    undefined;

  const roleLabel =
    (roles.length > 0 && roles.join(", ")) ||
    (typeof userObj.role === "string" && userObj.role.trim()) ||
    (typeof userObj.role_name === "string" && userObj.role_name.trim()) ||
    (typeof userObj.roleName === "string" && userObj.roleName.trim()) ||
    undefined;

  const token =
    (typeof record.token === "string" && record.token.trim()) ||
    (typeof record.accessToken === "string" && record.accessToken.trim()) ||
    undefined;

  return { fullName, roleLabel, token };
}

export function getActiveSession(): ActiveSession {
  if (typeof window === "undefined") {
    return { token: null, fullName: "Admin User", roleLabel: "Admin" };
  }

  const storages = [localStorage, sessionStorage];

  let token: string | null = null;
  for (const store of storages) {
    const found =
      store.getItem("petty_cash_token") ||
      store.getItem("token") ||
      store.getItem("authToken") ||
      store.getItem("accessToken") ||
      store.getItem("pettyCashToken");
    if (found && found.trim()) {
      token = found.trim();
      break;
    }
  }

  let fullName = "";
  let roleLabel = "";

  for (const store of storages) {
    for (const userKey of ["petty_cash_user", "user", "authUser"]) {
      const rawUser = store.getItem(userKey);
      if (!rawUser) continue;
      try {
        const parsed = JSON.parse(rawUser);
        const extracted = extractUserMeta(parsed);
        if (!token && extracted.token) token = extracted.token;
        if (!fullName && extracted.fullName) fullName = extracted.fullName;
        if (!roleLabel && extracted.roleLabel) roleLabel = extracted.roleLabel;
      } catch {
        // Ignore invalid JSON
      }
    }
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const rawVal = localStorage.getItem(key);
    if (!rawVal) continue;

    if (!token && rawVal.startsWith("eyJ") && rawVal.split(".").length === 3) {
      token = rawVal.trim();
      continue;
    }

    if (rawVal.startsWith("{")) {
      try {
        const parsed = JSON.parse(rawVal);
        const extracted = extractUserMeta(parsed);
        if (!token && extracted.token) token = extracted.token;
        if (!fullName && extracted.fullName) fullName = extracted.fullName;
        if (!roleLabel && extracted.roleLabel) roleLabel = extracted.roleLabel;
      } catch {
        // Ignore non-JSON values
      }
    }
  }

  if (token && (!fullName || !roleLabel)) {
    const payload = decodeJwtPayload(token);
    if (payload) {
      const claimMeta = extractUserMeta(payload);
      if (!fullName && claimMeta.fullName) fullName = claimMeta.fullName;
      if (!roleLabel && claimMeta.roleLabel) roleLabel = claimMeta.roleLabel;
    }
  }

  return {
    token,
    fullName: fullName || "Admin User",
    roleLabel: roleLabel || "Admin",
  };
}
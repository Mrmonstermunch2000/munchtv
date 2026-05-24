const TENANT_QUERY_PARAM = "tenant";
const TENANT_STORAGE_KEY = "munch-tv:last-tenant";

function sanitizeTenantId(value: string | null | undefined) {
  const tenant = value?.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return tenant || "default";
}

function tenantFromHostname(hostname: string) {
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".pages.dev") ||
    hostname.endsWith(".workers.dev")
  ) {
    return null;
  }

  return hostname.split(".")[0] || null;
}

export function resolveTenantId() {
  if (typeof window === "undefined") {
    return "default";
  }

  const params = new URLSearchParams(window.location.search);
  const queryTenant = params.get(TENANT_QUERY_PARAM);

  if (queryTenant) {
    const tenantId = sanitizeTenantId(queryTenant);
    localStorage.setItem(TENANT_STORAGE_KEY, tenantId);
    return tenantId;
  }

  return sanitizeTenantId(
    tenantFromHostname(window.location.hostname) ||
      localStorage.getItem(TENANT_STORAGE_KEY) ||
      import.meta.env.VITE_TENANT_ID ||
      "default",
  );
}

export const tenantId = resolveTenantId();
export const tenantAuthStorageKey = `munch-tv:${tenantId}:supabase-auth`;
export const tenantSessionStorageKey = `munch-tv:${tenantId}:last-session`;


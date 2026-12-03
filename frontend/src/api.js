const BASE_URL = "http://127.0.0.1:8000";

async function getJSON(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status} on ${path}`);
  return res.json();
}

export function fetchStats() {
  return getJSON("/api/stats");
}

export function fetchAlerts({ severity, srcIp, signature, limit = 50, offset = 0 } = {}) {
  const params = new URLSearchParams();
  if (severity) params.set("severity", severity);
  if (srcIp) params.set("src_ip", srcIp);
  if (signature) params.set("signature", signature);
  params.set("limit", limit);
  params.set("offset", offset);
  return getJSON(`/api/alerts?${params.toString()}`);
}

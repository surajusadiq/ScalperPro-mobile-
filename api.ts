export type EaStatus = {
  ok: boolean;
  command: "START" | "STOP" | "EMERGENCY_STOP" | string;
  updatedAt: string;
  lastPollAt: string | null;
  pollAgeSeconds: number | null;
  online: boolean;
};

export async function request(
  baseUrl: string,
  secret: string,
  path: string,
  method: "GET" | "POST" = "GET"
) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-EA-Control-Secret": secret
    }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

export const getStatus = (baseUrl: string, secret: string) =>
  request(baseUrl, secret, "/api/ea/status");

export const sendCommand = (
  baseUrl: string,
  secret: string,
  command: "start" | "stop" | "emergency-stop"
) => request(baseUrl, secret, `/api/ea/${command}`, "POST");

export const getHealth = (baseUrl: string) =>
  request(baseUrl, "", "/health");


export const BACKEND_URL = "http://localhost:5000";
export const AI_SERVICE_URL = "http://127.0.0.1:8001";

type ApiOptions = RequestInit & {
  token?: string;
};

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const { token, ...requestOptions } = options;

  const headers = new Headers(requestOptions.headers);

  if (!headers.has("Content-Type") && requestOptions.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${BACKEND_URL}${endpoint}`, {
    ...requestOptions,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.detail ||
      `Request failed with status ${response.status}`
    );
  }

  return data as T;
}

export async function aiRequest<T>(
  endpoint: string
): Promise<T> {
  const response = await fetch(`${AI_SERVICE_URL}${endpoint}`);

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.detail ||
      `AI service request failed: ${response.status}`
    );
  }

  return data as T;
}


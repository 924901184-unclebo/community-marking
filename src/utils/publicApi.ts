async function publicRequest<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `请求失败 (${res.status})`);
  }

  return res.json();
}

export const publicApi = {
  get: <T = any>(url: string) => publicRequest<T>(url),
  post: <T = any>(url: string, data?: any) =>
    publicRequest<T>(url, { method: 'POST', body: data ? JSON.stringify(data) : undefined }),
};

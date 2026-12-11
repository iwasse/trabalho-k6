export function buildJsonParams(token, tags = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return { headers, tags };
}

export function safeJson(response) {
  try {
    return response.json();
  } catch {
    return null;
  }
}

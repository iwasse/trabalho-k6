import http from 'k6/http';
import { check } from 'k6';
import { buildJsonParams, safeJson } from '../utils/httpHelpers.js';
import {
  authRegisterDuration,
  authLoginDuration,
  authSuccessRate,
  registeredUsersCount,
} from '../utils/metrics.js';

export function registerUser(baseUrl, userPayload) {
  const response = http.post(
    `${baseUrl}/auth/register`,
    JSON.stringify(userPayload),
    buildJsonParams(null, { endpoint: 'auth_register' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'register status is 201': (r) => r.status === 201,
    'register returned user id': () => Boolean(body && body.user && body.user.id),
  });

  authRegisterDuration.add(response.timings.duration);
  if (ok) {
    registeredUsersCount.add(1);
  }

  return { ok, user: body ? body.user : null };
}

export function loginUser(baseUrl, email, password) {
  const response = http.post(
    `${baseUrl}/auth/login`,
    JSON.stringify({ email, password }),
    buildJsonParams(null, { endpoint: 'auth_login' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'login status is 200': (r) => r.status === 200,
    'login returned JWT token': () => Boolean(body && body.token),
  });

  authLoginDuration.add(response.timings.duration);
  authSuccessRate.add(ok);

  return {
    ok,
    token: body ? body.token : null,
    user: body ? body.user : null,
  };
}

export function getAuthenticatedProfile(baseUrl, token) {
  const response = http.get(
    `${baseUrl}/auth/me`,
    buildJsonParams(token, { endpoint: 'auth_me' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'auth/me status is 200': (r) => r.status === 200,
    'auth/me returned user email': () => Boolean(body && body.user && body.user.email),
  });

  return { ok, user: body ? body.user : null };
}

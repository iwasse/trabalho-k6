import http from 'k6/http';
import { check } from 'k6';
import { buildJsonParams, safeJson } from '../utils/httpHelpers.js';
import { productSearchDuration, lastCheckedStockGauge } from '../utils/metrics.js';

export function checkApiStatus(baseUrl) {
  const response = http.get(
    `${baseUrl}/status`,
    buildJsonParams(null, { endpoint: 'status' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'status endpoint is 200': (r) => r.status === 200,
    'status payload is ok': () => Boolean(body && body.status === 'ok'),
  });

  return { ok, body };
}

export function listCategories(baseUrl) {
  const response = http.get(
    `${baseUrl}/categories`,
    buildJsonParams(null, { endpoint: 'categories_list' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'categories status is 200': (r) => r.status === 200,
    'categories list is not empty': () => Boolean(body && Array.isArray(body.items) && body.items.length > 0),
  });

  return { ok, items: body && body.items ? body.items : [] };
}

export function listProducts(baseUrl, limit = 10, page = 1) {
  const response = http.get(
    `${baseUrl}/products?page=${page}&limit=${limit}`,
    buildJsonParams(null, { endpoint: 'products_list' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'products list status is 200': (r) => r.status === 200,
    'products list returned items': () => Boolean(body && Array.isArray(body.items) && body.items.length > 0),
  });

  return { ok, items: body && body.items ? body.items : [] };
}

export function searchProducts(baseUrl, searchTerm, category) {
  const query = `q=${encodeURIComponent(searchTerm)}&category=${encodeURIComponent(category)}&limit=10`;
  const response = http.get(
    `${baseUrl}/search/products?${query}`,
    buildJsonParams(null, { endpoint: 'products_search' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'search products status is 200': (r) => r.status === 200,
    'search products returned array': () => Boolean(body && Array.isArray(body.items)),
  });

  productSearchDuration.add(response.timings.duration);

  return { ok, items: body && body.items ? body.items : [] };
}

export function getProductStock(baseUrl, productId) {
  const response = http.get(
    `${baseUrl}/products/${productId}/stock`,
    buildJsonParams(null, { endpoint: 'product_stock' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'product stock status is 200': (r) => r.status === 200,
    'product stock is numeric': () => Boolean(body && typeof body.stock === 'number'),
  });

  if (ok) {
    lastCheckedStockGauge.add(body.stock);
  }

  return { ok, stock: body ? body.stock : null };
}

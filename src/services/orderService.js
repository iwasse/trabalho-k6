import http from 'k6/http';
import { check } from 'k6';
import { buildJsonParams, safeJson } from '../utils/httpHelpers.js';
import {
  orderCreationDuration,
  checkoutSuccessRate,
  ordersCreatedCount,
} from '../utils/metrics.js';

export function addItemToCart(baseUrl, token, productId, quantity) {
  const response = http.post(
    `${baseUrl}/cart/items`,
    JSON.stringify({ productId, quantity }),
    buildJsonParams(token, { endpoint: 'cart_add_item' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'add to cart status is 201': (r) => r.status === 201,
    'cart contains items': () => Boolean(body && Array.isArray(body.items) && body.items.length > 0),
  });

  return { ok, items: body && body.items ? body.items : [] };
}

export function createOrder(baseUrl, token) {
  const response = http.post(
    `${baseUrl}/orders`,
    null,
    buildJsonParams(token, { endpoint: 'orders_create' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'create order status is 201': (r) => r.status === 201,
    'order has id and PENDING status': () => Boolean(body && body.id && body.status === 'PENDING'),
  });

  orderCreationDuration.add(response.timings.duration);
  checkoutSuccessRate.add(ok);
  if (ok) {
    ordersCreatedCount.add(1);
  }

  return { ok, order: body };
}

export function getOrderById(baseUrl, token, orderId) {
  const response = http.get(
    `${baseUrl}/orders/${orderId}`,
    buildJsonParams(token, { endpoint: 'orders_get_by_id' })
  );

  const body = safeJson(response);
  const ok = check(response, {
    'get order status is 200': (r) => r.status === 200,
    'get order returned matching id': () => Boolean(body && body.id === orderId),
  });

  return { ok, order: body };
}

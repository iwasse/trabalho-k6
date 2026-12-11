import { Trend, Rate, Counter, Gauge } from 'k6/metrics';

export const authRegisterDuration = new Trend('auth_register_duration', true);
export const authLoginDuration = new Trend('auth_login_duration', true);
export const productSearchDuration = new Trend('product_search_duration', true);
export const orderCreationDuration = new Trend('order_creation_duration', true);

export const authSuccessRate = new Rate('auth_success_rate');
export const checkoutSuccessRate = new Rate('checkout_success_rate');

export const registeredUsersCount = new Counter('registered_users_count');
export const ordersCreatedCount = new Counter('orders_created_count');

export const lastCheckedStockGauge = new Gauge('last_checked_stock');

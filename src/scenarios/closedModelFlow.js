import { sleep } from 'k6';
import exec from 'k6/execution';
import { ENV } from '../config/env.js';
import { getTestDataRow } from '../data/dataLoader.js';
import { generateUniqueUser, randomThinkTime } from '../utils/dataGenerator.js';
import { registerUser, loginUser, getAuthenticatedProfile } from '../services/authService.js';
import { listProducts } from '../services/catalogService.js';
import { addItemToCart, createOrder, getOrderById } from '../services/orderService.js';

export function runClosedModelFlow(setupData) {
  const baseUrl = ENV.BASE_URL;
  const uniqueUser = generateUniqueUser();
  const dataRow = getTestDataRow(exec.vu.idInTest + exec.vu.iterationInScenario);

  const registration = registerUser(baseUrl, uniqueUser);
  if (!registration.ok) {
    return;
  }

  sleep(randomThinkTime(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

  const login = loginUser(baseUrl, uniqueUser.email, uniqueUser.password);
  if (!login.ok || !login.token) {
    return;
  }

  getAuthenticatedProfile(baseUrl, login.token);
  const targetPage = (exec.vu.iterationInScenario % 5) + 1;
  listProducts(baseUrl, 10, targetPage);

  sleep(randomThinkTime(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

  const fallbackProductId =
    setupData && setupData.sampleProducts && setupData.sampleProducts.length > 0
      ? setupData.sampleProducts[0].id
      : 1;
  const productId = dataRow.productId || fallbackProductId;
  const cartResult = addItemToCart(baseUrl, login.token, productId, dataRow.quantity);
  if (!cartResult.ok) {
    return;
  }

  sleep(randomThinkTime(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

  const orderResult = createOrder(baseUrl, login.token);
  if (orderResult.ok && orderResult.order && orderResult.order.id) {
    getOrderById(baseUrl, login.token, orderResult.order.id);
  }
}

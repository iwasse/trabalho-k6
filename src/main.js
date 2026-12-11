import { ENV, buildOptions } from './config/env.js';
import './data/dataLoader.js';
import { loginUser } from './services/authService.js';
import { checkApiStatus, listCategories, listProducts } from './services/catalogService.js';
import { runClosedModelFlow } from './scenarios/closedModelFlow.js';
import { runOpenModelFlow } from './scenarios/openModelFlow.js';

export const options = buildOptions();

export function setup() {
  const statusCheck = checkApiStatus(ENV.BASE_URL);
  if (!statusCheck.ok) {
    throw new Error(`API indisponível em ${ENV.BASE_URL}`);
  }

  const adminLogin = loginUser(ENV.BASE_URL, ENV.ADMIN_EMAIL, ENV.ADMIN_PASSWORD);
  if (!adminLogin.ok || !adminLogin.token) {
    throw new Error('Falha ao autenticar usuário administrador durante o setup');
  }

  const categoriesResult = listCategories(ENV.BASE_URL);
  const productsResult = listProducts(ENV.BASE_URL, 10, 1);

  return {
    adminToken: adminLogin.token,
    categories: categoriesResult.items,
    sampleProducts: productsResult.items,
  };
}

export function closedModelScenario(data) {
  runClosedModelFlow(data);
}

export function openModelScenario(data) {
  runOpenModelFlow(data);
}

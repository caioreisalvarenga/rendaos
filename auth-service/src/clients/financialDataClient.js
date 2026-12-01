import { env } from '../config/env.js';

/**
 * Abstraction over the Python financial data service (DIP).
 * Node depends on this client interface, not on FastAPI details.
 */
export class FinancialDataClient {
  constructor(baseUrl = env.pythonServiceUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async listProducts() {
    const resp = await fetch(`${this.baseUrl}/products`, {
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw Object.assign(new Error(`Financial service error: ${resp.status}`), {
        status: 502,
        detail: text,
      });
    }
    return resp.json();
  }

  async simulate(payload) {
    const resp = await fetch(`${this.baseUrl}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw Object.assign(new Error(data.detail || `Financial service error: ${resp.status}`), {
        status: resp.status >= 400 && resp.status < 500 ? resp.status : 502,
        detail: data,
      });
    }
    return data;
  }
}

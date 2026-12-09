import { estimateNetReturn, monthsUntilMaturity } from './format';

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function recommendProducts(products, { amount = 10000, objective = '', horizon = 'any', locale = 'pt-BR' } = {}) {
  const text = norm(objective);
  const wants = {
    emergency: /emergenc|reserva|liquidez|resgate|imprevist/.test(text),
    short: horizon === 'short' || /curto|agora|meses|6 m|12 m|um ano|1 ano/.test(text),
    medium: horizon === 'medium' || /medio|2 ano|3 ano|24|36/.test(text),
    long: horizon === 'long' || /longo|aposent|futuro|5 ano|10 ano|filho|faculdade/.test(text),
    profit: /lucro|rentab|render|ganhar|maior retorno|melhor retorno|rendimento/.test(text),
    taxFree: /isenc|imposto|ir\b|sem ir/.test(text),
    safety: /segur|conservador|proteg|risco baixo|tranquil/.test(text),
    predictable: /previs|fixo|prefix|certeza/.test(text),
    inflation: /inflac|ipca|poder de compra/.test(text),
  };
  // if nothing specified, default to profit + safety
  if (!Object.values(wants).some(Boolean)) { wants.profit = true; wants.safety = true; }

  const horizonMax = wants.short ? 12 : wants.medium ? 36 : wants.long ? 120 : (horizon === 'short' ? 12 : horizon === 'medium' ? 36 : horizon === 'long' ? 120 : Infinity);
  const horizonMin = wants.long ? 24 : 0;

  const amt = Math.max(1, Number(amount) || 10000);

  const scored = (products || []).map((p) => {
    const months = p.months_to_maturity ?? monthsUntilMaturity(p.maturity_date) ?? 12;
    const est = estimateNetReturn(p, amt, months) || {};
    const netAnnual = p.net_annual_rate ?? est.netAnnualized ?? 0;
    const netProfit = (p.net_profit_10000 != null ? (p.net_profit_10000 * (amt / 10000)) : est.netProfit) ?? 0;
    const minInv = Number(p.minimum_investment || 0);
    const affordable = minInv <= amt;
    const isTesouro = String(p.product_type).startsWith('tesouro_');
    const isSelic = p.product_type === 'tesouro_selic';
    const isIPCA = p.product_type === 'tesouro_ipca';
    const isPrefix = p.product_type === 'tesouro_prefixado';
    const isTaxFree = !!p.is_tax_exempt || p.product_type === 'lci' || p.product_type === 'lca';
    const hasFGC = !!p.has_fgc;
    const lowRisk = isTesouro || hasFGC || p.risk_label === 'Muito Baixo' || p.risk_label === 'Baixo';

    let score = netAnnual * 100; // base: net annual %
    const reasons = [];

    if (!affordable) score -= 50;

    if (wants.emergency) {
      if (isSelic) { score += 8; reasons.push('emergency'); }
      else if (months <= 12 && lowRisk) { score += 3; reasons.push('liquidity'); }
      else score -= 3;
      if (months > 24) score -= 4;
    }
    if (wants.short) {
      if (months <= 12) { score += 4; reasons.push('shortTerm'); }
      else if (months <= 24) score += 1;
      else score -= Math.min(6, (months - 24) / 12);
    }
    if (wants.medium) {
      if (months > 12 && months <= 48) { score += 3; reasons.push('mediumTerm'); }
    }
    if (wants.long) {
      if (months >= 24) { score += 3; reasons.push('longTerm'); }
      if (isIPCA) { score += 4; reasons.push('inflation'); }
    }
    if (wants.profit) {
      score += netAnnual * 20; // emphasize profit
      reasons.push('profit');
    }
    if (wants.taxFree) {
      if (isTaxFree) { score += 6; reasons.push('taxFree'); }
      else score -= 2;
    }
    if (wants.safety) {
      if (isTesouro) { score += 5; reasons.push('safetyGov'); }
      else if (hasFGC) { score += 4; reasons.push('safetyFGC'); }
      if (p.risk_label === 'Alto' || p.risk_label === 'Médio') score -= 4;
    }
    if (wants.predictable) {
      if (isPrefix) { score += 5; reasons.push('predictable'); }
      if (isSelic) score += 1;
    }
    if (wants.inflation) {
      if (isIPCA) { score += 6; reasons.push('inflation'); }
    }

    // horizon hard-ish preference
    if (horizonMax !== Infinity && months > horizonMax + 12) score -= 5;
    if (horizonMin > 0 && months < horizonMin) score -= 2;

    // small liquidity bonus for shorter terms when no long goal
    if (!wants.long && months <= 12) score += 0.5;

    // uniqueness of reasons
    const uniqReasons = [...new Set(reasons)].slice(0, 3);
    if (uniqReasons.length === 0) uniqReasons.push('profit');

    return { product: p, score, netAnnual, netProfit, months, affordable, reasons: uniqReasons, est };
  });

  const filtered = scored.filter((x) => x.affordable);
  const pool = filtered.length >= 3 ? filtered : scored;
  pool.sort((a, b) => b.score - a.score);
  return pool.slice(0, 4);
}

export const GOAL_PRESETS = [
  { id: 'profit', icon: '📈' },
  { id: 'emergency', icon: '🛟' },
  { id: 'safety', icon: '🛡️' },
  { id: 'taxFree', icon: '💸' },
  { id: 'short', icon: '⚡' },
  { id: 'long', icon: '🎯' },
];

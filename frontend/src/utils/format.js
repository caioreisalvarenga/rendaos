export function formatCurrency(value, locale = 'pt-BR') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '-';
  return Number(value).toLocaleString(locale, { style: 'currency', currency: 'BRL' });
}

export function formatPercent(decimal, digits = 2, locale = 'pt-BR') {
  if (decimal === null || decimal === undefined || Number.isNaN(Number(decimal))) return '-';
  return `${(Number(decimal) * 100).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}

export function formatDate(iso, locale = 'pt-BR') {
  if (!iso) return locale === 'en-US' ? 'No maturity' : 'Sem vencimento';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString(locale);
}

export function productTypeLabel(type, t) {
  if (t) return t(`productTypes.${type}`);
  const map = {
    tesouro_selic: 'Treasury Selic',
    tesouro_prefixado: 'Treasury Prefixado',
    tesouro_ipca: 'Treasury IPCA+',
    cdb: 'CDB',
    lci: 'LCI',
    lca: 'LCA',
  };
  return map[type] || type;
}

export function rateLabel(product, locale = 'pt-BR') {
  if (product.rate_type === 'percent_cdi') return `${(Number(product.annual_rate) * 100).toLocaleString(locale, { maximumFractionDigits: 0 })}% ${locale === 'en-US' ? 'of CDI' : 'do CDI'}`;
  if (product.rate_type === 'real') return `IPCA + ${formatPercent(product.annual_rate, 2, locale)}`;
  return `${formatPercent(product.annual_rate, 2, locale)} ${locale === 'en-US' ? 'p.a.' : 'a.a.'}`;
}

export function monthsUntilMaturity(maturityDate, fromDate = new Date()) {
  if (!maturityDate) return null;
  const maturity = new Date(maturityDate);
  if (Number.isNaN(maturity.getTime())) return null;
  const base = fromDate instanceof Date ? fromDate : new Date(fromDate);
  const months = (maturity.getFullYear() - base.getFullYear()) * 12 + (maturity.getMonth() - base.getMonth());
  return Math.max(1, months);
}

function irRateForDays(days) {
  if (days <= 180) return 0.225;
  if (days <= 360) return 0.20;
  if (days <= 720) return 0.175;
  return 0.15;
}

function isTesouro(type) {
  return String(type || '').startsWith('tesouro_');
}

export function estimateNetReturn(product, amount = 10000, months) {
  if (!product) return null;
  const m = Math.max(1, Number(months || monthsUntilMaturity(product.maturity_date) || 12));
  const days = Math.round(m * 30.4167);
  const annualRate = Number(product.annual_rate || 0); // already normalized as decimal annual
  // For percent_cdi, annual_rate is fraction of CDI (e.g. 1.1). Use CDI reference 14.15% as fallback.
  const cdi = 0.1415;
  const effectiveAnnual = product.rate_type === 'percent_cdi' ? cdi * annualRate : annualRate;
  const monthlyRate = Math.pow(1 + effectiveAnnual, 1 / 12) - 1;
  const grossValue = amount * Math.pow(1 + monthlyRate, m);
  const grossProfit = grossValue - amount;
  const taxExempt = !!product.is_tax_exempt || product.product_type === 'lci' || product.product_type === 'lca';
  const irRate = taxExempt ? 0 : irRateForDays(days);
  const irAmount = grossProfit * irRate;
  let b3Fee = 0;
  if (isTesouro(product.product_type)) {
    const b3Annual = 0.002; // 0.2% a.a.
    if (product.product_type === 'tesouro_selic') {
      const chargeable = Math.max(0, amount - 10000);
      b3Fee = chargeable * b3Annual * (m / 12);
    } else {
      b3Fee = amount * b3Annual * (m / 12);
    }
  }
  const netProfit = grossProfit - irAmount - b3Fee;
  const netValue = amount + netProfit;
  const netAnnualized = m > 0 ? Math.pow(netValue / amount, 12 / m) - 1 : 0;
  const netMonthly = netProfit / m;
  // Opportunity score: prioritize net annualized return, penalize very long lockups slightly
  const termPenalty = Math.max(0, (m - 24) * 0.0005); // small penalty after 24m
  const score = netAnnualized - termPenalty;
  return {
    months: m,
    days,
    grossValue,
    grossProfit,
    irRate,
    irAmount,
    b3Fee,
    netProfit,
    netValue,
    netAnnualized,
    netMonthly,
    score,
    isTaxExempt: taxExempt,
  };
}

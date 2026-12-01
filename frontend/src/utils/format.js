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

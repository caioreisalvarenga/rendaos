export function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '-';
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatPercent(decimal, digits = 2) {
  if (decimal === null || decimal === undefined || Number.isNaN(Number(decimal))) return '-';
  return `${(Number(decimal) * 100).toFixed(digits)}%`;
}

export function formatDate(iso) {
  if (!iso) return 'Sem vencimento';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('pt-BR');
}

export function productTypeLabel(type) {
  const map = {
    tesouro_selic: 'Tesouro Selic',
    tesouro_prefixado: 'Tesouro Prefixado',
    tesouro_ipca: 'Tesouro IPCA+',
    cdb: 'CDB',
    lci: 'LCI',
    lca: 'LCA',
  };
  return map[type] || type;
}

export function rateLabel(product) {
  if (product.rate_type === 'percent_cdi') return `${(product.annual_rate * 100).toFixed(0)}% do CDI`;
  if (product.rate_type === 'real') return `IPCA + ${formatPercent(product.annual_rate)}`;
  return `${formatPercent(product.annual_rate)} a.a.`;
}

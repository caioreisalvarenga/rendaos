import { useI18n } from '../hooks/useI18n';

export default function ProductFilters({ filters, setFilters, banks, layout = 'vertical' }) {
  const { t } = useI18n();
  const update = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));
  const horizontal = layout === 'horizontal';

  const typeOptions = [
    { value: 'all', label: t('products.allTypes') },
    { value: 'tesouro_selic', label: t('productTypes.tesouro_selic') },
    { value: 'tesouro_prefixado', label: t('productTypes.tesouro_prefixado') },
    { value: 'tesouro_ipca', label: t('productTypes.tesouro_ipca') },
    { value: 'cdb', label: t('productTypes.cdb') },
    { value: 'lci', label: t('productTypes.lci') },
    { value: 'lca', label: t('productTypes.lca') },
  ];

  const prazoOptions = [
    { value: 0, label: t('products.allTerms') },
    { value: 6, label: t('products.upToMonths', { months: 6 }) },
    { value: 12, label: t('products.upToMonths', { months: 12 }) },
    { value: 24, label: t('products.upToMonths', { months: 24 }) },
    { value: 36, label: t('products.upToMonths', { months: 36 }) },
    { value: 60, label: t('products.upToMonths', { months: 60 }) },
    { value: 120, label: t('products.upToMonths', { months: 120 }) },
  ];

  return (
    <aside className={`panel filters ${horizontal ? 'filters-horizontal' : ''}`}>
      <h2>{t('products.filtersTitle')}</h2>
      <div className={horizontal ? 'filters-row' : ''}>
        <div className="field">
          <label>{t('products.type')}</label>
          <select value={filters.type} onChange={(e) => update('type', e.target.value)}>
            {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="field">
          <label>{t('products.bank')}</label>
          <select value={filters.bank} onChange={(e) => update('bank', e.target.value)}>
            {banks.map((b) => (
              <option key={b} value={b}>{b === 'all' ? t('products.allBanks') : b}</option>
            ))}
          </select>
          {!horizontal && <div className="small muted" style={{ marginTop: 6 }}>{t('products.treasuryBrokerHint')}</div>}
        </div>

        <div className="field">
          <label>{t('products.maturity')}</label>
          <select value={filters.maxMonths} onChange={(e) => update('maxMonths', Number(e.target.value))}>
            {prazoOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="field">
          <label>{t('products.sort')}</label>
          <select value={filters.sort} onChange={(e) => update('sort', e.target.value)}>
            <option value="best">{t('products.sortBest')}</option>
            <option value="net_desc">{t('products.sortNetDesc')}</option>
            <option value="yield_desc">{t('products.sortYieldDesc')}</option>
            <option value="yield_asc">{t('products.sortYieldAsc')}</option>
            <option value="risk_asc">{t('products.sortRiskAsc')}</option>
            <option value="risk_desc">{t('products.sortRiskDesc')}</option>
          </select>
        </div>
      </div>
    </aside>
  );
}

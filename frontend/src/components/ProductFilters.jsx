import { productTypeLabel } from '../utils/format';

const TYPE_OPTIONS = [
  { value: 'all', label: 'Todos os tipos' },
  { value: 'tesouro_selic', label: 'Tesouro Selic' },
  { value: 'tesouro_prefixado', label: 'Tesouro Prefixado' },
  { value: 'tesouro_ipca', label: 'Tesouro IPCA+' },
  { value: 'cdb', label: 'CDB' },
  { value: 'lci', label: 'LCI' },
  { value: 'lca', label: 'LCA' },
];

export default function ProductFilters({ filters, setFilters, banks, layout = 'vertical' }) {
  const update = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));
  const horizontal = layout === 'horizontal';

  return (
    <aside className={`panel filters ${horizontal ? 'filters-horizontal' : ''}`}>
      <h2>Filtros</h2>
      <div className={horizontal ? 'filters-row' : ''}>
        <div className="field">
          <label>Tipo de produto</label>
          <select value={filters.type} onChange={(e) => update('type', e.target.value)}>
            {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="field">
          <label>Banco / Corretora</label>
          <select value={filters.bank} onChange={(e) => update('bank', e.target.value)}>
            {banks.map((b) => (
              <option key={b} value={b}>{b === 'all' ? 'Todos' : b}</option>
            ))}
          </select>
          {!horizontal && <div className="small muted" style={{ marginTop: 6 }}>Tesouro Direto aparece como "Todas as corretoras".</div>}
        </div>

        <div className="field">
          <label>Prazo até vencimento: <span className="range-value">{filters.maxMonths} meses</span></label>
          <input
            type="range"
            min="1"
            max="120"
            value={filters.maxMonths}
            onChange={(e) => update('maxMonths', Number(e.target.value))}
          />
        </div>

        <div className="field">
          <label>Ordenação</label>
          <select value={filters.sort} onChange={(e) => update('sort', e.target.value)}>
            <option value="yield_desc">Maior rendimento</option>
            <option value="yield_asc">Menor rendimento</option>
            <option value="risk_asc">Menor risco</option>
            <option value="risk_desc">Maior risco</option>
          </select>
        </div>
      </div>
    </aside>
  );
}

/* eslint-disable */

const CatalogView = ({ onOpenProduct }) => {
  const [query, setQuery] = React.useState('');
  const [section, setSection] = React.useState('Building');
  const [family, setFamily] = React.useState('Paving');
  const [activeChips, setActiveChips] = React.useState(['paving']);
  const [viewMode, setViewMode] = React.useState('grid');

  const filtered = PRODUCTS.filter(p => {
    if (query && !(`${p.id} ${p.name} ${p.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  });

  return (
    <>
      <div className="page-head">
        <div className="crumbs">
          <a href="#">Catálogo</a>
          <span className="sep">/</span>
          <a href="#">{section}</a>
          <span className="sep">/</span>
          <span className="now">{family}</span>
        </div>
        <div className="page-title-row">
          <h1>Paving</h1>
          <span className="id-tag">{filtered.length} productos</span>
          <div className="grow"></div>
          <button className="btn btn-secondary"><Icon.Print size={14}/> Exportar</button>
          <button className="btn btn-primary"><Icon.Plus size={14}/> Nuevo producto</button>
        </div>
      </div>

      <div className="filter-row">
        <div className="search">
          <Icon.Search size={18}/>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar por referencia o tag…"
          />
          {query && <Icon.X size={14} style={{ cursor:'pointer', color:'var(--dk-muted)' }} onClick={()=>setQuery('')}/>}
        </div>
        <div className="dd"><span><span className="lbl">SECCIÓN</span>{section}</span><Icon.ChevronD size={14}/></div>
        <div className="dd"><span><span className="lbl">FAMILIA</span>{family}</span><Icon.ChevronD size={14}/></div>
        <div className="dd"><span><span className="lbl">CABEZA</span>Todas</span><Icon.ChevronD size={14}/></div>
        <div className="view-toggle">
          <button className={viewMode==='grid'?'active':''} onClick={()=>setViewMode('grid')}><Icon.Grid size={14}/></button>
          <button className={viewMode==='list'?'active':''} onClick={()=>setViewMode('list')}><Icon.List size={14}/></button>
        </div>
      </div>

      <div className="chips-row">
        <span style={{ fontSize:12, color:'var(--dk-muted)', fontFamily:'var(--dk-font-mono)', marginRight:4, whiteSpace:'nowrap' }}>Tags</span>
        {['plots','paving','drenaje','cabeza-fija','accesorios','exterior'].map(t => {
          const on = activeChips.includes(t);
          return (
            <span key={t}
                  className={'chip' + (on ? ' chip-active' : '')}
                  onClick={() => setActiveChips(on ? activeChips.filter(x=>x!==t) : [...activeChips, t])}
                  style={{ cursor:'pointer' }}>
              [{t}]{on && <span className="x">×</span>}
            </span>
          );
        })}
        <span className="meta">{filtered.length} resultados · ordenado por «Actualizado»</span>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid-list">
          {filtered.map(p => (
            <div key={p.id} className="product" onClick={() => onOpenProduct(p.id)}>
              <div className="plinth">
                <span className={'badge' + (p.category === 'ACCESORIO' ? ' blue' : '')}>{p.category}</span>
                <ProductImage kind={p.image}/>
              </div>
              <div className="body">
                <div className="title">{p.name}{p.variant && <span style={{ fontWeight:400, color:'var(--dk-muted)' }}> — {p.variant}</span>}</div>
                <div className="ref">{p.id}</div>
              </div>
              <div className="ft">
                <Icon.Pdf size={14}/>{p.ft}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: '24px 32px' }}>
          <table className="dk-table">
            <thead><tr><th>Código</th><th>Producto</th><th>Categoría</th><th>Estado</th><th>U.M.</th></tr></thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id} onClick={() => onOpenProduct(p.id)} style={{ cursor:'pointer' }}>
                  <td>{p.id}</td>
                  <td style={{ color:'var(--dk-ink)' }}>{p.name}{p.variant && ` — ${p.variant}`}</td>
                  <td><span className="chip">{p.category}</span></td>
                  <td><span style={{
                    fontFamily:'var(--dk-font-mono)', fontSize:11,
                    color: p.status==='Publicado' ? '#1F8A4C' : '#B5651D'
                  }}>● {p.status}</span></td>
                  <td>und.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

window.CatalogView = CatalogView;

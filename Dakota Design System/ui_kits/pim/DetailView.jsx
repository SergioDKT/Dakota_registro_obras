/* eslint-disable */

const DetailView = ({ product, onBack, onOpenManual }) => {
  const [tab, setTab] = React.useState('specs');
  return (
    <>
      <div className="page-head">
        <div className="crumbs">
          <a href="#" onClick={(e)=>{e.preventDefault();onBack();}}>Catálogo</a>
          <span className="sep">/</span>
          <a href="#">Building</a>
          <span className="sep">/</span>
          <a href="#">Paving</a>
          <span className="sep">/</span>
          <span className="now">{product.name} {product.variant}</span>
        </div>
        <div className="page-title-row">
          <h1>{product.name} <span style={{ fontWeight: 400, color: 'var(--dk-muted)' }}>— {product.variant}</span></h1>
          <span className="id-tag">{product.ft} · Vers. {product.version}</span>
          <span style={{
            fontFamily:'var(--dk-font-mono)', fontSize:12,
            color: product.status==='Publicado' ? '#1F8A4C' : '#B5651D'
          }}>● {product.status}</span>
          <div className="grow"></div>
          <button className="btn btn-secondary"><Icon.Edit size={14}/> Editar</button>
          <button className="btn btn-secondary"><Icon.Copy size={14}/> Duplicar</button>
          <button className="btn btn-secondary"><Icon.ExtLink size={14}/> Ver en web</button>
        </div>
      </div>

      <div style={{ padding:'14px 32px 0', display:'flex', gap:0, borderBottom:'1px solid var(--dk-line)' }}>
        {[
          ['specs','Especificaciones',Object.keys(product.specs).length],
          ['acc','Accesorios',5],
          ['manual','Manual',8],
          ['versions','Versiones',3],
        ].map(([key,label,count]) => (
          <div key={key}
               onClick={() => key==='manual' ? onOpenManual() : setTab(key)}
               style={{
                 padding:'12px 18px', fontSize:13, fontWeight:500, cursor:'pointer',
                 color: tab===key ? 'var(--dk-blue)' : 'var(--dk-muted)',
                 borderBottom: tab===key ? '2px solid var(--dk-blue)' : '2px solid transparent',
                 marginBottom:-1
               }}>
            {label} <span style={{
              fontFamily:'var(--dk-font-mono)', fontSize:11, marginLeft:6,
              color: tab===key ? 'var(--dk-blue)' : 'var(--dk-muted)'
            }}>{count}</span>
          </div>
        ))}
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          <div className="hero-image">
            <ProductSide size={260}/>
          </div>

          <div className="spec-grid">
            {product.specs.altura && (
              <div className="spec">
                <Icon.Height size={28}/>
                <div className="meta"><div className="lbl">Altura</div><div className="val">{product.specs.altura}</div></div>
              </div>
            )}
            {product.specs.diametro && (
              <div className="spec">
                <Icon.Diameter size={28}/>
                <div className="meta"><div className="lbl">Diámetro</div><div className="val">{product.specs.diametro}</div></div>
              </div>
            )}
            {product.specs.carga && (
              <div className="spec">
                <Icon.Weight size={28}/>
                <div className="meta"><div className="lbl">Carga</div><div className="val">{product.specs.carga}</div></div>
              </div>
            )}
            {product.specs.separacion && (
              <div className="spec">
                <Icon.Ruler size={28}/>
                <div className="meta"><div className="lbl">Separación</div><div className="val">{product.specs.separacion}</div></div>
              </div>
            )}
            {product.specs.temp && (
              <div className="spec">
                <Icon.Temp size={28}/>
                <div className="meta"><div className="lbl">Temp.</div><div className="val">{product.specs.temp}</div></div>
              </div>
            )}
            {product.specs.peso && (
              <div className="spec">
                <Icon.Package size={28}/>
                <div className="meta"><div className="lbl">Peso unidad</div><div className="val">{product.specs.peso}</div></div>
              </div>
            )}
          </div>

          <div className="section-h">Descripción <span className="right">ES · Castellano</span></div>
          <p style={{ fontSize:14, lineHeight:1.6, color:'var(--dk-text)', maxWidth:680 }}>
            {product.summary}
          </p>

          <div className="section-h">Accesorios compatibles <span className="right">5 referencias</span></div>
          <table className="dk-table">
            <thead><tr><th>Código</th><th>Descripción</th><th>U.M.</th></tr></thead>
            <tbody>
              <tr><td>TER09-1145/P9</td><td>Prolongador h.9 mm</td><td>und.</td></tr>
              <tr><td>TER09-1142TB2</td><td>Cabeza autonivelante 2 mm</td><td>und.</td></tr>
              <tr><td>TER09-1142TB4</td><td>Cabeza autonivelante 4 mm</td><td>und.</td></tr>
              <tr><td>TER09-1143/G</td><td>Junta anti-ruido</td><td>und.</td></tr>
            </tbody>
          </table>

          <div className="section-h">Material <span className="right">Polipropileno reciclado</span></div>
          <p style={{ fontSize:14, lineHeight:1.6, color:'var(--dk-text)', maxWidth:680 }}>
            Polipropileno reciclado de alta calidad, resistente a los agentes atmosféricos y químicos.
            Funcionamiento estable entre −40°C y +80°C.
          </p>
        </div>

        <aside className="detail-aside">
          <h3>Identificación</h3>
          <div>
            <div className="aside-row"><span className="k">Referencia</span><span className="v">{product.id}</span></div>
            <div className="aside-row"><span className="k">Ficha</span><span className="v">{product.ft}</span></div>
            <div className="aside-row"><span className="k">Versión</span><span className="v">{product.version}</span></div>
            <div className="aside-row"><span className="k">Actualizado</span><span className="v">{product.updated}</span></div>
          </div>

          <h3>Cantidades</h3>
          <div>
            <div className="aside-row"><span className="k">Caja</span><span className="v">{product.specs.caja || '—'}</span></div>
            <div className="aside-row"><span className="k">Palet</span><span className="v">{product.specs.palet || '—'}</span></div>
          </div>

          <h3>Distribución</h3>
          <button className="btn btn-primary btn-lg" style={{ justifyContent:'center' }}>
            <Icon.Download size={16}/>
            Descargar Ficha Técnica PDF
          </button>
          <button className="btn btn-secondary" style={{ justifyContent:'center' }}>
            <Icon.Pdf size={14}/>
            Manual de instalación
          </button>
        </aside>
      </div>
    </>
  );
};

window.DetailView = DetailView;

/* eslint-disable */

const ManualView = ({ onBack }) => {
  const steps = [
    { n: 1, title: 'Preparación del soporte',
      text: 'Verificar que la superficie está limpia, nivelada y compacta. Las membranas impermeabilizadas y los paneles aislantes rígidos son superficies de instalación válidas.' },
    { n: 2, title: 'Colocación del plot',
      text: 'Disponer los soportes Arkimede® 18 en retícula, ajustando la altura mediante la rosca telescópica entre 18 y 36 mm.' },
    { n: 3, title: 'Asentado de la baldosa',
      text: 'Colocar la baldosa sobre las pestañas distanciadoras. Comprobar la junta de 2 o 4 mm entre piezas adyacentes.' },
    { n: 4, title: 'Plots de perímetro',
      text: 'Será necesario retirar las pestañas de separación de baldosa en las cabezas de los plots situados en el borde del perímetro.' },
    { n: 5, title: 'Compensación de pendiente',
      text: 'Para pendientes hasta 5%, acoplar la cabeza autonivelante (TER09-1142TB2 o TB4) sobre el soporte.' },
    { n: 6, title: 'Junta acústica (opcional)',
      text: 'En aplicaciones con requisitos de confort acústico, intercalar la junta TER09-1143/G entre la cabeza y la baldosa.' },
  ];

  return (
    <>
      <div className="page-head">
        <div className="crumbs">
          <a href="#" onClick={(e)=>{e.preventDefault();onBack();}}>Catálogo</a>
          <span className="sep">/</span>
          <a href="#" onClick={(e)=>{e.preventDefault();onBack();}}>Arkimede® 18</a>
          <span className="sep">/</span>
          <span className="now">Manual de instalación</span>
        </div>
        <div className="page-title-row">
          <h1>Manual de instalación</h1>
          <span className="id-tag">FT10002 · 6 pasos</span>
          <div className="grow"></div>
          <button className="btn btn-secondary"><Icon.Print size={14}/> Imprimir</button>
          <button className="btn btn-primary"><Icon.Download size={14}/> Descargar PDF</button>
        </div>
      </div>

      <div className="manual">
        {steps.map(s => (
          <div key={s.n} className="step">
            <div className="num">PASO · {String(s.n).padStart(2,'0')}</div>
            <div className="diagram">
              <InstallStep n={s.n <= 3 ? s.n : ((s.n - 1) % 3) + 1}/>
            </div>
            <div style={{ fontSize:14, fontWeight:600, color:'var(--dk-ink)' }}>{s.title}</div>
            <p>{s.text}</p>
          </div>
        ))}
      </div>
    </>
  );
};

window.ManualView = ManualView;

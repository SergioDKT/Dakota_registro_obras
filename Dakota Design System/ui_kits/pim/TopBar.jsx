/* eslint-disable */

const TopBar = ({ onNav }) => (
  <div className="topbar">
    <div className="brand" onClick={() => onNav({ view: 'catalog' })} style={{ cursor: 'pointer' }}>
      <div className="mark"></div>
      DAKOTA
      <span className="pim-tag">PIM · v2026.03</span>
    </div>
    <div className="grow"></div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--dk-muted)', fontFamily: 'var(--dk-font-mono)', fontSize: 12 }}>
      <Icon.Globe size={14} />ES · es-ES
    </div>
    <button className="icon-btn" title="Notificaciones"><Icon.Bell size={16}/></button>
    <button className="icon-btn" title="Ajustes"><Icon.Settings size={16}/></button>
    <div className="user">
      <span>Marta Aguirre</span>
      <span className="avatar">MA</span>
    </div>
  </div>
);

window.TopBar = TopBar;

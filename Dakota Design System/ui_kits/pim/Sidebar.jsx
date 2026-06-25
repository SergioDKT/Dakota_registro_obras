/* eslint-disable */

const SIDEBAR_NAV = [
  { group: 'Trabajo', items: [
    { icon: 'Grid',     label: 'Catálogo',    key: 'catalog',  count: 6 },
    { icon: 'File',     label: 'Fichas técnicas', key: 'sheets', count: 14 },
    { icon: 'Tag',      label: 'Tags',          key: 'tags' },
    { icon: 'Image',    label: 'Imágenes',      key: 'media',   count: 124 },
  ]},
  { group: 'Taxonomía', items: [
    { icon: 'Building', label: 'Building',     key: 'building', expanded: true, children: [
      { label: 'Paving',     key: 'paving', active: true },
      { label: 'Drainage',   key: 'drainage' },
      { label: 'Façade',     key: 'facade' },
    ]},
    { icon: 'Folder',  label: 'Outdoor',       key: 'outdoor' },
    { icon: 'Folder',  label: 'Hardware',      key: 'hardware' },
  ]},
];

const Sidebar = ({ activeKey, onNav }) => (
  <aside className="sidebar">
    {SIDEBAR_NAV.map((g, gi) => (
      <div key={gi}>
        <div className="group-title">{g.group}</div>
        {g.items.map((it) => {
          const IconCmp = Icon[it.icon] || Icon.Folder;
          const isActive = it.key === activeKey;
          return (
            <React.Fragment key={it.key}>
              <div className={'nav-item' + (isActive ? ' active' : '')}
                   onClick={() => it.key === 'catalog' ? onNav({ view: 'catalog' }) : null}>
                <IconCmp size={16}/>
                <span>{it.label}</span>
                {typeof it.count === 'number' && <span className="count">{it.count}</span>}
                {it.children && <Icon.ChevronD size={14}/>}
              </div>
              {it.children && it.expanded && (
                <div className="nav-tree">
                  {it.children.map(ch => (
                    <div key={ch.key} className={'nav-item' + (ch.active ? ' active' : '')}
                         onClick={() => onNav({ view: 'catalog', family: ch.label })}>
                      <span>{ch.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    ))}
  </aside>
);

window.Sidebar = Sidebar;

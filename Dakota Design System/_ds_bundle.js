/* @ds-bundle: {"format":3,"namespace":"DakotaDesignSystem_019e30","components":[{"name":"Badge","sourcePath":"components/Badge.jsx"},{"name":"Button","sourcePath":"components/Button.jsx"},{"name":"ProductCard","sourcePath":"components/ProductCard.jsx"},{"name":"SpecBlock","sourcePath":"components/SpecBlock.jsx"}],"sourceHashes":{"components/Badge.jsx":"50d73f3a05c0","components/Button.jsx":"86218d2d1310","components/ProductCard.jsx":"4c635d958af5","components/SpecBlock.jsx":"77c07bfd6b5e","ui_kits/pim/App.jsx":"dd03bd460211","ui_kits/pim/CatalogView.jsx":"60a7400ff34e","ui_kits/pim/DetailView.jsx":"3d3928d7980d","ui_kits/pim/ManualView.jsx":"3920469bd21a","ui_kits/pim/ProductArt.jsx":"fe45fc361122","ui_kits/pim/Sidebar.jsx":"5dc8eeb9a254","ui_kits/pim/TopBar.jsx":"083042f63e6b","ui_kits/pim/data.js":"a8e56422e2a8","ui_kits/pim/icons.jsx":"c030da9ce39c"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.DakotaDesignSystem_019e30 = window.DakotaDesignSystem_019e30 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/Badge.jsx
try { (() => {
/**
 * Category badge / tag chip used across the PIM catalog.
 * `badge` = solid category label (ALL CAPS). `chip` = bordered tag pill.
 */
function Badge({
  kind = 'badge',
  tone = 'ink',
  children
}) {
  if (kind === 'chip') {
    const on = tone === 'active';
    return /*#__PURE__*/React.createElement("span", {
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 12,
        fontFamily: "var(--dk-font-mono)",
        color: on ? "var(--dk-blue, #005496)" : "var(--dk-ink, #111)",
        background: on ? "var(--dk-blue-soft, #E6EEF5)" : "#fff",
        border: `1px solid ${on ? "var(--dk-blue, #005496)" : "var(--dk-line, #E5E5E5)"}`,
        padding: "5px 10px",
        borderRadius: "var(--dk-radius, 4px)"
      }
    }, children);
  }
  const tones = {
    ink: {
      background: "var(--dk-ink, #111)",
      color: "#fff"
    },
    blue: {
      background: "var(--dk-blue, #005496)",
      color: "#fff"
    },
    soft: {
      background: "var(--dk-bg, #F9F9F9)",
      color: "var(--dk-ink, #111)",
      border: "1px solid var(--dk-line, #E5E5E5)"
    }
  };
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      padding: "4px 8px",
      borderRadius: "var(--dk-radius, 4px)",
      ...(tones[tone === 'active' ? 'ink' : tone] || tones.ink)
    }
  }, children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/Badge.jsx", error: String((e && e.message) || e) }); }

// components/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * Dakota primary action button.
 * Variants: primary (Dakota Blue), secondary (outline), ghost (link-like).
 */
function Button({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  disabled,
  ...rest
}) {
  const base = {
    fontFamily: "var(--dk-font-sans)",
    fontWeight: 500,
    borderRadius: "var(--dk-radius, 4px)",
    border: "1px solid transparent",
    cursor: disabled ? "not-allowed" : "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    transition: "background 150ms cubic-bezier(0.2,0,0.2,1), color 150ms cubic-bezier(0.2,0,0.2,1)",
    fontSize: size === "lg" ? 14 : 13,
    padding: size === "lg" ? "11px 20px" : "9px 16px"
  };
  const variants = {
    primary: {
      background: "var(--dk-blue, #005496)",
      color: "#fff",
      borderColor: "var(--dk-blue, #005496)"
    },
    secondary: {
      background: "#fff",
      color: "var(--dk-ink, #111)",
      borderColor: "var(--dk-line, #E5E5E5)"
    },
    ghost: {
      background: "transparent",
      color: "var(--dk-blue, #005496)",
      padding: size === "lg" ? "11px 10px" : "9px 8px"
    }
  };
  const disabledStyle = disabled ? {
    background: "#fff",
    color: "var(--dk-disabled, #B7C0C7)",
    borderColor: "var(--dk-line, #E5E5E5)"
  } : {};
  return /*#__PURE__*/React.createElement("button", _extends({
    style: {
      ...base,
      ...variants[variant],
      ...disabledStyle
    },
    disabled: disabled
  }, rest), icon, children);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/Button.jsx", error: String((e && e.message) || e) }); }

// components/ProductCard.jsx
try { (() => {
/**
 * Product catalog card: plinth image, category badge, title, mono reference, FT footer.
 */
function ProductCard({
  category = 'PAVING',
  categoryTone = 'ink',
  title,
  variant,
  reference,
  ft = 'FT10002',
  image,
  onClick
}) {
  return /*#__PURE__*/React.createElement("div", {
    onClick: onClick,
    style: {
      width: 220,
      background: "#fff",
      border: "1px solid var(--dk-line, #E5E5E5)",
      borderRadius: "var(--dk-radius, 4px)",
      boxShadow: "0 1px 2px rgba(17,17,17,0.04), 0 2px 8px rgba(17,17,17,0.04)",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      cursor: onClick ? "pointer" : "default",
      fontFamily: "var(--dk-font-sans)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: "var(--dk-bg, #F9F9F9)",
      height: 160,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "absolute",
      top: 12,
      left: 12,
      fontSize: 10,
      fontWeight: 600,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      padding: "4px 8px",
      borderRadius: 3,
      background: categoryTone === 'blue' ? "var(--dk-blue, #005496)" : "var(--dk-ink, #111)",
      color: "#fff"
    }
  }, category), image), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "14px 14px 4px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: "var(--dk-ink, #111)",
      letterSpacing: "-0.01em"
    }
  }, title, variant && /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 400,
      color: "var(--dk-muted, #8899A6)"
    }
  }, " \u2014 ", variant)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "var(--dk-font-mono)",
      fontSize: 11,
      color: "var(--dk-muted, #8899A6)",
      marginTop: 4
    }
  }, reference)), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "8px 14px 14px",
      display: "flex",
      alignItems: "center",
      gap: 6,
      color: "var(--dk-blue, #005496)",
      fontSize: 12,
      fontFamily: "var(--dk-font-mono)"
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 3v4h4"
  })), ft));
}
Object.assign(__ds_scope, { ProductCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/ProductCard.jsx", error: String((e && e.message) || e) }); }

// components/SpecBlock.jsx
try { (() => {
/**
 * Technical spec block — [icon] · [label] · [mono value].
 * Used in product detail to show measures and characteristics.
 */
function SpecBlock({
  icon,
  label,
  value
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      alignItems: "center",
      padding: 14,
      background: "var(--dk-bg, #F9F9F9)",
      borderRadius: "var(--dk-radius, 4px)"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      flex: "none",
      color: "var(--dk-blue, #005496)",
      display: "inline-flex"
    }
  }, icon), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 2
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      color: "var(--dk-muted, #8899A6)",
      textTransform: "uppercase",
      letterSpacing: "0.05em",
      fontFamily: "var(--dk-font-sans)"
    }
  }, label), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: "var(--dk-font-mono)",
      fontSize: 18,
      color: "var(--dk-ink, #111)",
      fontWeight: 500
    }
  }, value)));
}
Object.assign(__ds_scope, { SpecBlock });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/SpecBlock.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/App.jsx
try { (() => {
/* eslint-disable */

function App() {
  const [route, setRoute] = React.useState({
    view: 'catalog'
  });
  const product = route.productId ? PRODUCTS.find(p => p.id === route.productId) : null;
  return /*#__PURE__*/React.createElement("div", {
    className: "pim"
  }, /*#__PURE__*/React.createElement(TopBar, {
    onNav: setRoute
  }), /*#__PURE__*/React.createElement(Sidebar, {
    activeKey: route.view === 'catalog' ? 'catalog' : 'catalog',
    onNav: setRoute
  }), /*#__PURE__*/React.createElement("main", {
    className: "main"
  }, route.view === 'catalog' && /*#__PURE__*/React.createElement(CatalogView, {
    onOpenProduct: id => setRoute({
      view: 'detail',
      productId: id
    })
  }), route.view === 'detail' && product && /*#__PURE__*/React.createElement(DetailView, {
    product: product,
    onBack: () => setRoute({
      view: 'catalog'
    }),
    onOpenManual: () => setRoute({
      view: 'manual',
      productId: route.productId
    })
  }), route.view === 'manual' && /*#__PURE__*/React.createElement(ManualView, {
    onBack: () => setRoute({
      view: 'detail',
      productId: route.productId
    })
  })));
}
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(App, null));
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/App.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/CatalogView.jsx
try { (() => {
/* eslint-disable */

const CatalogView = ({
  onOpenProduct
}) => {
  const [query, setQuery] = React.useState('');
  const [section, setSection] = React.useState('Building');
  const [family, setFamily] = React.useState('Paving');
  const [activeChips, setActiveChips] = React.useState(['paving']);
  const [viewMode, setViewMode] = React.useState('grid');
  const filtered = PRODUCTS.filter(p => {
    if (query && !`${p.id} ${p.name} ${p.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "page-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "crumbs"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#"
  }, "Cat\xE1logo"), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("a", {
    href: "#"
  }, section), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("span", {
    className: "now"
  }, family)), /*#__PURE__*/React.createElement("div", {
    className: "page-title-row"
  }, /*#__PURE__*/React.createElement("h1", null, "Paving"), /*#__PURE__*/React.createElement("span", {
    className: "id-tag"
  }, filtered.length, " productos"), /*#__PURE__*/React.createElement("div", {
    className: "grow"
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-secondary"
  }, /*#__PURE__*/React.createElement(Icon.Print, {
    size: 14
  }), " Exportar"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-primary"
  }, /*#__PURE__*/React.createElement(Icon.Plus, {
    size: 14
  }), " Nuevo producto"))), /*#__PURE__*/React.createElement("div", {
    className: "filter-row"
  }, /*#__PURE__*/React.createElement("div", {
    className: "search"
  }, /*#__PURE__*/React.createElement(Icon.Search, {
    size: 18
  }), /*#__PURE__*/React.createElement("input", {
    value: query,
    onChange: e => setQuery(e.target.value),
    placeholder: "Buscar por referencia o tag\u2026"
  }), query && /*#__PURE__*/React.createElement(Icon.X, {
    size: 14,
    style: {
      cursor: 'pointer',
      color: 'var(--dk-muted)'
    },
    onClick: () => setQuery('')
  })), /*#__PURE__*/React.createElement("div", {
    className: "dd"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    className: "lbl"
  }, "SECCI\xD3N"), section), /*#__PURE__*/React.createElement(Icon.ChevronD, {
    size: 14
  })), /*#__PURE__*/React.createElement("div", {
    className: "dd"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    className: "lbl"
  }, "FAMILIA"), family), /*#__PURE__*/React.createElement(Icon.ChevronD, {
    size: 14
  })), /*#__PURE__*/React.createElement("div", {
    className: "dd"
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    className: "lbl"
  }, "CABEZA"), "Todas"), /*#__PURE__*/React.createElement(Icon.ChevronD, {
    size: 14
  })), /*#__PURE__*/React.createElement("div", {
    className: "view-toggle"
  }, /*#__PURE__*/React.createElement("button", {
    className: viewMode === 'grid' ? 'active' : '',
    onClick: () => setViewMode('grid')
  }, /*#__PURE__*/React.createElement(Icon.Grid, {
    size: 14
  })), /*#__PURE__*/React.createElement("button", {
    className: viewMode === 'list' ? 'active' : '',
    onClick: () => setViewMode('list')
  }, /*#__PURE__*/React.createElement(Icon.List, {
    size: 14
  })))), /*#__PURE__*/React.createElement("div", {
    className: "chips-row"
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: 'var(--dk-muted)',
      fontFamily: 'var(--dk-font-mono)',
      marginRight: 4,
      whiteSpace: 'nowrap'
    }
  }, "Tags"), ['plots', 'paving', 'drenaje', 'cabeza-fija', 'accesorios', 'exterior'].map(t => {
    const on = activeChips.includes(t);
    return /*#__PURE__*/React.createElement("span", {
      key: t,
      className: 'chip' + (on ? ' chip-active' : ''),
      onClick: () => setActiveChips(on ? activeChips.filter(x => x !== t) : [...activeChips, t]),
      style: {
        cursor: 'pointer'
      }
    }, "[", t, "]", on && /*#__PURE__*/React.createElement("span", {
      className: "x"
    }, "\xD7"));
  }), /*#__PURE__*/React.createElement("span", {
    className: "meta"
  }, filtered.length, " resultados \xB7 ordenado por \xABActualizado\xBB")), viewMode === 'grid' ? /*#__PURE__*/React.createElement("div", {
    className: "grid-list"
  }, filtered.map(p => /*#__PURE__*/React.createElement("div", {
    key: p.id,
    className: "product",
    onClick: () => onOpenProduct(p.id)
  }, /*#__PURE__*/React.createElement("div", {
    className: "plinth"
  }, /*#__PURE__*/React.createElement("span", {
    className: 'badge' + (p.category === 'ACCESORIO' ? ' blue' : '')
  }, p.category), /*#__PURE__*/React.createElement(ProductImage, {
    kind: p.image
  })), /*#__PURE__*/React.createElement("div", {
    className: "body"
  }, /*#__PURE__*/React.createElement("div", {
    className: "title"
  }, p.name, p.variant && /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 400,
      color: 'var(--dk-muted)'
    }
  }, " \u2014 ", p.variant)), /*#__PURE__*/React.createElement("div", {
    className: "ref"
  }, p.id)), /*#__PURE__*/React.createElement("div", {
    className: "ft"
  }, /*#__PURE__*/React.createElement(Icon.Pdf, {
    size: 14
  }), p.ft)))) : /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '24px 32px'
    }
  }, /*#__PURE__*/React.createElement("table", {
    className: "dk-table"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "C\xF3digo"), /*#__PURE__*/React.createElement("th", null, "Producto"), /*#__PURE__*/React.createElement("th", null, "Categor\xEDa"), /*#__PURE__*/React.createElement("th", null, "Estado"), /*#__PURE__*/React.createElement("th", null, "U.M."))), /*#__PURE__*/React.createElement("tbody", null, filtered.map(p => /*#__PURE__*/React.createElement("tr", {
    key: p.id,
    onClick: () => onOpenProduct(p.id),
    style: {
      cursor: 'pointer'
    }
  }, /*#__PURE__*/React.createElement("td", null, p.id), /*#__PURE__*/React.createElement("td", {
    style: {
      color: 'var(--dk-ink)'
    }
  }, p.name, p.variant && ` — ${p.variant}`), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
    className: "chip"
  }, p.category)), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: 'var(--dk-font-mono)',
      fontSize: 11,
      color: p.status === 'Publicado' ? '#1F8A4C' : '#B5651D'
    }
  }, "\u25CF ", p.status)), /*#__PURE__*/React.createElement("td", null, "und.")))))));
};
window.CatalogView = CatalogView;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/CatalogView.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/DetailView.jsx
try { (() => {
/* eslint-disable */

const DetailView = ({
  product,
  onBack,
  onOpenManual
}) => {
  const [tab, setTab] = React.useState('specs');
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "page-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "crumbs"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: e => {
      e.preventDefault();
      onBack();
    }
  }, "Cat\xE1logo"), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("a", {
    href: "#"
  }, "Building"), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("a", {
    href: "#"
  }, "Paving"), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("span", {
    className: "now"
  }, product.name, " ", product.variant)), /*#__PURE__*/React.createElement("div", {
    className: "page-title-row"
  }, /*#__PURE__*/React.createElement("h1", null, product.name, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 400,
      color: 'var(--dk-muted)'
    }
  }, "\u2014 ", product.variant)), /*#__PURE__*/React.createElement("span", {
    className: "id-tag"
  }, product.ft, " \xB7 Vers. ", product.version), /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: 'var(--dk-font-mono)',
      fontSize: 12,
      color: product.status === 'Publicado' ? '#1F8A4C' : '#B5651D'
    }
  }, "\u25CF ", product.status), /*#__PURE__*/React.createElement("div", {
    className: "grow"
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-secondary"
  }, /*#__PURE__*/React.createElement(Icon.Edit, {
    size: 14
  }), " Editar"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-secondary"
  }, /*#__PURE__*/React.createElement(Icon.Copy, {
    size: 14
  }), " Duplicar"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-secondary"
  }, /*#__PURE__*/React.createElement(Icon.ExtLink, {
    size: 14
  }), " Ver en web"))), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '14px 32px 0',
      display: 'flex',
      gap: 0,
      borderBottom: '1px solid var(--dk-line)'
    }
  }, [['specs', 'Especificaciones', Object.keys(product.specs).length], ['acc', 'Accesorios', 5], ['manual', 'Manual', 8], ['versions', 'Versiones', 3]].map(([key, label, count]) => /*#__PURE__*/React.createElement("div", {
    key: key,
    onClick: () => key === 'manual' ? onOpenManual() : setTab(key),
    style: {
      padding: '12px 18px',
      fontSize: 13,
      fontWeight: 500,
      cursor: 'pointer',
      color: tab === key ? 'var(--dk-blue)' : 'var(--dk-muted)',
      borderBottom: tab === key ? '2px solid var(--dk-blue)' : '2px solid transparent',
      marginBottom: -1
    }
  }, label, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: 'var(--dk-font-mono)',
      fontSize: 11,
      marginLeft: 6,
      color: tab === key ? 'var(--dk-blue)' : 'var(--dk-muted)'
    }
  }, count)))), /*#__PURE__*/React.createElement("div", {
    className: "detail-layout"
  }, /*#__PURE__*/React.createElement("div", {
    className: "detail-main"
  }, /*#__PURE__*/React.createElement("div", {
    className: "hero-image"
  }, /*#__PURE__*/React.createElement(ProductSide, {
    size: 260
  })), /*#__PURE__*/React.createElement("div", {
    className: "spec-grid"
  }, product.specs.altura && /*#__PURE__*/React.createElement("div", {
    className: "spec"
  }, /*#__PURE__*/React.createElement(Icon.Height, {
    size: 28
  }), /*#__PURE__*/React.createElement("div", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lbl"
  }, "Altura"), /*#__PURE__*/React.createElement("div", {
    className: "val"
  }, product.specs.altura))), product.specs.diametro && /*#__PURE__*/React.createElement("div", {
    className: "spec"
  }, /*#__PURE__*/React.createElement(Icon.Diameter, {
    size: 28
  }), /*#__PURE__*/React.createElement("div", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lbl"
  }, "Di\xE1metro"), /*#__PURE__*/React.createElement("div", {
    className: "val"
  }, product.specs.diametro))), product.specs.carga && /*#__PURE__*/React.createElement("div", {
    className: "spec"
  }, /*#__PURE__*/React.createElement(Icon.Weight, {
    size: 28
  }), /*#__PURE__*/React.createElement("div", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lbl"
  }, "Carga"), /*#__PURE__*/React.createElement("div", {
    className: "val"
  }, product.specs.carga))), product.specs.separacion && /*#__PURE__*/React.createElement("div", {
    className: "spec"
  }, /*#__PURE__*/React.createElement(Icon.Ruler, {
    size: 28
  }), /*#__PURE__*/React.createElement("div", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lbl"
  }, "Separaci\xF3n"), /*#__PURE__*/React.createElement("div", {
    className: "val"
  }, product.specs.separacion))), product.specs.temp && /*#__PURE__*/React.createElement("div", {
    className: "spec"
  }, /*#__PURE__*/React.createElement(Icon.Temp, {
    size: 28
  }), /*#__PURE__*/React.createElement("div", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lbl"
  }, "Temp."), /*#__PURE__*/React.createElement("div", {
    className: "val"
  }, product.specs.temp))), product.specs.peso && /*#__PURE__*/React.createElement("div", {
    className: "spec"
  }, /*#__PURE__*/React.createElement(Icon.Package, {
    size: 28
  }), /*#__PURE__*/React.createElement("div", {
    className: "meta"
  }, /*#__PURE__*/React.createElement("div", {
    className: "lbl"
  }, "Peso unidad"), /*#__PURE__*/React.createElement("div", {
    className: "val"
  }, product.specs.peso)))), /*#__PURE__*/React.createElement("div", {
    className: "section-h"
  }, "Descripci\xF3n ", /*#__PURE__*/React.createElement("span", {
    className: "right"
  }, "ES \xB7 Castellano")), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.6,
      color: 'var(--dk-text)',
      maxWidth: 680
    }
  }, product.summary), /*#__PURE__*/React.createElement("div", {
    className: "section-h"
  }, "Accesorios compatibles ", /*#__PURE__*/React.createElement("span", {
    className: "right"
  }, "5 referencias")), /*#__PURE__*/React.createElement("table", {
    className: "dk-table"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", null, "C\xF3digo"), /*#__PURE__*/React.createElement("th", null, "Descripci\xF3n"), /*#__PURE__*/React.createElement("th", null, "U.M."))), /*#__PURE__*/React.createElement("tbody", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", null, "TER09-1145/P9"), /*#__PURE__*/React.createElement("td", null, "Prolongador h.9 mm"), /*#__PURE__*/React.createElement("td", null, "und.")), /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", null, "TER09-1142TB2"), /*#__PURE__*/React.createElement("td", null, "Cabeza autonivelante 2 mm"), /*#__PURE__*/React.createElement("td", null, "und.")), /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", null, "TER09-1142TB4"), /*#__PURE__*/React.createElement("td", null, "Cabeza autonivelante 4 mm"), /*#__PURE__*/React.createElement("td", null, "und.")), /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", null, "TER09-1143/G"), /*#__PURE__*/React.createElement("td", null, "Junta anti-ruido"), /*#__PURE__*/React.createElement("td", null, "und.")))), /*#__PURE__*/React.createElement("div", {
    className: "section-h"
  }, "Material ", /*#__PURE__*/React.createElement("span", {
    className: "right"
  }, "Polipropileno reciclado")), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 14,
      lineHeight: 1.6,
      color: 'var(--dk-text)',
      maxWidth: 680
    }
  }, "Polipropileno reciclado de alta calidad, resistente a los agentes atmosf\xE9ricos y qu\xEDmicos. Funcionamiento estable entre \u221240\xB0C y +80\xB0C.")), /*#__PURE__*/React.createElement("aside", {
    className: "detail-aside"
  }, /*#__PURE__*/React.createElement("h3", null, "Identificaci\xF3n"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "aside-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "k"
  }, "Referencia"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, product.id)), /*#__PURE__*/React.createElement("div", {
    className: "aside-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "k"
  }, "Ficha"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, product.ft)), /*#__PURE__*/React.createElement("div", {
    className: "aside-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "k"
  }, "Versi\xF3n"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, product.version)), /*#__PURE__*/React.createElement("div", {
    className: "aside-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "k"
  }, "Actualizado"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, product.updated))), /*#__PURE__*/React.createElement("h3", null, "Cantidades"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "aside-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "k"
  }, "Caja"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, product.specs.caja || '—')), /*#__PURE__*/React.createElement("div", {
    className: "aside-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "k"
  }, "Palet"), /*#__PURE__*/React.createElement("span", {
    className: "v"
  }, product.specs.palet || '—'))), /*#__PURE__*/React.createElement("h3", null, "Distribuci\xF3n"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-primary btn-lg",
    style: {
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon.Download, {
    size: 16
  }), "Descargar Ficha T\xE9cnica PDF"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-secondary",
    style: {
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement(Icon.Pdf, {
    size: 14
  }), "Manual de instalaci\xF3n"))));
};
window.DetailView = DetailView;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/DetailView.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/ManualView.jsx
try { (() => {
/* eslint-disable */

const ManualView = ({
  onBack
}) => {
  const steps = [{
    n: 1,
    title: 'Preparación del soporte',
    text: 'Verificar que la superficie está limpia, nivelada y compacta. Las membranas impermeabilizadas y los paneles aislantes rígidos son superficies de instalación válidas.'
  }, {
    n: 2,
    title: 'Colocación del plot',
    text: 'Disponer los soportes Arkimede® 18 en retícula, ajustando la altura mediante la rosca telescópica entre 18 y 36 mm.'
  }, {
    n: 3,
    title: 'Asentado de la baldosa',
    text: 'Colocar la baldosa sobre las pestañas distanciadoras. Comprobar la junta de 2 o 4 mm entre piezas adyacentes.'
  }, {
    n: 4,
    title: 'Plots de perímetro',
    text: 'Será necesario retirar las pestañas de separación de baldosa en las cabezas de los plots situados en el borde del perímetro.'
  }, {
    n: 5,
    title: 'Compensación de pendiente',
    text: 'Para pendientes hasta 5%, acoplar la cabeza autonivelante (TER09-1142TB2 o TB4) sobre el soporte.'
  }, {
    n: 6,
    title: 'Junta acústica (opcional)',
    text: 'En aplicaciones con requisitos de confort acústico, intercalar la junta TER09-1143/G entre la cabeza y la baldosa.'
  }];
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    className: "page-head"
  }, /*#__PURE__*/React.createElement("div", {
    className: "crumbs"
  }, /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: e => {
      e.preventDefault();
      onBack();
    }
  }, "Cat\xE1logo"), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("a", {
    href: "#",
    onClick: e => {
      e.preventDefault();
      onBack();
    }
  }, "Arkimede\xAE 18"), /*#__PURE__*/React.createElement("span", {
    className: "sep"
  }, "/"), /*#__PURE__*/React.createElement("span", {
    className: "now"
  }, "Manual de instalaci\xF3n")), /*#__PURE__*/React.createElement("div", {
    className: "page-title-row"
  }, /*#__PURE__*/React.createElement("h1", null, "Manual de instalaci\xF3n"), /*#__PURE__*/React.createElement("span", {
    className: "id-tag"
  }, "FT10002 \xB7 6 pasos"), /*#__PURE__*/React.createElement("div", {
    className: "grow"
  }), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-secondary"
  }, /*#__PURE__*/React.createElement(Icon.Print, {
    size: 14
  }), " Imprimir"), /*#__PURE__*/React.createElement("button", {
    className: "btn btn-primary"
  }, /*#__PURE__*/React.createElement(Icon.Download, {
    size: 14
  }), " Descargar PDF"))), /*#__PURE__*/React.createElement("div", {
    className: "manual"
  }, steps.map(s => /*#__PURE__*/React.createElement("div", {
    key: s.n,
    className: "step"
  }, /*#__PURE__*/React.createElement("div", {
    className: "num"
  }, "PASO \xB7 ", String(s.n).padStart(2, '0')), /*#__PURE__*/React.createElement("div", {
    className: "diagram"
  }, /*#__PURE__*/React.createElement(InstallStep, {
    n: s.n <= 3 ? s.n : (s.n - 1) % 3 + 1
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 600,
      color: 'var(--dk-ink)'
    }
  }, s.title), /*#__PURE__*/React.createElement("p", null, s.text)))));
};
window.ManualView = ManualView;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/ManualView.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/ProductArt.jsx
try { (() => {
/* eslint-disable */
// Reusable product art — minimal technical SVG renderings.

const ProductImage = ({
  kind,
  size = 110
}) => {
  if (kind === 'plot-2mm' || kind === 'plot-4mm') {
    const tabW = kind === 'plot-2mm' ? 3.5 : 7;
    const tabOff = (200 - tabW) / 2;
    return /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 200 200",
      fill: "none",
      width: size,
      height: size
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "80",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "60",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "6",
      fill: "#111"
    }), /*#__PURE__*/React.createElement("rect", {
      x: tabOff,
      y: "14",
      width: tabW,
      height: "14",
      fill: "#111"
    }), /*#__PURE__*/React.createElement("rect", {
      x: tabOff,
      y: "172",
      width: tabW,
      height: "14",
      fill: "#111"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "14",
      y: tabOff,
      width: "14",
      height: tabW,
      fill: "#111"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "172",
      y: tabOff,
      width: "14",
      height: tabW,
      fill: "#111"
    }));
  }
  if (kind === 'ext') {
    return /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 200 200",
      fill: "none",
      width: size,
      height: size
    }, /*#__PURE__*/React.createElement("rect", {
      x: "55",
      y: "80",
      width: "90",
      height: "40",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "55",
      y1: "90",
      x2: "145",
      y2: "90",
      stroke: "#111",
      strokeWidth: "0.8"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "55",
      y1: "100",
      x2: "145",
      y2: "100",
      stroke: "#111",
      strokeWidth: "0.8"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "55",
      y1: "110",
      x2: "145",
      y2: "110",
      stroke: "#111",
      strokeWidth: "0.8"
    }));
  }
  if (kind === 'self') {
    return /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 200 200",
      fill: "none",
      width: size,
      height: size
    }, /*#__PURE__*/React.createElement("ellipse", {
      cx: "100",
      cy: "115",
      rx: "80",
      ry: "14",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("ellipse", {
      cx: "100",
      cy: "100",
      rx: "60",
      ry: "10",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "6",
      fill: "#111"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "20",
      y1: "115",
      x2: "20",
      y2: "130",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "180",
      y1: "115",
      x2: "180",
      y2: "130",
      stroke: "#111",
      strokeWidth: "1.5"
    }));
  }
  if (kind === 'gasket') {
    return /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 200 200",
      fill: "none",
      width: size,
      height: size
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "75",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "55",
      stroke: "#111",
      strokeWidth: "1.5"
    }), /*#__PURE__*/React.createElement("g", {
      stroke: "#111",
      strokeWidth: "0.8",
      strokeDasharray: "3 3"
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "100",
      cy: "100",
      r: "65"
    })));
  }
  return null;
};
const ProductSide = ({
  size = 220
}) => /*#__PURE__*/React.createElement("svg", {
  viewBox: "0 0 200 200",
  fill: "none",
  width: size,
  height: size
}, /*#__PURE__*/React.createElement("rect", {
  x: "40",
  y: "50",
  width: "120",
  height: "14",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "78",
  y: "64",
  width: "44",
  height: "60",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("line", {
  x1: "78",
  y1: "74",
  x2: "122",
  y2: "74",
  stroke: "#111",
  strokeWidth: "0.9"
}), /*#__PURE__*/React.createElement("line", {
  x1: "78",
  y1: "84",
  x2: "122",
  y2: "84",
  stroke: "#111",
  strokeWidth: "0.9"
}), /*#__PURE__*/React.createElement("line", {
  x1: "78",
  y1: "94",
  x2: "122",
  y2: "94",
  stroke: "#111",
  strokeWidth: "0.9"
}), /*#__PURE__*/React.createElement("line", {
  x1: "78",
  y1: "104",
  x2: "122",
  y2: "104",
  stroke: "#111",
  strokeWidth: "0.9"
}), /*#__PURE__*/React.createElement("line", {
  x1: "78",
  y1: "114",
  x2: "122",
  y2: "114",
  stroke: "#111",
  strokeWidth: "0.9"
}), /*#__PURE__*/React.createElement("path", {
  d: "M 30 124 L 170 124 L 158 150 L 42 150 Z",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("line", {
  x1: "60",
  y1: "136",
  x2: "80",
  y2: "136",
  stroke: "#111",
  strokeWidth: "1.2"
}), /*#__PURE__*/React.createElement("line", {
  x1: "90",
  y1: "136",
  x2: "110",
  y2: "136",
  stroke: "#111",
  strokeWidth: "1.2"
}), /*#__PURE__*/React.createElement("line", {
  x1: "120",
  y1: "136",
  x2: "140",
  y2: "136",
  stroke: "#111",
  strokeWidth: "1.2"
}), /*#__PURE__*/React.createElement("g", {
  stroke: "#8899A6",
  strokeWidth: "0.7"
}, /*#__PURE__*/React.createElement("line", {
  x1: "180",
  y1: "50",
  x2: "190",
  y2: "50"
}), /*#__PURE__*/React.createElement("line", {
  x1: "180",
  y1: "150",
  x2: "190",
  y2: "150"
}), /*#__PURE__*/React.createElement("line", {
  x1: "185",
  y1: "50",
  x2: "185",
  y2: "150"
}), /*#__PURE__*/React.createElement("text", {
  x: "190",
  y: "100",
  fontFamily: "Geist Mono",
  fontSize: "9",
  fill: "#8899A6",
  stroke: "none"
}, "36 mm")));
const InstallStep = ({
  n
}) => /*#__PURE__*/React.createElement("svg", {
  viewBox: "0 0 200 120",
  fill: "none",
  width: "100%",
  height: "100%"
}, n === 1 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
  x1: "20",
  y1: "90",
  x2: "180",
  y2: "90",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("line", {
  x1: "20",
  y1: "90",
  x2: "25",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "40",
  y1: "90",
  x2: "45",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "60",
  y1: "90",
  x2: "65",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "80",
  y1: "90",
  x2: "85",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "100",
  y1: "90",
  x2: "105",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "120",
  y1: "90",
  x2: "125",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "140",
  y1: "90",
  x2: "145",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
}), /*#__PURE__*/React.createElement("line", {
  x1: "160",
  y1: "90",
  x2: "165",
  y2: "98",
  stroke: "#8899A6",
  strokeWidth: "0.8"
})), n === 2 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
  x1: "20",
  y1: "90",
  x2: "180",
  y2: "90",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "80",
  y: "40",
  width: "40",
  height: "6",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "90",
  y: "46",
  width: "20",
  height: "36",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("path", {
  d: "M 70 82 L 130 82 L 124 90 L 76 90 Z",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("line", {
  x1: "100",
  y1: "20",
  x2: "100",
  y2: "35",
  stroke: "#005496",
  strokeWidth: "1.2"
}), /*#__PURE__*/React.createElement("polyline", {
  points: "96 31 100 36 104 31",
  stroke: "#005496",
  strokeWidth: "1.2",
  fill: "none"
})), n === 3 && /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
  x1: "20",
  y1: "98",
  x2: "180",
  y2: "98",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "40",
  y: "30",
  width: "55",
  height: "8",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "105",
  y: "30",
  width: "55",
  height: "8",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "80",
  y: "40",
  width: "40",
  height: "6",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("rect", {
  x: "90",
  y: "46",
  width: "20",
  height: "44",
  stroke: "#111",
  strokeWidth: "1.5"
}), /*#__PURE__*/React.createElement("path", {
  d: "M 70 90 L 130 90 L 124 98 L 76 98 Z",
  stroke: "#111",
  strokeWidth: "1.5"
})));
window.ProductImage = ProductImage;
window.ProductSide = ProductSide;
window.InstallStep = InstallStep;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/ProductArt.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/Sidebar.jsx
try { (() => {
/* eslint-disable */

const SIDEBAR_NAV = [{
  group: 'Trabajo',
  items: [{
    icon: 'Grid',
    label: 'Catálogo',
    key: 'catalog',
    count: 6
  }, {
    icon: 'File',
    label: 'Fichas técnicas',
    key: 'sheets',
    count: 14
  }, {
    icon: 'Tag',
    label: 'Tags',
    key: 'tags'
  }, {
    icon: 'Image',
    label: 'Imágenes',
    key: 'media',
    count: 124
  }]
}, {
  group: 'Taxonomía',
  items: [{
    icon: 'Building',
    label: 'Building',
    key: 'building',
    expanded: true,
    children: [{
      label: 'Paving',
      key: 'paving',
      active: true
    }, {
      label: 'Drainage',
      key: 'drainage'
    }, {
      label: 'Façade',
      key: 'facade'
    }]
  }, {
    icon: 'Folder',
    label: 'Outdoor',
    key: 'outdoor'
  }, {
    icon: 'Folder',
    label: 'Hardware',
    key: 'hardware'
  }]
}];
const Sidebar = ({
  activeKey,
  onNav
}) => /*#__PURE__*/React.createElement("aside", {
  className: "sidebar"
}, SIDEBAR_NAV.map((g, gi) => /*#__PURE__*/React.createElement("div", {
  key: gi
}, /*#__PURE__*/React.createElement("div", {
  className: "group-title"
}, g.group), g.items.map(it => {
  const IconCmp = Icon[it.icon] || Icon.Folder;
  const isActive = it.key === activeKey;
  return /*#__PURE__*/React.createElement(React.Fragment, {
    key: it.key
  }, /*#__PURE__*/React.createElement("div", {
    className: 'nav-item' + (isActive ? ' active' : ''),
    onClick: () => it.key === 'catalog' ? onNav({
      view: 'catalog'
    }) : null
  }, /*#__PURE__*/React.createElement(IconCmp, {
    size: 16
  }), /*#__PURE__*/React.createElement("span", null, it.label), typeof it.count === 'number' && /*#__PURE__*/React.createElement("span", {
    className: "count"
  }, it.count), it.children && /*#__PURE__*/React.createElement(Icon.ChevronD, {
    size: 14
  })), it.children && it.expanded && /*#__PURE__*/React.createElement("div", {
    className: "nav-tree"
  }, it.children.map(ch => /*#__PURE__*/React.createElement("div", {
    key: ch.key,
    className: 'nav-item' + (ch.active ? ' active' : ''),
    onClick: () => onNav({
      view: 'catalog',
      family: ch.label
    })
  }, /*#__PURE__*/React.createElement("span", null, ch.label)))));
}))));
window.Sidebar = Sidebar;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/Sidebar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/TopBar.jsx
try { (() => {
/* eslint-disable */

const TopBar = ({
  onNav
}) => /*#__PURE__*/React.createElement("div", {
  className: "topbar"
}, /*#__PURE__*/React.createElement("div", {
  className: "brand",
  onClick: () => onNav({
    view: 'catalog'
  }),
  style: {
    cursor: 'pointer'
  }
}, /*#__PURE__*/React.createElement("div", {
  className: "mark"
}), "DAKOTA", /*#__PURE__*/React.createElement("span", {
  className: "pim-tag"
}, "PIM \xB7 v2026.03")), /*#__PURE__*/React.createElement("div", {
  className: "grow"
}), /*#__PURE__*/React.createElement("div", {
  style: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    color: 'var(--dk-muted)',
    fontFamily: 'var(--dk-font-mono)',
    fontSize: 12
  }
}, /*#__PURE__*/React.createElement(Icon.Globe, {
  size: 14
}), "ES \xB7 es-ES"), /*#__PURE__*/React.createElement("button", {
  className: "icon-btn",
  title: "Notificaciones"
}, /*#__PURE__*/React.createElement(Icon.Bell, {
  size: 16
})), /*#__PURE__*/React.createElement("button", {
  className: "icon-btn",
  title: "Ajustes"
}, /*#__PURE__*/React.createElement(Icon.Settings, {
  size: 16
})), /*#__PURE__*/React.createElement("div", {
  className: "user"
}, /*#__PURE__*/React.createElement("span", null, "Marta Aguirre"), /*#__PURE__*/React.createElement("span", {
  className: "avatar"
}, "MA")));
window.TopBar = TopBar;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/TopBar.jsx", error: String((e && e.message) || e) }); }

// ui_kits/pim/data.js
try { (() => {
/* eslint-disable */
// Product data extracted from the Arkimede® 18 datasheet.

const PRODUCTS = [{
  id: 'TER09-1145/4A2M',
  name: 'Arkimede® 18',
  variant: '2 mm',
  section: 'Building',
  family: 'Paving',
  category: 'PAVING',
  head: 'Cabeza fija',
  ft: 'FT10002',
  version: '2026/03',
  image: 'plot-2mm',
  tags: ['plots', 'paving', 'drenaje', 'cabeza-fija', 'exterior'],
  summary: 'Soporte regulable en polipropileno para pavimento elevado exterior y decking, con sistema modular, drenaje integrado y cabezales adaptables.',
  specs: {
    altura: '18–36 mm',
    diametro: '120 mm',
    peso: '0,154 Kg',
    carga: '800 Kg',
    separacion: '2 mm',
    temp: '−40°C / +80°C',
    material: 'Polipropileno reciclado',
    caja: '30 und',
    palet: '1.350 und'
  },
  status: 'Publicado',
  updated: '2026-03-12'
}, {
  id: 'TER09-1145/4A4M',
  name: 'Arkimede® 18',
  variant: '4 mm',
  section: 'Building',
  family: 'Paving',
  category: 'PAVING',
  head: 'Cabeza fija',
  ft: 'FT10002',
  version: '2026/03',
  image: 'plot-4mm',
  tags: ['plots', 'paving', 'drenaje', 'cabeza-fija', 'exterior'],
  summary: 'Variante con pestañas distanciadoras de 4 mm, para juntas más amplias entre baldosas. Resto de especificaciones idénticas al 2 mm.',
  specs: {
    altura: '18–36 mm',
    diametro: '120 mm',
    peso: '0,154 Kg',
    carga: '800 Kg',
    separacion: '4 mm',
    temp: '−40°C / +80°C',
    material: 'Polipropileno reciclado',
    caja: '30 und',
    palet: '1.350 und'
  },
  status: 'Publicado',
  updated: '2026-03-12'
}, {
  id: 'TER09-1145/P9',
  name: 'Prolongador',
  variant: 'h. 9 mm',
  section: 'Building',
  family: 'Paving',
  category: 'ACCESORIO',
  head: 'Accesorio',
  ft: 'FT10002',
  version: '2026/03',
  image: 'ext',
  tags: ['prolongador', 'accesorios', 'paving'],
  summary: 'Prolongador acoplable de forma segura al sistema Arkimede® 18, manteniendo la estabilidad, el drenaje integrado y la compatibilidad con regulación.',
  specs: {
    altura: '9 mm',
    material: 'Polipropileno reciclado',
    caja: '30 und',
    palet: '1.350 und'
  },
  status: 'Publicado',
  updated: '2026-03-12'
}, {
  id: 'TER09-1142TB2',
  name: 'Cabeza autonivelante',
  variant: '2 mm',
  section: 'Building',
  family: 'Paving',
  category: 'ACCESORIO',
  head: 'Autonivelante',
  ft: 'FT10002',
  version: '2026/03',
  image: 'self',
  tags: ['cabeza', 'autonivelante', 'accesorios', 'pendiente'],
  summary: 'Compensa pendientes de hasta el 5% en la base de instalación, garantizando un asiento perfectamente horizontal para el pavimento.',
  specs: {
    altura: '16 mm',
    diametro: '120 mm',
    separacion: '2 mm',
    material: 'Polipropileno reciclado',
    caja: '15 und',
    palet: '1.890 und'
  },
  status: 'Publicado',
  updated: '2026-03-08'
}, {
  id: 'TER09-1142TB4',
  name: 'Cabeza autonivelante',
  variant: '4 mm',
  section: 'Building',
  family: 'Paving',
  category: 'ACCESORIO',
  head: 'Autonivelante',
  ft: 'FT10002',
  version: '2026/03',
  image: 'self',
  tags: ['cabeza', 'autonivelante', 'accesorios', 'pendiente'],
  summary: 'Variante con pestañas de 4 mm. Misma rótula y rango de inclinación que la versión 2 mm.',
  specs: {
    altura: '16 mm',
    diametro: '120 mm',
    separacion: '4 mm',
    material: 'Polipropileno reciclado',
    caja: '15 und',
    palet: '1.890 und'
  },
  status: 'Borrador',
  updated: '2026-03-15'
}, {
  id: 'TER09-1143/G',
  name: 'Junta anti-ruido',
  variant: 'TPE',
  section: 'Building',
  family: 'Paving',
  category: 'ACCESORIO',
  head: 'Junta',
  ft: 'FT10002',
  version: '2026/03',
  image: 'gasket',
  tags: ['acustica', 'accesorios', 'goma'],
  summary: 'Se coloca entre el cabezal del soporte y el pavimento, absorbiendo vibraciones y reduciendo la transmisión de impactos.',
  specs: {
    espesor: '2 mm',
    diametro: '120 mm',
    material: 'Goma TPE',
    caja: '180 und',
    palet: '8.100 und'
  },
  status: 'Publicado',
  updated: '2026-02-28'
}];
window.PRODUCTS = PRODUCTS;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/data.js", error: String((e && e.message) || e) }); }

// ui_kits/pim/icons.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* eslint-disable */
// Inline SVG icon components — sourced from ../../assets/icons/ in spirit.
// Each accepts size and color via props.

const SvgWrap = ({
  size = 18,
  children,
  ...rest
}) => /*#__PURE__*/React.createElement("svg", _extends({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "1.5",
  strokeLinecap: "round",
  strokeLinejoin: "round"
}, rest), children);
const Icon = {
  Search: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("circle", {
    cx: "11",
    cy: "11",
    r: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "20",
    y1: "20",
    x2: "16.4",
    y2: "16.4"
  })),
  Filter: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("polygon", {
    points: "3 4 21 4 14 13 14 19 10 21 10 13 3 4"
  })),
  Download: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M12 4v12"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M6 11l6 6 6-6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M4 20h16"
  })),
  Pdf: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 3v4h4"
  })),
  Ruler: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M3 14l7-7 11 11-7 7z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M7 10l2 2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M10 7l2 2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M13 4l2 2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M4 13l2 2"
  })),
  Weight: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M5 8h14l-1.5 12h-11z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "5",
    r: "2"
  })),
  Height: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M12 3v18"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M8 6l4-3 4 3"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M8 18l4 3 4-3"
  })),
  Diameter: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "8"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "6",
    y1: "12",
    x2: "18",
    y2: "12"
  })),
  Temp: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M10 13V5a2 2 0 0 1 4 0v8a4 4 0 1 1-4 0z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "17",
    r: "1.4",
    fill: "currentColor",
    stroke: "none"
  })),
  Package: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M3 7l9-4 9 4v10l-9 4-9-4z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3 7l9 4 9-4"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 11v10"
  })),
  Layers: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("polygon", {
    points: "12 3 22 8 12 13 2 8"
  }), /*#__PURE__*/React.createElement("polyline", {
    points: "2 14 12 19 22 14"
  })),
  Grid: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "3",
    width: "7",
    height: "7"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "14",
    y: "3",
    width: "7",
    height: "7"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "14",
    width: "7",
    height: "7"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "14",
    y: "14",
    width: "7",
    height: "7"
  })),
  List: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("line", {
    x1: "8",
    y1: "6",
    x2: "21",
    y2: "6"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "8",
    y1: "12",
    x2: "21",
    y2: "12"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "8",
    y1: "18",
    x2: "21",
    y2: "18"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "4",
    cy: "6",
    r: "1",
    fill: "currentColor",
    stroke: "none"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "4",
    cy: "12",
    r: "1",
    fill: "currentColor",
    stroke: "none"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "4",
    cy: "18",
    r: "1",
    fill: "currentColor",
    stroke: "none"
  })),
  ChevronD: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("polyline", {
    points: "6 9 12 15 18 9"
  })),
  ChevronR: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("polyline", {
    points: "9 6 15 12 9 18"
  })),
  Plus: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("line", {
    x1: "12",
    y1: "4",
    x2: "12",
    y2: "20"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "4",
    y1: "12",
    x2: "20",
    y2: "12"
  })),
  X: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("line", {
    x1: "6",
    y1: "6",
    x2: "18",
    y2: "18"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "18",
    y1: "6",
    x2: "6",
    y2: "18"
  })),
  Edit: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M14 4l6 6L9 21H3v-6z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M14 4l3-3 6 6-3 3"
  })),
  Bell: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M10 21a2 2 0 0 0 4 0"
  })),
  Settings: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "3"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.5-2.4 1a7 7 0 0 0-2.1-1.2l-.4-2.5h-4l-.4 2.5a7 7 0 0 0-2.1 1.2l-2.4-1-2 3.5 2 1.6A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.6 2 3.5 2.4-1a7 7 0 0 0 2.1 1.2l.4 2.5h4l.4-2.5a7 7 0 0 0 2.1-1.2l2.4 1 2-3.5-2-1.6c.07-.4.1-.8.1-1.2z"
  })),
  Print: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M6 9V3h12v6"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M6 18H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-2"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "6",
    y: "14",
    width: "12",
    height: "7"
  })),
  ExtLink: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M14 4h6v6"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "20",
    y1: "4",
    x2: "11",
    y2: "13"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"
  })),
  Drop: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M12 3s-7 8-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13z"
  })),
  Building: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("rect", {
    x: "4",
    y: "3",
    width: "16",
    height: "18"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "9",
    y1: "7",
    x2: "9",
    y2: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "13",
    y1: "7",
    x2: "13",
    y2: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "17",
    y1: "7",
    x2: "17",
    y2: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "9",
    y1: "11",
    x2: "9",
    y2: "11"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "13",
    y1: "11",
    x2: "13",
    y2: "11"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "17",
    y1: "11",
    x2: "17",
    y2: "11"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "9",
    y1: "15",
    x2: "9",
    y2: "15"
  })),
  Folder: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"
  })),
  File: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M7 3h8l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M15 3v5h5"
  })),
  Tag: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("path", {
    d: "M3 12L12 3h8v8l-9 9z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "16",
    cy: "8",
    r: "1.4",
    fill: "currentColor",
    stroke: "none"
  })),
  Wand: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("line", {
    x1: "14",
    y1: "4",
    x2: "20",
    y2: "10"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "3",
    y1: "21",
    x2: "14",
    y2: "10"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "14",
    y1: "4",
    x2: "11",
    y2: "7"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "20",
    y1: "10",
    x2: "17",
    y2: "13"
  })),
  Image: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("rect", {
    x: "3",
    y: "4",
    width: "18",
    height: "16"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "9",
    cy: "10",
    r: "1.5"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M3 18l5-5 4 4 3-3 6 6"
  })),
  Globe: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "9"
  }), /*#__PURE__*/React.createElement("line", {
    x1: "3",
    y1: "12",
    x2: "21",
    y2: "12"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 3a14 14 0 0 1 0 18"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M12 3a14 14 0 0 0 0 18"
  })),
  Copy: p => /*#__PURE__*/React.createElement(SvgWrap, p, /*#__PURE__*/React.createElement("rect", {
    x: "9",
    y: "9",
    width: "12",
    height: "12",
    rx: "1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"
  }))
};
window.Icon = Icon;
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/pim/icons.jsx", error: String((e && e.message) || e) }); }

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.ProductCard = __ds_scope.ProductCard;

__ds_ns.SpecBlock = __ds_scope.SpecBlock;

})();

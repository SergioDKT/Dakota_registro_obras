/* eslint-disable */
// Inline SVG icon components — sourced from ../../assets/icons/ in spirit.
// Each accepts size and color via props.

const SvgWrap = ({ size = 18, children, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
       stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...rest}>
    {children}
  </svg>
);

const Icon = {
  Search:   (p) => <SvgWrap {...p}><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.4" y2="16.4"/></SvgWrap>,
  Filter:   (p) => <SvgWrap {...p}><polygon points="3 4 21 4 14 13 14 19 10 21 10 13 3 4"/></SvgWrap>,
  Download: (p) => <SvgWrap {...p}><path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M4 20h16"/></SvgWrap>,
  Pdf:      (p) => <SvgWrap {...p}><path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4"/></SvgWrap>,
  Ruler:    (p) => <SvgWrap {...p}><path d="M3 14l7-7 11 11-7 7z"/><path d="M7 10l2 2"/><path d="M10 7l2 2"/><path d="M13 4l2 2"/><path d="M4 13l2 2"/></SvgWrap>,
  Weight:   (p) => <SvgWrap {...p}><path d="M5 8h14l-1.5 12h-11z"/><circle cx="12" cy="5" r="2"/></SvgWrap>,
  Height:   (p) => <SvgWrap {...p}><path d="M12 3v18"/><path d="M8 6l4-3 4 3"/><path d="M8 18l4 3 4-3"/></SvgWrap>,
  Diameter: (p) => <SvgWrap {...p}><circle cx="12" cy="12" r="8"/><line x1="6" y1="12" x2="18" y2="12"/></SvgWrap>,
  Temp:     (p) => <SvgWrap {...p}><path d="M10 13V5a2 2 0 0 1 4 0v8a4 4 0 1 1-4 0z"/><circle cx="12" cy="17" r="1.4" fill="currentColor" stroke="none"/></SvgWrap>,
  Package:  (p) => <SvgWrap {...p}><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4"/><path d="M12 11v10"/></SvgWrap>,
  Layers:   (p) => <SvgWrap {...p}><polygon points="12 3 22 8 12 13 2 8"/><polyline points="2 14 12 19 22 14"/></SvgWrap>,
  Grid:     (p) => <SvgWrap {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></SvgWrap>,
  List:     (p) => <SvgWrap {...p}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/></SvgWrap>,
  ChevronD: (p) => <SvgWrap {...p}><polyline points="6 9 12 15 18 9"/></SvgWrap>,
  ChevronR: (p) => <SvgWrap {...p}><polyline points="9 6 15 12 9 18"/></SvgWrap>,
  Plus:     (p) => <SvgWrap {...p}><line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/></SvgWrap>,
  X:        (p) => <SvgWrap {...p}><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></SvgWrap>,
  Edit:     (p) => <SvgWrap {...p}><path d="M14 4l6 6L9 21H3v-6z"/><path d="M14 4l3-3 6 6-3 3"/></SvgWrap>,
  Bell:     (p) => <SvgWrap {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></SvgWrap>,
  Settings: (p) => <SvgWrap {...p}><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.5-2.4 1a7 7 0 0 0-2.1-1.2l-.4-2.5h-4l-.4 2.5a7 7 0 0 0-2.1 1.2l-2.4-1-2 3.5 2 1.6A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.6 2 3.5 2.4-1a7 7 0 0 0 2.1 1.2l.4 2.5h4l.4-2.5a7 7 0 0 0 2.1-1.2l2.4 1 2-3.5-2-1.6c.07-.4.1-.8.1-1.2z"/></SvgWrap>,
  Print:    (p) => <SvgWrap {...p}><path d="M6 9V3h12v6"/><path d="M6 18H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/></SvgWrap>,
  ExtLink:  (p) => <SvgWrap {...p}><path d="M14 4h6v6"/><line x1="20" y1="4" x2="11" y2="13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></SvgWrap>,
  Drop:     (p) => <SvgWrap {...p}><path d="M12 3s-7 8-7 13a7 7 0 0 0 14 0c0-5-7-13-7-13z"/></SvgWrap>,
  Building: (p) => <SvgWrap {...p}><rect x="4" y="3" width="16" height="18"/><line x1="9" y1="7" x2="9" y2="7"/><line x1="13" y1="7" x2="13" y2="7"/><line x1="17" y1="7" x2="17" y2="7"/><line x1="9" y1="11" x2="9" y2="11"/><line x1="13" y1="11" x2="13" y2="11"/><line x1="17" y1="11" x2="17" y2="11"/><line x1="9" y1="15" x2="9" y2="15"/></SvgWrap>,
  Folder:   (p) => <SvgWrap {...p}><path d="M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/></SvgWrap>,
  File:     (p) => <SvgWrap {...p}><path d="M7 3h8l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M15 3v5h5"/></SvgWrap>,
  Tag:      (p) => <SvgWrap {...p}><path d="M3 12L12 3h8v8l-9 9z"/><circle cx="16" cy="8" r="1.4" fill="currentColor" stroke="none"/></SvgWrap>,
  Wand:     (p) => <SvgWrap {...p}><line x1="14" y1="4" x2="20" y2="10"/><line x1="3" y1="21" x2="14" y2="10"/><line x1="14" y1="4" x2="11" y2="7"/><line x1="20" y1="10" x2="17" y2="13"/></SvgWrap>,
  Image:    (p) => <SvgWrap {...p}><rect x="3" y="4" width="18" height="16"/><circle cx="9" cy="10" r="1.5"/><path d="M3 18l5-5 4 4 3-3 6 6"/></SvgWrap>,
  Globe:    (p) => <SvgWrap {...p}><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></SvgWrap>,
  Copy:     (p) => <SvgWrap {...p}><rect x="9" y="9" width="12" height="12" rx="1"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></SvgWrap>,
};

window.Icon = Icon;

import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L, { type LatLngBoundsExpression, type LeafletMouseEvent } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { ObraPunto } from './MapaObras'
import { EmptyState } from './Layout'
import { MapPinOff } from 'lucide-react'

const COLOR_DEFECTO = '#003F73'

// Icono propio (punto + halo blanco) — evita el problema clásico de Leaflet con
// los assets del marcador por defecto bajo bundlers como Vite. Se cachean por
// color para no recrear el DivIcon en cada render (p. ej. al colorear por comercial).
const iconCache = new Map<string, L.DivIcon>()
function iconoParaColor(color: string): L.DivIcon {
  let icon = iconCache.get(color)
  if (!icon) {
    icon = L.divIcon({
      className: '',
      html: `<span style="
        display:block;width:14px;height:14px;border-radius:9999px;
        background:${color};border:2px solid #fff;
        box-shadow:0 1px 3px rgba(17,17,17,.35);
      "></span>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      popupAnchor: [0, -8],
    })
    iconCache.set(color, icon)
  }
  return icon
}

type ObraConCoords = ObraPunto & { latitud: number; longitud: number }

function tieneCoords(o: ObraPunto): o is ObraConCoords {
  return o.latitud != null && o.longitud != null
}

/** Ajusta la vista del mapa a los marcadores disponibles (fitBounds / setView). */
function EncajarVista({ puntos }: { puntos: ObraConCoords[] }) {
  const map = useMap()
  useEffect(() => {
    if (puntos.length === 0) return
    if (puntos.length === 1) {
      map.setView([puntos[0].latitud, puntos[0].longitud], 15)
      return
    }
    const bounds: LatLngBoundsExpression = puntos.map(p => [p.latitud, p.longitud])
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 })
  }, [map, puntos])
  return null
}

interface TooltipState {
  x: number
  y: number
  title: string
  subtitle: string
}

export interface LeafletObraMapProps {
  obras: ObraPunto[]
  onObraClick: (id: string) => void
  emptyMessage?: string
  height?: number
  /** Texto adicional para la pastilla al pasar el cursor por una obra (p. ej. su provincia). */
  getSubtitle?: (obra: ObraPunto) => string
  /** Si se indica, sustituye el color fijo del marcador (p. ej. para colorear por comercial). */
  getMarkerColor?: (obra: ObraPunto) => string
}

export function LeafletObraMap({ obras, onObraClick, emptyMessage, height = 420, getSubtitle, getMarkerColor }: LeafletObraMapProps) {
  const localizadas = useMemo(() => obras.filter(tieneCoords), [obras])
  const sinCoords = obras.length - localizadas.length
  // Key derivada del conjunto real de obras localizadas: fuerza un remount limpio
  // de Leaflet solo cuando cambia qué obras se muestran (no en cada render).
  const containerKey = useMemo(() => localizadas.map(o => o.id).sort().join(','), [localizadas])
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)

  if (localizadas.length === 0) {
    return (
      <div style={{ height }} className="flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-bg)] border border-[var(--color-border)]">
        <EmptyState
          icon={MapPinOff}
          title="Sin ubicaciones exactas"
          description={emptyMessage ?? 'Ninguna obra de esta selección tiene una dirección geocodificada.'}
        />
      </div>
    )
  }

  return (
    <div className="relative w-full" style={{ height }}>
      <MapContainer
        key={containerKey}
        center={[localizadas[0].latitud, localizadas[0].longitud]}
        zoom={13}
        style={{ height: '100%', width: '100%', borderRadius: 'var(--radius-md)' }}
        className="z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <EncajarVista puntos={localizadas} />
        {localizadas.map(obra => (
          <Marker
            key={obra.id}
            position={[obra.latitud, obra.longitud]}
            icon={iconoParaColor(getMarkerColor ? getMarkerColor(obra) : COLOR_DEFECTO)}
            eventHandlers={{
              click: () => onObraClick(obra.id),
              mouseover: (e: LeafletMouseEvent) => setTooltip({
                x: e.containerPoint.x,
                y: e.containerPoint.y,
                title: obra.nombre_obra,
                subtitle: getSubtitle?.(obra) ?? '',
              }),
              mousemove: (e: LeafletMouseEvent) => setTooltip(t => (t ? { ...t, x: e.containerPoint.x, y: e.containerPoint.y } : t)),
              mouseout: () => setTooltip(null),
            }}
          />
        ))}
      </MapContainer>

      {/* Tooltip — mismo estilo que la pastilla del mapa de provincias */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-[1000] -translate-x-1/2 -translate-y-full rounded-[var(--radius-md)] bg-[var(--color-text)] px-2.5 py-1.5 text-[12px] leading-tight text-white shadow-[var(--shadow-md)] whitespace-nowrap"
          style={{ left: tooltip.x, top: tooltip.y - 12 }}
        >
          <span className="font-semibold">{tooltip.title}</span>
          {tooltip.subtitle && <span className="text-white/70"> · {tooltip.subtitle}</span>}
        </div>
      )}

      {sinCoords > 0 && (
        <div className="absolute bottom-2 left-2 z-[1000] rounded-[var(--radius-md)] bg-white/95 border border-[var(--color-border)] px-2.5 py-1.5 text-[11px] text-[var(--color-muted)] shadow-[var(--shadow-sm)]">
          {sinCoords} {sinCoords === 1 ? 'obra sin' : 'obras sin'} ubicación exacta
        </div>
      )}
    </div>
  )
}

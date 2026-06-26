# Changelog

## v0.0.3 — 26 jun 2025

- Pastillas de color para identificar comerciales y admins
- Icono de estado de obra con animación al pasar el cursor
- Compresión automática de fotos antes de subir (60% calidad, máx. 1600 px)
- Subida y sustitución de fotos al editar una obra
- Referencia alfanumérica única por obra (DAO-XXXXX)
- Eliminada la detección de duplicados — se gestiona manualmente
- Borde de tarjeta con color según estado de la obra
- Cursor tipo mano en todos los elementos interactivos
- Botón "Volver" redirige a /obras al entrar desde enlace de notificación
- Bucket de Storage creado con políticas RLS en Supabase
- Footer con copyright, versión y overlay de novedades con animación

## v0.0.2 — 22 jun 2025

- Lanzamiento inicial de Dakota Registro de Obras
- Autenticación con email y contraseña
- Registro, edición y borrado de obras
- Filtrado por provincia y búsqueda por nombre o dirección
- Notificaciones por correo a admins al registrar una obra (Brevo)
- Panel de administración con vista global
- Diseño Progressive Web App (PWA) instalable en móvil
- Dakota Design System aplicado (tipografía Geist, azul #005496)

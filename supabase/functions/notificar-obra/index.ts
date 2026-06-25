import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const APP_URL = Deno.env.get('APP_URL') ?? 'https://obras.dakotaceramica.com'
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'obras@dakotaceramica.com'

interface ObraPayload {
  type: 'INSERT'
  table: string
  record: {
    id: string
    nombre_obra: string
    provincia_codigo: string
    comercial_id: string
    direccion: string | null
    fecha_visita: string | null
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  const payload: ObraPayload = await req.json()

  // Solo actuar en inserciones de obras
  if (payload.type !== 'INSERT' || payload.table !== 'obras') {
    return new Response(JSON.stringify({ skipped: true }), { status: 200 })
  }

  const { record } = payload
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  // 1. Obtener nombre del comercial autor
  const { data: autor } = await supabase
    .from('comerciales')
    .select('nombre, email')
    .eq('id', record.comercial_id)
    .single()

  // 2. Obtener nombre de la provincia
  const { data: provincia } = await supabase
    .from('provincias')
    .select('nombre')
    .eq('codigo', record.provincia_codigo)
    .single()

  // 3. Comerciales de la misma provincia (excluir el autor)
  const { data: destinatarios } = await supabase
    .from('comercial_provincias')
    .select('comerciales(nombre, email, activo)')
    .eq('provincia_codigo', record.provincia_codigo)
    .neq('comercial_id', record.comercial_id)

  if (!destinatarios?.length) {
    return new Response(JSON.stringify({ sent: 0, reason: 'no_recipients' }), { status: 200 })
  }

  const emails = destinatarios
    .map((d: any) => d.comerciales)
    .filter((c: any) => c?.activo && c?.email) as { nombre: string; email: string }[]

  if (!emails.length) {
    return new Response(JSON.stringify({ sent: 0, reason: 'no_active_recipients' }), { status: 200 })
  }

  const fechaVisita = record.fecha_visita
    ? new Date(record.fecha_visita).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })
    : null

  // 4. Enviar correo a cada destinatario
  const sends = await Promise.allSettled(
    emails.map(async ({ email, nombre }) => {
      const body = {
        from: `Dakota Obras <${FROM_EMAIL}>`,
        to: [email],
        subject: `Nueva prescripción registrada: ${record.nombre_obra}`,
        html: `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F5F7FA;font-family:'Helvetica Neue',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA;padding:32px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #DDE1E9">
        <!-- Header -->
        <tr>
          <td style="background:#1A4DAE;padding:24px 32px">
            <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.3px">Dakota · Registro de Obras</span>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:28px 32px">
            <p style="margin:0 0 8px;color:#8E97A8;font-size:12px;text-transform:uppercase;letter-spacing:0.8px;font-weight:600">Nueva prescripción registrada</p>
            <h1 style="margin:0 0 20px;color:#1A2332;font-size:22px;font-weight:700;line-height:1.3">${record.nombre_obra}</h1>

            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DDE1E9;border-radius:8px;overflow:hidden;margin-bottom:24px">
              <tr>
                <td style="padding:10px 16px;background:#F5F7FA;border-bottom:1px solid #DDE1E9;width:40%">
                  <span style="font-size:12px;color:#8E97A8;font-weight:600">Provincia</span>
                </td>
                <td style="padding:10px 16px;border-bottom:1px solid #DDE1E9">
                  <span style="font-size:13px;color:#1A2332">${provincia?.nombre ?? record.provincia_codigo}</span>
                </td>
              </tr>
              ${record.direccion ? `
              <tr>
                <td style="padding:10px 16px;background:#F5F7FA;border-bottom:1px solid #DDE1E9">
                  <span style="font-size:12px;color:#8E97A8;font-weight:600">Dirección</span>
                </td>
                <td style="padding:10px 16px;border-bottom:1px solid #DDE1E9">
                  <span style="font-size:13px;color:#1A2332">${record.direccion}</span>
                </td>
              </tr>` : ''}
              <tr>
                <td style="padding:10px 16px;background:#F5F7FA${fechaVisita ? ';border-bottom:1px solid #DDE1E9' : ''}">
                  <span style="font-size:12px;color:#8E97A8;font-weight:600">Registrado por</span>
                </td>
                <td style="padding:10px 16px${fechaVisita ? ';border-bottom:1px solid #DDE1E9' : ''}">
                  <span style="font-size:13px;color:#1A2332">${autor?.nombre ?? 'Desconocido'}</span>
                </td>
              </tr>
              ${fechaVisita ? `
              <tr>
                <td style="padding:10px 16px;background:#F5F7FA">
                  <span style="font-size:12px;color:#8E97A8;font-weight:600">Fecha de visita</span>
                </td>
                <td style="padding:10px 16px">
                  <span style="font-size:13px;color:#1A2332">${fechaVisita}</span>
                </td>
              </tr>` : ''}
            </table>

            <p style="margin:0 0 20px;font-size:13px;color:#4A5568">
              Hola ${nombre}, ${autor?.nombre ?? 'un comercial'} ha registrado una nueva prescripción en tu provincia. Accede a la app para ver todos los detalles.
            </p>

            <a href="${APP_URL}/obras/${record.id}"
               style="display:inline-block;background:#1A4DAE;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;letter-spacing:0.1px">
              Ver prescripción →
            </a>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="padding:16px 32px;background:#F5F7FA;border-top:1px solid #DDE1E9">
            <p style="margin:0;font-size:11px;color:#8E97A8">
              Recibes este correo porque cubres la provincia de ${provincia?.nombre ?? record.provincia_codigo}.<br>
              Dakota · Registro de Prescripciones de Obra
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
      }

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) throw new Error(`Resend error ${res.status}: ${await res.text()}`)
      return email
    })
  )

  const sent = sends.filter(r => r.status === 'fulfilled').length
  const failed = sends.filter(r => r.status === 'rejected').map(r => (r as PromiseRejectedResult).reason?.message)

  console.log(`Notificación enviada: ${sent}/${emails.length} correos para obra ${record.id}`)
  if (failed.length) console.error('Errores:', failed)

  return new Response(JSON.stringify({ sent, total: emails.length, failed }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})

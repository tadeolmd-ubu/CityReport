import { Resend } from "resend";

import { env } from "../../env";

/**
 * Envío de correo (transporte). No conoce el dominio de auth: solo manda mails.
 * Se crea el cliente solo si hay API key; si falta, en dev se loguea el código
 * en lugar de romper el registro.
 */
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

const REMITENTE = env.EMAIL_FROM;

/**
 * Plantilla base del correo de verificación.
 * `destinatarioReal` solo se usa en modo prueba (override): como todos los
 * correos van a la misma bandeja, deja visible a qué cuenta pertenece el código.
 */
export function plantillaVerificacion(
  code: string,
  ttlMinutes: number,
  destinatarioReal?: string,
) {
  const prefijoAsunto = destinatarioReal ? `[PRUEBA ${destinatarioReal}] ` : "";
  const notaTexto = destinatarioReal
    ? `\n\nNota de prueba: este código corresponde a ${destinatarioReal}.`
    : "";
  const notaHtml = destinatarioReal
    ? `<p style="color:#999;font-size:12px;margin:16px 0 0">Nota de prueba: este código corresponde a ${destinatarioReal}.</p>`
    : "";

  return {
    subject: `${prefijoAsunto}${code} es tu código de verificación · CityReport`,
    text:
      [
        `Tu código de verificación es: ${code}`,
        "",
        `Vence en ${ttlMinutes} minutos.`,
        "Si no solicitaste este código, ignora este correo.",
      ].join("\n") + notaTexto,
    html: `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:auto;padding:24px">
        <h2 style="margin:0 0 8px">CityReport</h2>
        <p style="color:#444;margin:0 0 24px">Tu código de verificación es:</p>
        <p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:0 0 24px">${code}</p>
        <p style="color:#666;font-size:14px;margin:0">
          Vence en ${ttlMinutes} minutos. Si no solicitaste este código, ignora este correo.
        </p>
        ${notaHtml}
      </div>
    `.trim(),
  };
}

/**
 * Envía el código de verificación al correo indicado.
 * Plan free de Resend: si hay VERIFICATION_EMAIL_OVERRIDE, todo va a esa dirección.
 */
export async function sendVerificationCode(
  to: string,
  code: string,
  ttlMinutes = 10,
): Promise<void> {
  if (!resend) {
    // Sin API key no fallamos el registro: dejamos el código en el log (dev).
    console.warn(`[mail] RESEND_API_KEY no configurada. Código para ${to}: ${code}`);
    return;
  }

  const override = env.VERIFICATION_EMAIL_OVERRIDE;
  const destino = override ?? to;
  // En modo prueba redirigimos a tu correo, pero dejamos visible el destinatario
  // real para saber a qué cuenta pertenece cada código.
  const destinatarioReal = override && override !== to ? to : undefined;

  const { subject, text, html } = plantillaVerificacion(
    code,
    ttlMinutes,
    destinatarioReal,
  );

  const { error } = await resend.emails.send({
    from: REMITENTE,
    to: destino,
    subject,
    text,
    html,
  });

  if (error) {
    throw Object.assign(new Error(`No se pudo enviar el correo: ${error.message}`), {
      statusCode: 502,
    });
  }
}

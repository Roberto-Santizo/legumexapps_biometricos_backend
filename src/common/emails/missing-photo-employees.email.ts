import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';

export interface MissingPhotoEmployee {
  pin: string;
  type: 'Alta nueva' | 'Reactivación';
}

export const MISSING_PHOTO_EMPLOYEES_SUBJECT = 'Altas de empleados sin fotografía';

const TIME_ZONE = 'America/Guatemala';
const MONO = `'Courier New',Courier,monospace`;

const escapeHtml = (value: string): string => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const cell = (valueHtml: string, extraStyle = ''): string =>
  `<td class="tx ln" style="padding:10px 8px 10px 0;border-top:1px solid #e6e6e1;color:#1d1e1c;vertical-align:top;${extraStyle}">${valueHtml}</td>`;

const headerCell = (label: string): string =>
  `<td class="mut" style="padding:0 8px 6px 0;font-size:11px;line-height:14px;mso-line-height-rule:exactly;font-weight:bold;color:#6b6c68;letter-spacing:0.8px;">${label}</td>`;

export const missingPhotoEmployeesEmail = (
  employees: MissingPhotoEmployee[],
  executedAt: Date = new Date(),
): string => {
  const total = employees.length;
  const executedAtText = format(new TZDate(executedAt, TIME_ZONE), 'dd/MM/yyyy HH:mm');
  const title = total === 1
    ? '1 empleado dado de alta sin fotografía'
    : `${total} empleados dados de alta sin fotografía`;

  const rows = employees.map((employee) => `
          <tr>
            ${cell(`<strong style="font-family:${MONO};">${escapeHtml(employee.pin)}</strong>`, 'white-space:nowrap;')}
            ${cell(escapeHtml(employee.type), 'white-space:nowrap;')}
          </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title} – ${executedAtText}</title>
<style>
  @media only screen and (max-width:620px){
    .wrap{width:100% !important}
    .px{padding-left:20px !important;padding-right:20px !important}
  }
  @media (prefers-color-scheme:dark){
    .bg{background:#1c1d1f !important}
    .card{background:#26282b !important}
    .tx{color:#e9e9e6 !important}
    .mut{color:#a7a8a4 !important}
    .ln{border-color:#3a3c40 !important}
    .soft{background:#2e3034 !important}
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f2f2ef;" class="bg">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#f2f2ef;">${title}. Es necesario cargar su fotografía manualmente para que el biométrico los reconozca.&#8199;&#847;&#8199;&#847;&#8199;&#847;</span>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f2ef;" class="bg">
<tr><td align="center" style="padding:32px 12px;">

<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">

  <tr><td class="px" style="padding:0 4px 14px 4px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;mso-line-height-rule:exactly;color:#6b6c68;letter-spacing:0.4px;">
    <span class="mut">NOTIFICACIÓN AUTOMÁTICA · SISTEMA BIOMÉTRICO</span>
  </td></tr>

  <tr><td class="card" style="background:#fbfbf9;border:1px solid #e1e1dc;border-radius:6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">

      <tr><td height="4" style="height:4px;line-height:4px;font-size:0;background:#e17100;border-radius:6px 6px 0 0;">&nbsp;</td></tr>

      <tr><td class="px" style="padding:28px 36px 8px 36px;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="background:#fff4e5;border-radius:3px;padding:4px 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:14px;mso-line-height-rule:exactly;font-weight:bold;color:#b35900;letter-spacing:0.6px;">ALTAS SIN FOTOGRAFÍA</td>
        </tr></table>
        <p class="tx" style="margin:16px 0 4px 0;font-size:24px;line-height:30px;mso-line-height-rule:exactly;font-weight:bold;color:#1d1e1c;">${title}</p>
        <p class="mut" style="margin:0;font-size:14px;line-height:20px;mso-line-height-rule:exactly;color:#5e5f5b;">Ejecución de tareas programadas del ${executedAtText}</p>
      </td></tr>

      <tr><td class="px" style="padding:20px 36px 4px 36px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="soft" style="background:#f2f2ee;border-radius:4px;">
          <tr>
            <td class="tx" style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;mso-line-height-rule:exactly;color:#1d1e1c;">
              Los siguientes códigos fueron dados de alta en biométrico pero <strong>no contaban con fotografía cargada</strong>. Ya existen en el sistema, pero <strong>no podrán utilizar el biométrico</strong> hasta que se les actualice la fotografía de forma manual.
            </td>
          </tr>
        </table>
      </td></tr>

      <tr><td class="px" style="padding:24px 36px 32px 36px;font-family:Arial,Helvetica,sans-serif;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;mso-line-height-rule:exactly;">
          <tr>
            ${headerCell('CÓDIGO')}
            ${headerCell('TIPO')}
          </tr>${rows}
        </table>
      </td></tr>

    </table>
  </td></tr>

  <tr><td class="px" style="padding:20px 8px 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;mso-line-height-rule:exactly;color:#6b6c68;">
    <p class="mut" style="margin:0;color:#6b6c68;">Este es un correo automático, por favor no responder.</p>
  </td></tr>

</table>

</td></tr>
</table>
</body>
</html>`;
};

/**
 * Shared HTML builder for Dalbo iyo Faa'iido branded emails.
 * All templates are inline-styled for maximum email-client compatibility.
 */

export const LOGO_URL = 'https://dalboiyofaido.com/dalbo-logo.png';
export const SITE_URL = 'https://dalboiyofaido.com';
export const SUPPORT_EMAIL = 'support@dalboiyofaido.com';

// Brand palette (hex equivalents of the app's CSS theme)
export const NAVY   = '#1B3972';  // hsl(221 60% 25%) — primary
export const AMBER  = '#F59207';  // hsl(38 92% 50%)  — accent
export const BG     = '#FAF9F7';  // warm off-white background
export const CARD   = '#FFFFFF';
export const TEXT   = '#1A2B45';  // dark navy foreground
export const MUTED  = '#6B7A99';  // muted text
export const BORDER = '#E5E0D8';  // subtle separator

/**
 * Wraps content in the shared email shell (header + footer).
 * `cta` is optional — pass an object to render a primary button.
 */
export function wrap(opts: {
  previewText: string;
  headline: string;
  body: string;
  cta?: { label: string; url: string };
  note?: string;
}): string {
  const ctaBlock = opts.cta
    ? `
      <tr>
        <td align="center" style="padding: 8px 0 32px;">
          <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${opts.cta.url}" style="height:52px;v-text-anchor:middle;width:260px;" arcsize="10%" strokecolor="${AMBER}" fillcolor="${AMBER}"><w:anchorlock/><center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${opts.cta.label}</center></v:roundrect><![endif]-->
          <!--[if !mso]><!-->
          <a href="${opts.cta.url}"
             style="display:inline-block;background:${AMBER};color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;letter-spacing:0.3px;text-decoration:none;padding:15px 40px;border-radius:8px;mso-hide:all;">
            ${opts.cta.label}
          </a>
          <!--<![endif]-->
        </td>
      </tr>`
    : '';

  const noteBlock = opts.note
    ? `
      <tr>
        <td style="padding: 0 0 24px; font-family: Arial, Helvetica, sans-serif; font-size: 13px; line-height: 1.6; color: ${MUTED}; border-top: 1px solid ${BORDER}; padding-top: 20px;">
          ${opts.note}
        </td>
      </tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="so" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <!--[if !mso]><!-->
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <!--<![endif]-->
  <title>${opts.headline}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; background-color: ${BG}; }
    a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${BG};font-family:Arial,Helvetica,sans-serif;">

  <!-- Preview text (hidden) -->
  <div style="display:none;font-size:1px;color:${BG};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${opts.previewText}&nbsp;&#8199;&#65279;&#847; &#8199;&#65279;&#847; &#8199;&#65279;&#847; &#8199;&#65279;&#847; &#8199;&#65279;&#847;</div>

  <!-- Outer wrapper -->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:${BG};">
    <tr>
      <td align="center" style="padding: 40px 16px 48px;">

        <!-- Email card -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="580" style="max-width:580px;width:100%;background-color:${CARD};border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header band -->
          <tr>
            <td align="center" style="background-color:${NAVY};padding:32px 40px 28px;">
              <a href="${SITE_URL}" style="text-decoration:none;">
                <img src="${LOGO_URL}" alt="Dalbo iyo Faa'iido" width="60" height="auto"
                     style="display:block;margin:0 auto;max-height:60px;width:auto;" />
              </a>
              <p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:rgba(255,255,255,0.55);">
                Dalbo iyo Faa'iido
              </p>
            </td>
          </tr>

          <!-- Amber accent stripe -->
          <tr>
            <td style="background:linear-gradient(90deg,${AMBER} 0%,#FFAD1F 100%);height:4px;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Body content -->
          <tr>
            <td style="padding: 40px 48px 16px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">

                <!-- Headline -->
                <tr>
                  <td style="padding-bottom: 20px;">
                    <h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:700;color:${TEXT};line-height:1.3;">
                      ${opts.headline}
                    </h1>
                  </td>
                </tr>

                <!-- Body text -->
                <tr>
                  <td style="padding-bottom: 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:${TEXT};">
                    ${opts.body}
                  </td>
                </tr>

                ${ctaBlock}
                ${noteBlock}

              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F2EFE9;padding:24px 48px;border-top:1px solid ${BORDER};">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${MUTED};line-height:1.6;">
                    <p style="margin:0 0 4px;">
                      © ${new Date().getFullYear()} Dalbo iyo Faa'iido. Xuquuqda oo dhan way xidantahay.
                    </p>
                    <p style="margin:0 0 4px;">
                      Xiriir: <a href="mailto:${SUPPORT_EMAIL}" style="color:${AMBER};text-decoration:none;">${SUPPORT_EMAIL}</a>
                    </p>
                    <p style="margin:0;">
                      <a href="${SITE_URL}" style="color:${MUTED};text-decoration:none;">dalboiyofaido.com</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        <!-- / Email card -->

      </td>
    </tr>
  </table>

</body>
</html>`;
}

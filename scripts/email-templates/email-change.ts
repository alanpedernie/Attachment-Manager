import { wrap } from './shared.js';

export const subject = "Xaqiiji Emailkaaga Cusub – Dalbo iyo Faa'iido";

export const html = wrap({
  previewText: "Xaqiiji ciwaanka emailkaaga cusub ee Dalbo iyo Faa'iido.",
  headline: "Xaqiiji Emailkaaga Cusub",
  body: `
    <p style="margin:0 0 16px;">Salaan,</p>
    <p style="margin:0 0 16px;">Waxaa la helay codsiga beddelka ciwaanka emailka ee xisaabkaaga <strong>Dalbo iyo Faa'iido</strong>.</p>
    <p style="margin:0 0 16px;">Si isbedelku dhaqan galo, fadlan xaqiiji emailkaaga cusub adigoo riixaya badhanka hoose:</p>
    <p style="margin:0;">Linkkan wuxuu shaqeynayaa muddo <strong>24 saacadood</strong> gudahood.</p>
  `,
  cta: {
    label: "Xaqiiji Emailka Cusub →",
    url: "{{ .ConfirmationURL }}",
  },
  note: `
    Haddii badhanka aanay shaqeynin, kopi linkkan oo ku dheji browser-kaaga:<br />
    <a href="{{ .ConfirmationURL }}" style="color:#1B3972;word-break:break-all;">{{ .ConfirmationURL }}</a><br /><br />
    <strong>Haddii aadan codsanin beddelka emailka,</strong> xiriir nala soo gaar si aan kuu aaminno:
    <a href="mailto:support@dalboiyofaido.com" style="color:#F59207;">support@dalboiyofaido.com</a>
  `,
});

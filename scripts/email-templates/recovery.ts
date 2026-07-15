import { wrap } from './shared.js';

export const subject = "Dib u Dejinta Furaha – Dalbo iyo Faa'iido";

export const html = wrap({
  previewText: "Codsi dib u dejinta password ayaa la helay. Riix si aad furaha cusub u sameyso.",
  headline: "Dib u Deji Furaha Sirta",
  body: `
    <p style="margin:0 0 16px;">Salaan,</p>
    <p style="margin:0 0 16px;">Waxaan helnay codsiga dib u dejinta furaha sirta ee xisaabkaaga <strong>Dalbo iyo Faa'iido</strong>.</p>
    <p style="margin:0 0 16px;">Riix badhanka hoose si aad furaha cusub u sameyso:</p>
    <p style="margin:0;">Linkkan wuxuu shaqeynayaa muddo <strong>saacad</strong> gudahood kaliya.</p>
  `,
  cta: {
    label: "Dib u Deji Furaha →",
    url: "{{ .ConfirmationURL }}",
  },
  note: `
    Haddii badhanka aanay shaqeynin, kopi linkkan oo ku dheji browser-kaaga:<br />
    <a href="{{ .ConfirmationURL }}" style="color:#1B3972;word-break:break-all;">{{ .ConfirmationURL }}</a><br /><br />
    <strong>Haddii aadan codsanin dib u dejinta,</strong> iska dhaafo emailgaan — xisaabkaagu waa ammaan.
    Wixii su'aal ah, nala soo xiriir: <a href="mailto:support@dalboiyofaido.com" style="color:#F59207;">support@dalboiyofaido.com</a>
  `,
});

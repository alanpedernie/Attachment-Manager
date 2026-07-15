import { wrap } from './shared.js';

export const subject = "Xiriirkaaga Gelitaanka – Dalbo iyo Faa'iido";

export const html = wrap({
  previewText: "Linkkaaga gaarka ah ee gelitaanka. Ma u baahna password — riix oo gal.",
  headline: "Xiriirkaaga Gelitaanka",
  body: `
    <p style="margin:0 0 16px;">Salaan,</p>
    <p style="margin:0 0 16px;">Waxaa la codsaday link gaara oo loogu talagalay in lagu galo xisaabkaaga <strong>Dalbo iyo Faa'iido</strong> adigoon isticmaalin password.</p>
    <p style="margin:0 0 16px;">Riix badhanka hoose si aad marka keliya u gasho:</p>
    <p style="margin:0;">Linkkan wuxuu shaqeynayaa <strong>hal mar</strong> kaliya muddo <strong>saacad</strong> gudahood.</p>
  `,
  cta: {
    label: "Gal Xisaabkaaga →",
    url: "{{ .ConfirmationURL }}",
  },
  note: `
    Haddii badhanka aanay shaqeynin, kopi linkkan oo ku dheji browser-kaaga:<br />
    <a href="{{ .ConfirmationURL }}" style="color:#1B3972;word-break:break-all;">{{ .ConfirmationURL }}</a><br /><br />
    <strong>Haddii aadan codsanin gelitaanka,</strong> iska dhaafo emailgaan — xisaabkaagu waa ammaan.
    Waxaad nala soo xidhiidhi kartaa: <a href="mailto:support@dalboiyofaido.com" style="color:#F59207;">support@dalboiyofaido.com</a>
  `,
});

import { wrap } from './shared.js';

export const subject = "Xaqiiji Xisaabkaaga – Dalbo iyo Faa'iido";

export const html = wrap({
  previewText: "Fadlan xaqiiji ciwaanka emailkaaga si aad u gasho Dalbo iyo Faa'iido.",
  headline: "Ku soo dhawow! Xaqiiji emailkaaga",
  body: `
    <p style="margin:0 0 16px;">Aad ayaad ugu mahadsantahay diiwaangelintaada <strong>Dalbo iyo Faa'iido</strong>.</p>
    <p style="margin:0 0 16px;">Si aad xisaabkaaga uga furtid oo aad dhamaan adeegyadeenna u hesho, fadlan riix badhanka hoose si aad emailkaaga u xaqiijiso.</p>
    <p style="margin:0;">Haddii aadan xisaab ku furin, fadlan iska dhaafo emailgaan.</p>
  `,
  cta: {
    label: "Xaqiiji Emailka →",
    url: "{{ .ConfirmationURL }}",
  },
  note: `
    Haddii badhanka aanay shaqeynin, kopi linkkan oo ku dheji browser-kaaga:<br />
    <a href="{{ .ConfirmationURL }}" style="color:#1B3972;word-break:break-all;">{{ .ConfirmationURL }}</a><br /><br />
    Linkkan wuxuu shaqeynayaa muddo <strong>24 saacadood</strong> gudahood kaliya.
  `,
});

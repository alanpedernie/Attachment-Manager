import { wrap } from './shared.js';

export const subject = "Waxaad Casuumantahay – Dalbo iyo Faa'iido";

export const html = wrap({
  previewText: "Waxaa kuu casuumay Dalbo iyo Faa'iido. Riix si aad xisaabkaaga u sameyso.",
  headline: "Casuumad — Ku biir Dalbo iyo Faa'iido",
  body: `
    <p style="margin:0 0 16px;">Salaan diiran,</p>
    <p style="margin:0 0 16px;">Waxaad casuumantahay inaad ku biirto <strong>Dalbo iyo Faa'iido</strong> — platform-ka ugu habboon ee iibka iyo alaabta ka keenista Shiinaha.</p>
    <p style="margin:0 0 16px;">Riix badhanka hoose si aad xisaabkaaga u sameyso oo aad adeegyada bilaash ah u hesho.</p>
    <p style="margin:0;">Casuumaddan waxay shaqeynaysaa muddo <strong>24 saacadood</strong> gudahood.</p>
  `,
  cta: {
    label: "Aqbal Casuumadda →",
    url: "{{ .ConfirmationURL }}",
  },
  note: `
    Haddii badhanka aanay shaqeynin, kopi linkkan oo ku dheji browser-kaaga:<br />
    <a href="{{ .ConfirmationURL }}" style="color:#1B3972;word-break:break-all;">{{ .ConfirmationURL }}</a><br /><br />
    Haddii aadan casuumad weydiin, fadlan xiriir nagu soo gaar:
    <a href="mailto:support@dalboiyofaido.com" style="color:#F59207;">support@dalboiyofaido.com</a>
  `,
});

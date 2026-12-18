import { el } from '../dom.js';
import { venueArtwork } from '../artwork.js';

const fish = `<g transform="translate(270 158) rotate(-10)">
  <path d="M-15-20q4-18 13-12l11 8-11 9" fill="#d96d2f"/>
  <path d="M26-3q6-16 22-15l-4 12 7 11q-14 7-26-3" fill="#ee9438"/>
  <path d="M-36-2C-36-27 8-40 29-4Q14 21-26 11q-9-4-10-13" fill="#ffa63e"/>
  <path d="M-35-1q24 0 53 8-35 17-51 0z" fill="#fff0bc"/>
  <circle cx="-21" cy="-12" r="4.7" fill="#fff8e5"/><circle cx="-22" cy="-12" r="2.5" fill="#183936"/>
  <ellipse cx="-12" cy="-5" rx="5" ry="2.8" fill="#ef7751"/>
  <path d="M-34-6q4 5 9 1" stroke="#713624" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M-2-5q7-8 14-2-4 12-14 2" fill="#db7026"/><path d="M-12-20q7-4 14-1" stroke="#ffd877" stroke-width="3" stroke-linecap="round"/>
</g>`;

const paintings = {
  bridge: `<path d="M0 0h360v200H0z" fill="var(--fj-sky)"/>
    <circle cx="231" cy="43" r="27" fill="#ffe6a1"/><circle cx="231" cy="43" r="22" fill="#ffcf70"/>
    <path d="M140 37q9-8 19-5 11-19 29-4 13-3 14 5l15 4zM251 54q9-9 22-7 10-15 25-2l14 9z" fill="#fffbe3" opacity=".7"/>
    <path d="M0 87 85 47 164 71 199 49 242 75 307 44 360 65v69H0" fill="#69a59e" opacity=".5"/>
    <path d="M0 81q99-41 151-15t78 20q77-25 131-23v71H0" fill="#44897e" opacity=".7"/>
    <g fill="#236859"><path d="M295 98q-13-16 2-28-4-17 12-19-4-15 12-20 8-9 19-3 10-27 20-25v108z"/>
      <circle cx="137" cy="85" r="23"/><circle cx="180" cy="97" r="20"/></g>
    <g fill="#87b87c"><circle cx="330" cy="40" r="8"/><circle cx="343" cy="33" r="13"/><circle cx="359" cy="21" r="14"/></g>
    <path d="M0 118h360v82H0" fill="var(--fj-river)"/>
    <path d="M112 134Q159 94 201 86T360 56v77h-53c-7-71-100-46-103 4z" fill="#234e46"/>
    <path d="M103 128Q172 73 360 58v66h-40c-7-68-107-54-113 4z" fill="var(--fj-stone)"/>
    <path d="M122 105Q225 63 360 55" fill="none" stroke="#86684c" stroke-width="6"/>
    <g stroke="#927359" fill="none" stroke-width="3.7" stroke-linecap="round">
      <path d="M115 94Q241 44 360 43M143 80v18m26-27v19m28-29v21m31-26v20m30-25v18m32-22v18m33-21v16m31-19v16"/>
      <path d="M155 108h18m153-14h14m-145 4h9m136 13h13" opacity=".65"/>
    </g>
    <path d="M212 127Q223 85 259 88t45 40" fill="none" stroke="#827854" stroke-width="6"/>
    <path d="M312 135q20-26 48-23v47zM122 139q30-29 82-9l-16 14" fill="#347464"/>
    <path d="M175 151h30m-16 19h26m-39 14h17m29-47h19m49-2h13m-10 52h26m-75-5h21M278 146h51" stroke="#e0f4d1" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".8"/>
    ${fish}
    <path d="M207 169q18-5 32-2t32 0 22 0 27 5q-18-2-40 4t-73-7" fill="var(--fj-river)"/>
    <path d="M222 167q34 6 61 1m15-3 15 2m-63 10h23" fill="none" stroke="#e8f4d5" stroke-width="2.6" stroke-linecap="round"/>
    <g fill="none" stroke="#f3ffe5" stroke-width="1.8"><circle cx="222" cy="148" r="3.8"/><circle cx="229" cy="137" r="2.1"/></g>
    <path d="M360 200h-84q15-12 39-12-13-8-16-17 14 2 23 12-4-18 0-29 6 7 11 22 4-24 16-32l-2 32 13-11" fill="#277968"/>
    <path d="M360 200h-44q18-16 21-33l2 22q12-17 21-17" fill="#679e64"/>
    <path d="M176 16q5-1 9 4 2-6 8-7M200 26q4-1 6 2l5-5" stroke="#427b6e" fill="none" stroke-linecap="round" stroke-width="1.7"/>`,
  museum: `<path d="M0 0h360v200H0z" fill="var(--fj-sand)"/>
    <circle cx="183" cy="50" r="37" fill="#fff2bd"/>
    <path d="M0 135Q100 70 175 97t185-45v148H0" fill="#afac77"/>
    <path d="M85 164V72l130-53 130 53v92" fill="#b16b43"/>
    <path d="M80 71 215 13 350 71z" fill="#fdecbd"/><path d="M112 61 215 24 320 61z" fill="#ca8250"/>
    <path d="M96 81h241v77H96z" fill="#844933"/><circle cx="215" cy="47" r="10" fill="#ffe1a3"/>
    <path d="M207 158v-42a17 17 0 0 1 34 0v42" fill="#433c32"/>
    <path d="M106 85v73m39-73v73m39-73v73m73-73v73m39-73v73m31-73v73" stroke="#ffdfa6" stroke-width="18"/>
    <path d="M93 86h246m-246 70h246m-258 12h270" stroke="#ffebbd" stroke-width="7"/>
    <path d="M0 200v-92q60-8 66 17 3-32 29-38 30-2 33 31 22 3 21 32 41-2 40 38l-4 12M360 200v-98q-44-2-44 37-23 1-21 21-37 0-46 40" fill="#426e54"/>
    <g fill="#dda545"><circle cx="346" cy="101" r="21"/><circle cx="324" cy="115" r="15"/><circle cx="135" cy="153" r="24"/><circle cx="107" cy="133" r="25"/></g>`,
  boat: `<path d="M0 0h360v200H0z" fill="#224561"/><circle cx="236" cy="46" r="27" fill="#ffe1a0"/>
    <path d="M0 91 84 27 156 85 188 56 223 90 299 32 360 77v88H0" fill="#497688"/>
    <path d="M0 84q112-43 177 10Q267 42 360 74v126H0" fill="#173949"/>
    <path d="M0 115q120 9 206-9t154 8v86H0" fill="#377988"/>
    <path d="M101 148h148l-42 19h-68z" fill="#f7c78f"/><path d="M106 148l72-30 29 49z" fill="#fff1c9"/>
    <path d="M142 136l28-53 39 57z" fill="#ffad54"/><path d="M174 93l35 47 32-70z" fill="#ffdd8d"/>
    <path d="M151 181h60m-95-6h16m79-22h56m-188-22h34m81 61h23" stroke="#f6d294" stroke-width="4" stroke-linecap="round"/>
    <g fill="#ffd073"><circle cx="90" cy="59" r="5"/><circle cx="150" cy="35" r="4"/><circle cx="271" cy="92" r="6"/><circle cx="192" cy="56" r="3"/></g>`,
  snow: `<path d="M0 0h360v200H0z" fill="#aac2d6"/><path d="M0 140 110 45 160 85 226 24 320 79 360 63v137H0" fill="#e3eaf2"/>
    <path d="M0 115q95-12 184 23 74-44 176-31v93H0" fill="#f9f7ea"/>
    <path d="M137 155V88l54-38 55 38v67" fill="#995b43"/><path d="M119 100l72-62 74 62" fill="none" stroke="#fff8ee" stroke-width="16" stroke-linejoin="round"/>
    <path d="M158 98h23v29h-23zm47-4h21v59h-21z" fill="#ffd17b"/>
    <path d="M70 149l42-86 35 86zm152 13 41-96 42 96z" fill="#366568"/>
    <path d="M0 166q118-29 178-9t182 5v38H0" fill="#d2e0eb"/>`,
};

export function journalLogo() {
  return el('span', { class: 'fj-logo', 'aria-hidden': 'true', html: `<svg viewBox="0 0 44 36">
    <path d="M14 12Q17 3 26 5l-1 6" fill="#e99a44"/><path d="M13 14C23 4 38 10 40 20 37 32 17 31 12 23L2 29l3-10-3-10z" fill="currentColor"/>
    <path d="M10 20q9 11 25 4-13 10-25-4" fill="var(--fun-ui-surface)"/><circle cx="31" cy="17" r="2" fill="var(--fun-ui-surface)"/>
    <path d="M22 18q-10-1-6 5 3 1 6-5" fill="#f5bb68"/><circle cx="37" cy="5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>` });
}

export function postcardArt({ placeId, placeName, title } = {}) {
  const theme = /雪/.test(title) ? 'snow' : /浮灯|纸船/.test(title) ? 'boat'
    : placeId === 'museum' || placeName === '博物馆' ? 'museum'
      : placeId === 'riverside' || placeName === '江边' || /桥底下的回声/.test(title) ? 'bridge'
        : typeof placeId !== 'string' || !placeId || placeId.startsWith('user-') ? 'boat' : 'venue';
  const align = theme === 'bridge' ? 'xMaxYMax' : 'xMidYMid';
  const html = theme === 'venue' ? venueArtwork(placeId)
    : `<svg viewBox="0 0 360 200" preserveAspectRatio="${align} slice">${paintings[theme]}</svg>`;
  return el('span', { class: `fj-art fj-${theme}`, 'aria-hidden': 'true', html });
}

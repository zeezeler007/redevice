// Neutral placeholder "photos": flat phone silhouettes as SVG data URIs.
// Used by the seed data and as a fallback when a listing has no photos.

const BODY_COLOURS = {
  Black: '#2b2b2e',
  White: '#f3f3ef',
  Silver: '#d7d8db',
  Gold: '#e6d2a8',
  Blue: '#5f7fa2',
  Green: '#6d8c72',
  Purple: '#9a8bb3',
  Red: '#b5493c',
  Graphite: '#4a4a4f',
  Titanium: '#8f8b84',
}

const BG = '#ECECE8'
const lens = (x, y, r = 11) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#1b1b1d" stroke="#5c5c60" stroke-width="2"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 4}" fill="#fff" opacity=".25"/>`

function front(brand, body, cracked) {
  const notch =
    brand === 'apple'
      ? '<rect x="181" y="61" width="38" height="11" rx="5.5" fill="#000"/>'
      : '<circle cx="200" cy="66" r="5" fill="#000"/>'
  const cracks = cracked
    ? `<g stroke="#fff" stroke-width="1.6" fill="none" opacity=".75" stroke-linecap="round">
        <path d="M232 128 L205 160 L214 196 L190 238 L198 290"/>
        <path d="M205 160 L168 172 L150 150"/>
        <path d="M214 196 L252 214 L262 252"/>
        <path d="M190 238 L158 246"/>
        <path d="M232 128 L262 110"/>
      </g>`
    : ''
  return `
    <rect x="125" y="45" width="150" height="300" rx="27" fill="${body}" stroke="#00000022"/>
    <rect x="131" y="51" width="138" height="288" rx="22" fill="#141416"/>
    <path d="M131 140 L269 70 L269 110 L131 200 Z" fill="#fff" opacity=".05"/>
    ${notch}${cracks}`
}

function back(brand, body) {
  let camera
  switch (brand) {
    case 'apple':
      camera = `<rect x="137" y="57" width="64" height="64" rx="17" fill="#000" opacity=".16"/>${lens(155, 76)}${lens(155, 103)}${lens(182, 89)}`
      break
    case 'samsung':
      camera = `${lens(152, 78)}${lens(152, 106)}${lens(152, 134)}`
      break
    case 'google':
      camera = `<rect x="125" y="78" width="150" height="34" fill="#1d1d20"/>${lens(172, 95, 10)}${lens(200, 95, 10)}`
      break
    default:
      camera = `<circle cx="168" cy="96" r="34" fill="#000" opacity=".18"/>${lens(158, 84)}${lens(180, 106)}${lens(158, 108, 7)}`
  }
  return `
    <rect x="125" y="45" width="150" height="300" rx="27" fill="${body}" stroke="#00000022"/>
    <path d="M125 230 L275 120 L275 160 L125 280 Z" fill="#fff" opacity=".07"/>
    ${camera}
    <circle cx="200" cy="225" r="9" fill="#000" opacity=".08"/>`
}

const CRACKS = (ox, oy) => `<g stroke="#fff" stroke-width="1.6" fill="none" opacity=".75" stroke-linecap="round" transform="translate(${ox} ${oy})">
  <path d="M60 10 L40 40 L50 70 L30 100"/><path d="M40 40 L10 52"/><path d="M50 70 L85 82"/></g>`

function tablet(view, body, cracked) {
  if (view === 'back') {
    return `<rect x="100" y="50" width="200" height="290" rx="20" fill="${body}" stroke="#00000022"/>
      ${lens(132, 82, 10)}<circle cx="200" cy="195" r="10" fill="#000" opacity=".08"/>`
  }
  return `<rect x="100" y="50" width="200" height="290" rx="20" fill="${body}" stroke="#00000022"/>
    <rect x="110" y="60" width="180" height="270" rx="12" fill="#141416"/>
    <path d="M110 150 L290 90 L290 130 L110 210 Z" fill="#fff" opacity=".05"/>
    <circle cx="200" cy="55" r="2.5" fill="#000"/>${cracked ? CRACKS(150, 150) : ''}`
}

function laptop(view, body, cracked) {
  if (view === 'back') {
    return `<rect x="70" y="110" width="260" height="170" rx="14" fill="${body}" stroke="#00000022"/>
      <circle cx="200" cy="195" r="14" fill="#000" opacity=".1"/>`
  }
  return `<rect x="80" y="90" width="240" height="165" rx="10" fill="${body}" stroke="#00000022"/>
    <rect x="90" y="100" width="220" height="145" rx="4" fill="#141416"/>
    <path d="M90 170 L310 110 L310 140 L90 210 Z" fill="#fff" opacity=".05"/>
    <path d="M50 260 L350 260 L330 288 L70 288 Z" fill="${body}" stroke="#00000022"/>
    <rect x="175" y="262" width="50" height="6" rx="3" fill="#000" opacity=".12"/>${cracked ? CRACKS(150, 110) : ''}`
}

/**
 * @param {{ brand?: string, colour?: string, view?: 'front'|'back'|'angle', cracked?: boolean, type?: 'phone'|'tablet'|'laptop' }} opts
 */
export function deviceArt({ brand = '', colour = 'Black', view = 'front', cracked = false, type = 'phone' } = {}) {
  const body = BODY_COLOURS[colour] || BODY_COLOURS.Black
  const inner =
    type === 'tablet'
      ? tablet(view, body, cracked)
      : type === 'laptop'
        ? laptop(view, body, cracked)
        : view === 'back'
          ? back(brand, body)
          : front(brand, body, cracked)
  const transform = view === 'angle' ? 'rotate(-12 200 200)' : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${BG}"/><ellipse cx="200" cy="362" rx="92" ry="9" fill="#000" opacity=".07"/><g transform="${transform}">${inner}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, ' '))}`
}

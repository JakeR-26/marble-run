/** Wordmark: the letters roll down a two-storey marble run. Text uses the embedded display face. */
const RUN = 'M22 170C120 176 180 158 270 172S440 206 520 198a77 77 0 0 1 0 154C430 360 330 372 176 366';
const road = (c: string, w: number, dy = 0) => `<path d="${RUN}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" transform="translate(0 ${dy})"/>`;
const letters = (attrs: string, dx = 0, dy = 0) => `<g transform="translate(${dx} ${dy})" ${attrs}><text x="40 146 231 315 396 458" y="154 151 147 149 160 170" rotate="-4 3 -5 6 5 3">MARBLE</text><text x="262 348 434" y="348 353 346" rotate="-5 4 -4">RUN</text></g>`;
const ball = (x: number, y: number, r: number, c: string, d: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/><circle cx="${x - r * 0.08}" cy="${y - r * 0.1}" r="${r * 0.88}" fill="${c}"/><ellipse cx="${x - r * 0.36}" cy="${y - r * 0.46}" rx="${r * 0.26}" ry="${r * 0.15}" transform="rotate(-35 ${x - r * 0.36} ${y - r * 0.46})" fill="#fff"/>`;
export const LOGO = `<svg class="logo" viewBox="6 24 612 384" role="img" aria-label="Marble Run">
${[90, 300, 470].map((x) => `<path d="M${x} 190V396" stroke="#8f1a14" stroke-width="16" stroke-linecap="round"/>`).join('')}
${road('#0b3a86', 40, 9)}${road('#1f6fe0', 40)}${road('#0f52b5', 20, 1)}
${letters('fill="#7d1410" stroke="#7d1410" stroke-width="20" stroke-linejoin="round"', 0, 8)}${letters('fill="#7d1410" stroke="#7d1410" stroke-width="16" stroke-linejoin="round"')}${letters('fill="#ffc61a"')}
${ball(564, 178, 23, '#35b45c', '#17733a')}${ball(222, 342, 21, '#ffffff', '#b9c4d6')}${ball(172, 341, 24, '#ff8a1f', '#b9530a')}</svg>`;

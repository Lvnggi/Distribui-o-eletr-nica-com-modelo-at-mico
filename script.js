/* =============================================
   SIMULADOR QUÂNTICO — SCRIPT.JS
   Lógica traduzida do Python (gem-atomo.py)
   ============================================= */

// ── 1. DIAGRAMA DE LINUS PAULING (Aufbau) ──────────────────────────────────
// Tradução fiel da lista pauling_order do Python.
// Cada item: [subnivel, capacidade_max, camada_principal]
const PAULING_ORDER = [
  ['1s',  2,  'K'],
  ['2s',  2,  'L'],
  ['2p',  6,  'L'],
  ['3s',  2,  'M'],
  ['3p',  6,  'M'],
  ['4s',  2,  'N'],
  ['3d', 10,  'M'],
  ['4p',  6,  'N'],
  ['5s',  2,  'O'],
  ['4d', 10,  'N'],
  ['5p',  6,  'O'],
  ['6s',  2,  'P'],
  ['4f', 14,  'N'],
  ['5d', 10,  'O'],
  ['6p',  6,  'P'],
  ['7s',  2,  'Q'],
  ['5f', 14,  'O'],
  ['6d', 10,  'P'],
  ['7p',  6,  'Q'],
];

const LAYER_NAMES  = ['K','L','M','N','O','P','Q'];
const MAX_PER_LAYER = { K:2, L:8, M:18, N:32, O:32, P:18, Q:8 };

// Cores por camada para o SVG
const LAYER_COLORS = {
  K: '#22d3ee', // cyan
  L: '#a78bfa', // purple-light
  M: '#34d399', // green
  N: '#f472b6', // pink
  O: '#fbbf24', // yellow
  P: '#fb923c', // orange
  Q: '#f87171', // red-light
};

// ── 2. CÁLCULO (Tradução do loop Python) ──────────────────────────────────
function calcDistribution(totalElectrons) {
  const camadas = { K:0, L:0, M:0, N:0, O:0, P:0, Q:0 };
  const config  = [];
  let restantes  = totalElectrons;

  for (const [subnivel, maxEl, camada] of PAULING_ORDER) {
    if (restantes <= 0) break;
    const fill = Math.min(restantes, maxEl);
    config.push({ subnivel, fill, type: subnivel[1] }); // type = s/p/d/f
    camadas[camada] += fill;
    restantes -= fill;
  }

  // Camada de valência = última camada com elétrons
  let camadaValencia = '';
  let eletronsValencia = 0;
  for (const c of LAYER_NAMES) {
    if (camadas[c] > 0) {
      camadaValencia   = c;
      eletronsValencia = camadas[c];
    }
  }

  return { camadas, config, camadaValencia, eletronsValencia };
}

// ── 3. HELPERS ──────────────────────────────────────────────────────────────
function setEl(n) {
  document.getElementById('electronInput').value = n;
  calculate();
}

function showError(msg) {
  const el = document.getElementById('errorMsg');
  el.innerHTML = `⚠️ ${msg}`;
  el.classList.remove('hidden');
}

function clearError() {
  document.getElementById('errorMsg').classList.add('hidden');
}

// Keyboard submit
document.addEventListener('DOMContentLoaded', () => {
  generateStars();
  document.getElementById('electronInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') calculate();
  });
});

// ── 4. MAIN CALCULATE FUNCTION ─────────────────────────────────────────────
function calculate() {
  clearError();

  const raw   = document.getElementById('electronInput').value.trim();
  const n     = parseInt(raw, 10);
  const valid = !isNaN(n) && String(n) === raw && Number.isInteger(n);

  if (!valid || raw === '') {
    showError('O universo é quantizado! Insira um número inteiro válido.');
    hideResults();
    return;
  }
  if (n < 1) {
    showError('Anomalia detectada: Um átomo não pode ter menos que 1 elétron.');
    hideResults();
    return;
  }
  if (n > 118) {
    showError('Aviso de sobrecarga! O elemento mais pesado é o Oganessônio (Z=118). Insira um número até 118.');
    hideResults();
    return;
  }

  const { camadas, config, camadaValencia, eletronsValencia } = calcDistribution(n);

  renderValence(camadaValencia, eletronsValencia);
  renderLayers(camadas, camadaValencia);
  renderConfig(config);
  renderAtom(camadas, camadaValencia, n);
  renderAtom3D(camadas, camadaValencia, n);

  showResults();
}

// ── Tab switching ──
function switchVisTab(tab) {
  document.getElementById('tab2d').classList.toggle('active', tab === '2d');
  document.getElementById('tab3d').classList.toggle('active', tab === '3d');
  document.getElementById('panel2d').classList.toggle('active', tab === '2d');
  document.getElementById('panel3d').classList.toggle('active', tab === '3d');

  // Resize Three.js renderer when 3D tab becomes visible
  if (tab === '3d' && typeof resizeRenderer3D === 'function') {
    setTimeout(resizeRenderer3D, 50);
  }
}

function showResults() {
  const r = document.getElementById('results');
  r.classList.remove('hidden');
  r.classList.add('visible');
  document.getElementById('atomLegend').classList.remove('hidden');
  document.getElementById('atomLegend3d').classList.remove('hidden');
}

function hideResults() {
  document.getElementById('results').classList.add('hidden');
  document.getElementById('atomLegend').classList.add('hidden');
  document.getElementById('atomLegend3d').classList.add('hidden');
}

// ── 5. RENDER: VALENCE ─────────────────────────────────────────────────────
function renderValence(layer, count) {
  document.getElementById('valenceLayer').textContent = `Camada ${layer}`;
  document.getElementById('valenceCount').textContent  = count;
}

// ── 6. RENDER: LAYERS LIST ──────────────────────────────────────────────────
function renderLayers(camadas, valenceLayer) {
  const list = document.getElementById('layersList');
  list.innerHTML = '';

  // Max electrons per layer (for bar width)
  const activeLayers = LAYER_NAMES.filter(c => camadas[c] > 0);
  const maxEl = Math.max(...activeLayers.map(c => camadas[c]));

  activeLayers.forEach((c, i) => {
    const count  = camadas[c];
    const pct    = Math.round((count / MAX_PER_LAYER[c]) * 100);
    const barPct = Math.round((count / maxEl) * 100);
    const isVal  = c === valenceLayer;
    const color  = LAYER_COLORS[c];

    const row = document.createElement('div');
    row.className = `layer-row${isVal ? ' is-valence' : ''}`;
    row.style.animationDelay = `${i * 60}ms`;
    row.innerHTML = `
      <span class="layer-name" style="color:${color}">${c}</span>
      <div class="layer-bar-wrap">
        <div class="layer-bar" style="width:${barPct}%;background:linear-gradient(90deg,${color}aa,${color})"></div>
      </div>
      <span class="layer-electrons" style="color:${color}">${count}</span>
      ${isVal ? '<span class="layer-valence-tag">Valência</span>' : ''}
    `;
    list.appendChild(row);
  });
}

// ── 7. RENDER: SUBLEVEL CHIPS ───────────────────────────────────────────────
function renderConfig(config) {
  const display = document.getElementById('configDisplay');
  display.innerHTML = '';

  config.forEach(({ subnivel, fill, type }, i) => {
    const chip = document.createElement('span');
    chip.className = `subnivel-chip chip-${type}`;
    chip.style.animationDelay = `${i * 40}ms`;

    // Format exponent as superscript
    chip.innerHTML = `${subnivel}<sup>${fill}</sup>`;
    display.appendChild(chip);
  });
}

// ── 8. RENDER: SVG ATOM (Bohr Model) ───────────────────────────────────────
function renderAtom(camadas, valenceLayer, totalEl) {
  const svg    = document.getElementById('atomSvg');
  const CX     = 250, CY = 250; // center
  svg.innerHTML = ''; // clear

  // ── Defs ──
  const defs = svgEl('defs');

  // Nucleus gradient
  const nucGrad = svgEl('radialGradient', { id:'nucGrad', cx:'50%', cy:'50%', r:'50%' });
  nucGrad.appendChild(svgStop('0%',   '#ffffff', 1));
  nucGrad.appendChild(svgStop('45%',  '#c4b5fd', 1));
  nucGrad.appendChild(svgStop('100%', '#6d28d9', 1));
  defs.appendChild(nucGrad);

  // Glow filter
  const glowFilt = makeGlowFilter('atomGlow', 3.5);
  defs.appendChild(glowFilt);

  const eGlowFilt = makeGlowFilter('eGlow', 2.5);
  defs.appendChild(eGlowFilt);

  const orbitGlowFilt = makeGlowFilter('orbitGlow', 1.2);
  defs.appendChild(orbitGlowFilt);

  svg.appendChild(defs);

  // ── Active layers ──
  const activeLayers = LAYER_NAMES.filter(c => camadas[c] > 0);
  const numOrbits    = activeLayers.length;

  // Radius allocation: nucleus + evenly-spaced rings
  const nucR       = clamp(20, 14, 30); // nucleus radius
  const outerLimit = 220;               // max orbit radius
  const spacing    = numOrbits === 1
    ? 0
    : (outerLimit - nucR - 30) / (numOrbits - 1);

  const orbitRadii = activeLayers.map((_, i) => nucR + 38 + i * spacing);

  // Background glow behind nucleus
  const bgCircle = svgEl('circle', {
    cx: CX, cy: CY, r: nucR + 12,
    fill: 'rgba(139,92,246,0.12)',
  });
  svg.appendChild(bgCircle);

  // ── Draw each orbit + electrons ──
  activeLayers.forEach((layer, idx) => {
    const r        = orbitRadii[idx];
    const count    = camadas[layer];
    const color    = LAYER_COLORS[layer];
    const isValence = layer === valenceLayer;
    const dur      = 10 + idx * 4; // seconds per revolution

    // Orbit ring
    const orbit = svgEl('circle', {
      cx: CX, cy: CY, r,
      fill: 'none',
      stroke: isValence ? color : color + '55',
      'stroke-width': isValence ? 1.5 : 1,
      filter: 'url(#orbitGlow)',
      'stroke-dasharray': isValence ? 'none' : '4 3',
    });

    // Rotating group (for animation)
    const group = svgEl('g', {});
    group.style.transformOrigin = `${CX}px ${CY}px`;

    // Alternate CW/CCW
    const animClass = idx % 2 === 0 ? 'orbit-anim-cw' : 'orbit-anim-ccw';
    group.classList.add(animClass);
    group.style.setProperty('--dur', `${dur}s`);

    // ── Electrons ──
    const angleStep = (2 * Math.PI) / count;
    const startAngle = -Math.PI / 2; // start at top

    for (let e = 0; e < count; e++) {
      const angle = startAngle + e * angleStep;
      const ex    = CX + r * Math.cos(angle);
      const ey    = CY + r * Math.sin(angle);

      // Glow halo
      const halo = svgEl('circle', {
        cx: ex, cy: ey, r: 9,
        fill: color,
        opacity: 0.18,
      });

      // Electron dot
      const dot = svgEl('circle', {
        cx: ex, cy: ey, r: 4.5,
        fill: isValence ? '#ffffff' : color,
        filter: 'url(#eGlow)',
        opacity: 1,
      });
      // Pulse animation
      dot.innerHTML = `<animate attributeName="r" values="4.5;6;4.5" dur="${1.5 + e * 0.3}s" repeatCount="indefinite"/>
                       <animate attributeName="opacity" values="1;0.65;1" dur="${1.5 + e * 0.3}s" repeatCount="indefinite"/>`;

      group.appendChild(halo);
      group.appendChild(dot);
    }

    svg.appendChild(orbit);
    svg.appendChild(group);

    // Layer label (outside orbit)
    const labelAngle  = -Math.PI / 2 - 0.15;
    const labelR      = r + 12;
    const lx          = CX + labelR * Math.cos(labelAngle);
    const ly          = CY + labelR * Math.sin(labelAngle);

    const label = svgEl('text', {
      x: lx, y: ly,
      fill: color,
      'font-family': 'Orbitron, monospace',
      'font-size': '11',
      'font-weight': '700',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      opacity: 0.9,
    });
    label.textContent = layer;
    svg.appendChild(label);
  });

  // ── Nucleus ──
  const nucGlowCircle = svgEl('circle', {
    cx: CX, cy: CY, r: nucR + 8,
    fill: 'url(#nucGrad)',
    opacity: 0.25,
    filter: 'url(#atomGlow)',
  });
  svg.appendChild(nucGlowCircle);

  const nucleus = svgEl('circle', {
    cx: CX, cy: CY, r: nucR,
    fill: 'url(#nucGrad)',
    filter: 'url(#atomGlow)',
  });
  svg.appendChild(nucleus);

  // Nucleus label: electron count
  const nucLabel = svgEl('text', {
    x: CX, y: CY + 1,
    fill: 'white',
    'font-family': 'Orbitron, monospace',
    'font-size': clamp(totalEl < 10 ? 13 : 11, 9, 14),
    'font-weight': '900',
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
  });
  nucLabel.textContent = `Z=${totalEl}`;
  svg.appendChild(nucLabel);
}

// ── 9. SVG HELPERS ──────────────────────────────────────────────────────────
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function svgStop(offset, color, opacity) {
  const s = svgEl('stop', { offset, 'stop-color': color, 'stop-opacity': opacity });
  return s;
}

function makeGlowFilter(id, blur) {
  const filt = svgEl('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' });
  const blur1 = svgEl('feGaussianBlur', { stdDeviation: blur, result: 'coloredBlur' });
  const merge = svgEl('feMerge');
  const mn1   = svgEl('feMergeNode', { in: 'coloredBlur' });
  const mn2   = svgEl('feMergeNode', { in: 'SourceGraphic' });
  merge.appendChild(mn1);
  merge.appendChild(mn2);
  filt.appendChild(blur1);
  filt.appendChild(merge);
  return filt;
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

// ── 10. STARFIELD GENERATOR ──────────────────────────────────────────────────
function generateStars() {
  const container = document.getElementById('stars');
  const count = 180;
  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    star.className = 'star';
    const size = Math.random() * 2.2 + 0.5;
    const x    = Math.random() * 100;
    const y    = Math.random() * 100;
    const dur  = (Math.random() * 4 + 2).toFixed(1);
    const delay = (Math.random() * 5).toFixed(1);
    const minOp = (Math.random() * 0.1 + 0.05).toFixed(2);
    const maxOp = (Math.random() * 0.6 + 0.3).toFixed(2);
    star.style.cssText = `
      width:${size}px; height:${size}px;
      left:${x}%; top:${y}%;
      --dur:${dur}s; --delay:${delay}s;
      --min-op:${minOp}; --max-op:${maxOp};
      opacity:${minOp};
    `;
    container.appendChild(star);
  }
}

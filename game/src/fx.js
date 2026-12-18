// Visual effects: the lantern-lit harbour backdrop, floating combat
// numbers, turn banners and spark bursts. Everything is drawn locally;
// the game loads no image, font or sound from anywhere.

const layer = () => document.getElementById('fx-layer');

export function floatText(x, y, text, colour = '#ffd97a', size = 30) {
  const el = document.createElement('div');
  el.className = 'float-text';
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.color = colour;
  el.style.fontSize = `${size}px`;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function floatAtElement(el, text, colour, size) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  floatText(r.left + r.width / 2, r.top + r.height / 2, text, colour, size);
}

export function bigBanner(text, colour) {
  const el = document.createElement('div');
  el.className = 'big-banner';
  el.textContent = text;
  if (colour) el.style.color = colour;
  layer().appendChild(el);
  setTimeout(() => el.remove(), 1550);
}

export function sparkBurst(x, y, colour = '#ffd97a', count = 16) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'spark';
    const size = 3 + Math.random() * 6;
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.background = colour;
    el.style.boxShadow = `0 0 10px ${colour}`;
    layer().appendChild(el);
    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 110;
    el.animate([
      { transform: 'translate(-50%,-50%)', opacity: 1 },
      { transform: `translate(${Math.cos(angle) * dist - 50}%, ${Math.sin(angle) * dist - 50}%)`, opacity: 0 },
    ], { duration: 550 + Math.random() * 450, easing: 'cubic-bezier(.2,.8,.4,1)' })
      .onfinish = () => el.remove();
  }
}

export function burstAtElement(el, colour, count) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  sparkBurst(r.left + r.width / 2, r.top + r.height / 2, colour, count);
}

// The backdrop: a night harbour, nine lanterns on posts, stars, and a
// slow tide of light across the water. Painted once per resize, then
// gently re-lit by a requestAnimationFrame shimmer.
export function paintBackdrop() {
  const canvas = document.getElementById('backdrop');
  const ctx = canvas.getContext('2d');
  let lanterns = [];
  let stars = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const rng = mulberry(987654);
    stars = Array.from({ length: 170 }, () => ({
      x: rng() * canvas.width, y: rng() * canvas.height * 0.55,
      r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2,
    }));
    lanterns = Array.from({ length: 9 }, (_, i) => ({
      x: (i + 0.5) * (canvas.width / 9) + (rng() - 0.5) * 30,
      y: canvas.height * (0.60 + (i % 3) * 0.055),
      s: 0.75 + (i % 3) * 0.28, phase: rng() * Math.PI * 2,
    }));
  }

  function mulberry(seed) {
    let s = seed;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function frame(now) {
    const w = canvas.width, h = canvas.height;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#050d1a');
    sky.addColorStop(0.52, '#0a2138');
    sky.addColorStop(0.62, '#0d2f45');
    sky.addColorStop(1, '#04101e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Moon with a halo, top right.
    const mx = w * 0.86, my = h * 0.14;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 150);
    halo.addColorStop(0, 'rgba(255,240,200,0.5)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 160, my - 160, 320, 320);
    ctx.fillStyle = '#f7ecc8';
    ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a2138';
    ctx.beginPath(); ctx.arc(mx + 15, my - 7, 29, 0, Math.PI * 2); ctx.fill();

    for (const star of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(now / 900 + star.tw));
      ctx.fillStyle = `rgba(230,242,255,${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
    }

    // Distant rooftops and masts along the horizon.
    ctx.fillStyle = '#07182a';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    const rng = mulberry(4242);
    let x = 0;
    while (x < w) {
      const bw = 46 + rng() * 90;
      const bh = h * (0.05 + rng() * 0.075);
      ctx.lineTo(x, h * 0.62 - bh);
      ctx.lineTo(x + bw * 0.5, h * 0.62 - bh - 16 - rng() * 20);
      ctx.lineTo(x + bw, h * 0.62 - bh);
      x += bw;
    }
    ctx.lineTo(w, h * 0.62);
    ctx.closePath(); ctx.fill();

    // Water sheen.
    for (let i = 0; i < 46; i++) {
      const y = h * 0.64 + (i / 46) * h * 0.34;
      const len = 30 + ((i * 137) % 160);
      const sx = ((i * 331 + Math.sin(now / 1600 + i) * 22) % (w + 200)) - 100;
      ctx.strokeStyle = `rgba(140,200,235,${0.05 + (i % 5) * 0.018})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + len, y); ctx.stroke();
    }

    // The nine lanterns, reflected.
    for (const l of lanterns) {
      const flicker = 0.82 + 0.18 * Math.sin(now / 240 + l.phase) * Math.sin(now / 97 + l.phase * 2);
      const r = 46 * l.s * flicker;
      const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, r * 2.6);
      glow.addColorStop(0, 'rgba(255,196,86,0.75)');
      glow.addColorStop(0.4, 'rgba(255,150,50,0.28)');
      glow.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(l.x - r * 2.6, l.y - r * 2.6, r * 5.2, r * 5.2);
      ctx.strokeStyle = 'rgba(10,20,32,0.9)';
      ctx.lineWidth = 4 * l.s;
      ctx.beginPath(); ctx.moveTo(l.x, l.y + 12 * l.s); ctx.lineTo(l.x, l.y + 66 * l.s); ctx.stroke();
      ctx.fillStyle = '#2a1c08';
      ctx.fillRect(l.x - 11 * l.s, l.y - 16 * l.s, 22 * l.s, 30 * l.s);
      ctx.fillStyle = `rgba(255,214,120,${0.9 * flicker})`;
      ctx.fillRect(l.x - 8 * l.s, l.y - 13 * l.s, 16 * l.s, 24 * l.s);
      ctx.fillStyle = 'rgba(255,170,70,0.20)';
      const reflW = 13 * l.s * (1 + 0.25 * Math.sin(now / 500 + l.phase));
      ctx.fillRect(l.x - reflW / 2, l.y + 70 * l.s, reflW, 90 * l.s);
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
}

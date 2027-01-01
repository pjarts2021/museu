/* abertura: liga a rolagem, o mouse e o vento à cena da vela (vela-3d.js) */
(() => {
  const sec = document.querySelector('#vela'), tela = document.querySelector('#chama'), palco = sec.querySelector('.palco'), falas = [...sec.querySelectorAll('.fala')], desce = sec.querySelector('.desce');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let v = null, p = 0, visivel = true, esc = Math.min(devicePixelRatio || 1, 1.25, Math.max(1, 1920 / innerWidth)), olho = [0, 0], mira = [0, 0], sopro = 0, ys = scrollY, lentos = 0, roda = false, ult = 0;
  const raj = [], NR = 90; // sopros recentes: [instante, força]
  const alvo = () => { const h = sec.offsetHeight - innerHeight; return h > 4 ? Math.min(1, Math.max(0, (scrollY - sec.offsetTop) / h)) : 0; };
  const ar = (t) => { let s = .8 * Math.exp(-((((t + 4) % 13 - 6) / .42) ** 2)); for (const [t0, f] of raj) { const d = t - t0; if (d > -.6 && d < 1.6) s += f * Math.exp(-(((d - .12) / .3) ** 2)) - f * .3 * Math.exp(-(((d - .75) / .3) ** 2)); } return Math.max(-.6, Math.min(1, s)); };
  const texto = () => { const a = p < .17 ? 0 : p > .36 && p < .64 ? 1 : p > .89 ? 2 : -1; falas.forEach((f, i) => f.classList.toggle('viva', i === a)); desce.classList.toggle('some', p > .05); palco.classList.toggle('fim', p > .84); };
  const mede = () => { if (v) v.tamanho(tela.clientWidth, tela.clientHeight, esc); };
  const passo = (ms) => {
    if (!visivel || document.hidden) { roda = false; return; }
    const dt = Math.min(.05, (ms - ult) / 1000 || .016); 
    if (ms - ult > 26 && ms - ult < 200) lentos++; else lentos = Math.max(0, lentos - .5);
    if (lentos > 14 && esc > .66) { esc = Math.max(.66, esc * .86); lentos = 0; mede(); }
    ult = ms; const t = ms / 1000, al = alvo(); p += (al - p) * (1 - Math.exp(-dt * 7)); if (Math.abs(al - p) < 1e-4) p = al;
    for (const i of [0, 1]) olho[i] += (mira[i] - olho[i]) * (1 - Math.exp(-dt * 3));
    window.__ar = ar(t); texto(); v.quadro(p, calmo ? 1 : t, ar, olho); if (!calmo || p !== al) requestAnimationFrame(passo); else roda = false;
  };
  const liga = () => { if (v && visivel && !roda && !document.hidden) { roda = true; ult = performance.now(); requestAnimationFrame(passo); } };
  const sopra = (f) => { const t = performance.now() / 1000; if (raj.length && t - raj[raj.length - 1][0] < .5) return; raj.push([t, Math.max(-.8, Math.min(.9, f))]); if (raj.length > 12) raj.shift(); };
  let mx = 0, mt = 0;
  sec.addEventListener('pointermove', (e) => { mira = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; const n = performance.now(), vx = (e.clientX - mx) / Math.max(8, n - mt); if (Math.abs(vx) > 2.2 && n - mt < 80) sopra(vx * .22); mx = e.clientX; mt = n; });
  addEventListener('scroll', () => { const d = scrollY - ys; ys = scrollY; if (!visivel) return; if (Math.abs(d) > 90) sopra(.35); texto(); liga(); }, { passive: true });
  addEventListener('resize', () => { mede(); liga(); }); document.addEventListener('visibilitychange', liga);
  new IntersectionObserver((e) => { visivel = e[0].isIntersecting; liga(); }).observe(sec);
  const s = document.createElement('script'); s.src = 'vela-3d.js';
  s.onload = () => window.criaVela(tela, { leve: innerWidth < 760 }).then((x) => { v = x; mede(); p = alvo(); document.documentElement.dataset.vela = 'pronta'; liga(); }).catch(() => { document.documentElement.dataset.vela = 'parada'; });
  document.head.append(s);
  window.__vela = { estado: () => ({ p, esc, roda, visivel }) };
})();

/* Som da história: ambiente, efeitos presos ao movimento real de cada cena e trilha por capítulos.
   O som já vem ligado; se o navegador segurar, entra no primeiro clique ou tecla. */
(() => {
  const LACO = { fogo: 9, chama: 8, papelfogo: 9, sala: 8, vento: 13, mar: 13, casco: 11, pia: 10, noite: 9, praca: 11, manha: 12, risca: 5, range: 6, pergaminho: 5 }, BAT = .75, VOLTA = 24;
  const SOLTO = { gota: 4, passo: 6, argola: 4, batente: 2, casco_: 3, pano: 3, balanca: 3, pepitas: 2, sopro: 3, chumbo: 2 };
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sv = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let ac = null, geral, nS, nD, nE, bV, bT, bE, bA, ligado = false, rodando = false;
  const B = {}, pego = {}, L = {};
  const pega = (n) => pego[n] ||= fetch(`som/${n}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((a) => ac.decodeAudioData(a)).then((b) => B[n] = b).catch(() => { pego[n] = null; });
  const monta = () => {
    ac = window.__AC || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    geral = ac.createGain(); geral.gain.value = 0; const teto = ac.createDynamicsCompressor(); teto.threshold.value = -9; teto.ratio.value = 12; teto.knee.value = 6; teto.attack.value = .003; teto.release.value = .18; const sai = ac.createGain(); sai.gain.value = .82; geral.connect(teto).connect(sai).connect(ac.destination);
    [bT, bE, bA] = [1.12, 1, .9].map((g) => { const n = ac.createGain(); n.gain.value = g; n.connect(geral); return n; }); nS = ac.createGain(); nD = ac.createGain(); nE = ac.createGain(); for (const n of [bT, bE, bA]) n.disconnect(); bT.connect(nS).connect(nD).connect(geral); nE.connect(geral); bE.connect(nE); bA.connect(nE);
    bV = ac.createGain(); bV.gain.value = .9; bV.connect(ac.destination);
  };
  const nomes = () => { const o = Object.keys(LACO); for (const k in SOLTO) for (let i = 0; i < SOLTO[k]; i++) o.push(k.replace('_', '') + i); return [...o, 'mergulho', 'ferrolho', 'onda', 'lacre', 'tinteiro', 'pega', 'apaga', 'clarao', 'sino', 'sinolonge', ...[1, 2, 3, 4, 5, 6, 7].map((k) => 'tunel' + k)]; };
  /* primeiro o que a tela atual pede, depois o resto, quatro por vez */
  const baixa = () => { const e = window.__filme?.estado(), k = e?.vis ? Math.max(0, Math.floor(e.G)) : 0, pri = [e?.vis ? 'trilha-c' + k : 'trilha-vela', 'chama', 'sala', 'risca', 'trilha-c' + Math.min(8, k + (e?.vis ? 1 : 0))], tudo = [...new Set([...pri, ...[...Array(11)].map((_, i) => 'voz-' + i), ...nomes(), ...[...Array(9)].map((_, i) => 'trilha-c' + i), 'trilha-vela'])]; const f = async () => { while (tudo.length) await pega(tudo.shift()); }; return Promise.all([f(), f(), f(), f()]); };
  /* laços: força alvo a cada quadro; em silêncio, desligam */
  const poe = (n, g, tc = .25, vel = 1) => {
    let o = L[n]; if (!o) { if (g < .004) return; if (!B[n]) { pega(n); return; } const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = B[n]; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LACO[n]; v.gain.value = 0; s.connect(v).connect(n === 'risca' || n === 'range' || n === 'pergaminho' ? bE : bA); s.start(ac.currentTime, .1 + (n.length * 1.37) % (LACO[n] - 1)); o = L[n] = { s, v, g: 0, z: 0 }; }
    if (Math.abs(g - o.g) > .004 || (g < .004 && o.g)) { o.g = g < .004 ? 0 : g; o.v.gain.setTargetAtTime(o.g, ac.currentTime, tc); }
    if (Math.abs(vel - (o.r || 1)) > .02) { o.r = vel; o.s.playbackRate.setTargetAtTime(vel, ac.currentTime, .04); }
    if (o.g) o.z = ac.currentTime; else if (ac.currentTime - o.z > 3) { o.s.stop(); L[n] = null; }
  };
  /* narração: só existe enquanto o filme está tocando. Trilha e efeitos abaixam sob a voz e voltam quando ela para */
  let vz = null; const baixo = (v) => { const t = ac.currentTime; nD.gain.cancelScheduledValues(t); nE.gain.cancelScheduledValues(t); nD.gain.setTargetAtTime(v ? .42 : 1, t, v ? .18 : .7); nE.gain.setTargetAtTime(v ? .36 : 1, t, v ? .18 : .5); };
  const calaVoz = () => { if (!vz) return; const { s, v } = vz, t = ac.currentTime; vz = null; s.onended = null; v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, .025); s.stop(t + .15); baixo(false); };
  /* devolve o segundo da fala; 'espera' enquanto o arquivo chega; null quando não há som (o filme conta o tempo sozinho) */
  let espV = 0; const fala = (n, de) => {
    if (!ligado || !ac || (!window.__AC && ac.state !== 'running')) { calaVoz(); return null; }
    if (vz && vz.n === n) return vz.de + ac.currentTime - vz.t;
    calaVoz(); const b = B['voz-' + n]; if (!b) { pega('voz-' + n); espV ||= ac.currentTime; return ac.currentTime - espV < 4 ? 'espera' : null; }
    espV = 0; if (de >= b.duration - .05) return null; const s = ac.createBufferSource(), v = ac.createGain(), t = ac.currentTime; s.buffer = b; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + .04); s.connect(v).connect(bV); s.start(t, de); vz = { n, s, v, t, de }; const eu = vz; s.onended = () => { if (vz === eu && !eu.fim) { eu.fim = 1; baixo(false); } }; baixo(true); window.__sons.push([+t.toFixed(2), 'voz-' + n, +de.toFixed(2)]); return de;
  };
  const ultimo = {}; window.__sons = [];
  const toca = (n, g = 1, { pan = 0, vel = 1, em = 0, abaixa = 0 } = {}) => {
    if (SOLTO[n] || SOLTO[n + '_']) { const q = SOLTO[n] || SOLTO[n + '_']; let k = Math.floor(Math.random() * q); if (k === ultimo[n]) k = (k + 1) % q; ultimo[n] = k; n += k; }
    if (!B[n]) { pega(n); return; } const s = ac.createBufferSource(), v = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null, t = ac.currentTime + em; s.buffer = B[n]; s.playbackRate.value = vel * (.97 + Math.random() * .06); v.gain.value = g; s.connect(v); if (p) { p.pan.value = lim(pan, -1, 1); v.connect(p).connect(bE); } else v.connect(bE); s.start(t); window.__sons.push([+t.toFixed(2), n, +g.toFixed(2)]); if (window.__sons.length > 400) window.__sons.shift();
    if (abaixa) { bT.gain.setTargetAtTime(1.12 * (1 - abaixa), t, .08); bT.gain.setTargetAtTime(1.12, t + .5, .7); }
  };
  /* trilha: troca de capítulo sempre na batida */
  let mus = null, quer = null, desde = 0, base = null;
  const trilha = (n, t) => {
    if (n !== quer) { quer = n; desde = t; } if (mus?.n === quer || (!mus && !quer) || t - desde < (mus ? .22 : 0)) return; if (quer && !B['trilha-' + quer]) { pega('trilha-' + quer); return; }
    const agora = ac.currentTime + .04; base ??= agora; const em = mus && quer ? base + Math.ceil((agora - base) / BAT) * BAT : agora; if (mus) { const v = mus; v.v.gain.setTargetAtTime(0, em, quer ? .42 : 1.1); v.s.stop(em + 6); } if (!quer) { mus = null; base = null; return; } if (!mus) base = em;
    const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = B['trilha-' + quer]; s.loop = true; s.loopStart = VOLTA / 2 + .1; s.loopEnd = VOLTA + .1; v.gain.setValueAtTime(mus ? 1 : 0, em); if (!mus) v.gain.setTargetAtTime(1, em, .5); s.connect(v).connect(bT); s.start(em, 0); mus = { n: quer, s, v }; window.__sons.push([+em.toFixed(2), 'trilha-' + quer, 1]);
  };

  /* ---------- a cada quadro, o som olha para a cena ---------- */
  const A = {}, novo = (k, v) => { const a = A[k]; A[k] = v; return a !== undefined && v === a + 1; }, sobe = (k, v, lim_) => { const a = A[k]; A[k] = v; return a !== undefined && a < lim_ && v >= lim_; };
  let Ga = null, ta = 0, px = {}, prox = { pano: 0, casco: 0 };
  const vivo = (o) => o && performance.now() - o.ms < 260 ? o : null;
  const risca = (k, x, y, toque, dt) => { const q = px[k]; px[k] = [x, y]; if (!q || dt <= 0) return 0; const v = Math.hypot(x - q[0], y - q[1]) / dt; return toque ? v : 0; };
  const quadro = (ms) => {
    if (!rodando) return; if (!window.__AC || !window.__AC.passo) requestAnimationFrame(quadro);
    const t = ac.currentTime, dt = Math.min(.1, t - ta); if (dt <= 0) return; ta = t;
    const V = {}, E = window.__filme?.estado(), ab = document.querySelector('#abre') && window.__abre?.estado(), S = window.SOM || {}, vela = window.__vela?.estado(); const mais = (n, g) => { V[n] = Math.min(1.2, (V[n] || 0) + g); }; let pena = 0, dob = 0, perg = 0, vp = 1;

    if (ab) { /* abertura: a pena, o tinteiro, o lacre, o fogo */
      const q = ab.ponta; if (ab.fase === 0) { const v = risca('a', q[0] / 500, q[1] / 500, ab.wp > 0 && q[2] < .12, dt); pena = Math.max(pena, lim(v * .5) * .85); vp = .82 + lim(v * .35) * .5; if (ab.molha && sobe('molha', ab.wp, ab.molha[0] + .36)) toca('tinteiro', .75); if (sobe('entra', ab.wp, -.8)) toca('sopro', .18); }
      if (ab.fase === 1) { if (sobe('lacre', ab.tf, .60)) toca('lacre', 1, { abaixa: .3 }); } else A.lacre = 0;
      if (ab.fase === 2) { if (sobe('pega', ab.tf, .80)) toca('pega', .95, { abaixa: .35 }); mais('papelfogo', sv(.8, 2, ab.tf) * (1 - sv(5.9, 7.3, ab.tf))); } else A.pega = 0; mais('sala', .5); if (ab.fase === 3) toca3 ||= (toca('apaga', .4), 1);
    } else if (!E?.vis && naSala()) mais('sala', .7); else if (!E?.vis) {
      if (vela?.visivel && scrollY < innerHeight * 6) { const f = 1 - .6 * vela.p; mais('chama', .9 * f + .3); mais('sala', .55); if (sobe('ar', window.__ar || 0, .45)) toca('sopro', .16); }
    }
    if (!E?.vis || E.G === null) Ga = null;
    else {
      const G = E.G, i = Math.min(8, Math.floor(G)), f = G - i, k = i < 8 ? sv(.74, .98, f) : 0, w = Array(9).fill(0); w[i] = 1 - k; if (i < 8) w[i + 1] = k; const p = E.p;
      const da = Ga === null || Math.abs(G - Ga) > .2 ? null : Ga, cruza = (x) => da !== null && da < x && G >= x; Ga = G;
      if (da === null) for (const n in A) delete A[n];
      /* ambiente */
      mais('praca', w[0]); mais('fogo', w[0] * .45); mais('vento', w[0] * .15);
      mais('pia', w[1]); mais('sala', w[1] * .5 + w[2] * .8 + w[3] * .3 + w[6] * .8 + w[8] * .55);
      mais('chama', w[2] * .5 + w[3] * .5 + w[4] * .5 * (1 - sv(.74, .84, p[4])) + w[6] * .8 + w[8] * .35);
      mais('mar', w[3] * .30 + w[5] * .72); mais('vento', w[3] * .28 + w[4] * .20 + w[5] * .5); mais('noite', w[4]); mais('casco', w[5] * .85);
      /* passagens entre cenas */
      const TR = [['sopro', .66, .45], ['mergulho', .765, .85], ['sopro', .66, .42], ['sopro', .66, .45], ['onda', .66, .95], ['sopro', .66, .45], ['sopro', .66, .42], ['clarao', .60, .75]]; TR.forEach(([n, x, g], j) => { if (cruza(j + x)) toca(n, g, { abaixa: n === 'sopro' ? 0 : .25 }); });
      /* auto de fé */ if (cruza(.03)) toca('sino', .55); if (cruza(.50)) toca('sinolonge', .30, { pan: -.4 });
      /* batismo */ const pi = vivo(S.pia); if (pi && w[1] > .15 && novo('gota', pi.n)) toca('gota', .75 * w[1], { pan: .15 }); if (cruza(1.32)) toca('sinolonge', .26, { pan: .5, vel: .84 });
      /* bula */ const bu = vivo(S.bula); if (bu && w[2] > .15) { const v = risca('b', bu.x * 1.0, bu.y * .7, bu.on && bu.so < .25, dt); if (bu.on) { pena = Math.max(pena, lim(v * .9) * .8 * w[2]); vp = .85 + lim(v) * .4; } const s = bu.sel > .25 ? 1 : 0; if (novo('selo', s) && bu.p > .40) toca('chumbo', lim(Math.exp(-(bu.p - .4) * 2.2)) * .6 * w[2], { pan: .35 }); }
      /* travessia */ const v3 = E.viagem; if (cruza(2.95)) toca('lacre', .34, { pan: .5 }); if (sobe('ida', v3.ida, .03) && w[3] > .3) toca('pano', .5, { pan: .3 }); if (cruza(3.39)) toca('lacre', .45, { pan: -.4 }); if (sobe('volta', v3.volta, .03)) toca('pano', .5, { pan: -.3 }); if (cruza(3.18)) toca('casco', .35);
      /* janela */ const ja = vivo(S.janela); if (ja && w[4] > .15) { const n = Math.floor(ja.d / .37), per = lim(ja.d / 2.6); if (novo('passoJ', n)) { toca('passo', (.22 + .50 * per) * w[4], { pan: .75 - .45 * per }); toca('argola', (.16 + .34 * per) * w[4], { pan: .7 - .45 * per, em: .13 }); } dob = Math.max(dob, (sv(.08, 1.3, Math.abs(ja.v0)) + sv(.08, 1.3, Math.abs(ja.v1))) * .42 * w[4]); for (const q of ['f0', 'f1']) { const a = A[q]; A[q] = ja[q]; if (a !== undefined && a > .07 && ja[q] <= .07) toca('batente', .75 * w[4], { pan: q === 'f0' ? -.1 : .3 }); } if (sobe('sopraV', p[4], .77)) toca('apaga', .45 * w[4], { pan: -.1 }); }
      /* frota */ const na = vivo(S.navio); if (na && w[5] > .2) { const vr = na.r - (A.rol ?? na.r), sg = vr > 0 ? 1 : 0; A.rol = na.r; if (A.sg !== undefined && A.sg !== sg && t > prox.casco) { toca('casco', .62 * w[5], { pan: sg ? .35 : -.35 }); prox.casco = t + 1.5; } A.sg = sg; if (t > prox.pano) { if (prox.pano) toca('pano', (.35 + Math.random() * .3) * w[5], { pan: Math.random() * 1.2 - .4 }); prox.pano = t + 1.8 + Math.random() * 2.6; } }
      /* ouro */ const mi = vivo(S.mina); if (mi && w[6] > .2 && novo('bal', mi.n)) toca('balanca', .75 * w[6], { pan: .1 }); if (cruza(5.97)) toca('pepitas', .75, { pan: -.1 }); if (cruza(6.30)) toca('balanca', .5); if (cruza(6.52)) toca('pepitas', .35, { pan: -.4 });
      /* porta */ const po = vivo(S.porta); if (po && w[7] > .12) { if (sobe('ferro', p[7], .03)) toca('ferrolho', .95, { abaixa: .3 }); dob = Math.max(dob, sv(.02, .75, Math.abs(po.v)) * .95 * w[7]); if (sobe('apagaP', po.ab, .24)) toca('apaga', .4); if (novo('passoP', Math.floor(po.d / .46))) toca('passo', lim(.75 - po.d * .13, .14, .75) * w[7], { pan: .05, vel: .95 }); mais('manha', sv(.10, .8, po.ab) * w[7]); mais('vento', sv(.10, .8, po.ab) * .22 * w[7]); }
      /* hoje */ const fo = vivo(S.processo); if (fo && w[8] > .12) { perg = lim(fo.ab * .9) * .8 * w[8]; const v = risca('p', fo.x, fo.y * 1.3, fo.on && fo.so < .25, dt); if (fo.on) { pena = Math.max(pena, lim(v * .9) * .8 * w[8]); vp = .85 + lim(v) * .4; } if (sobe('fogo8', fo.fo, .03)) toca('pega', .85, { abaixa: .3 }); mais('papelfogo', fo.fo * .75 * w[8]); }
    }
    for (const n in LACO) if (n !== 'risca' && n !== 'range' && n !== 'pergaminho') poe(n, V[n] || 0, .22);
    poe('risca', pena, .018, vp); poe('range', dob, .06, .85 + dob * .3); poe('pergaminho', perg, .05);
    trilha(ab ? (ab.fase < 3 ? 'vela' : null) : E?.vis && E.G !== null ? 'c' + Math.min(8, Math.floor(E.G + .19)) : vela?.visivel || naSala() ? 'vela' : null, t); if (naSala() !== A_.s) { A_.s = naSala(); nS.gain.setTargetAtTime(A_.s ? .55 : 1, t, .6); }
  };
  let toca3 = 0; const A_ = { s: false };

  /* salas: cada túnel com o som do seu tema */
  let caixaS; const naSala = () => { caixaS = caixaS || document.querySelector('#salas'); if (!caixaS) return false; const r = caixaS.getBoundingClientRect(); return r.top < innerHeight * .5 && r.bottom > innerHeight * .5; };
  addEventListener('travessia', (e) => { if (ligado && naSala()) toca(e.detail.b ? 'tunel' + e.detail.b : 'sopro', .85, { abaixa: .3 }); });

  /* ---------- botão ---------- */
  let tocava = false; const soa = () => ligado && ac?.state === 'running', troca = () => { if (ligado && tocava) liga(false); else { liga(true); ac.resume?.(); } };
  const bt = document.createElement('button'); bt.id = 'somfixo'; bt.type = 'button'; bt.setAttribute('aria-pressed', 'false');
  bt.innerHTML = '<svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6.5v5h3.2L10 15.5v-13L5.200 6.500z"/><path class="on" d="M13 6.200c1.300 1.600 1.300 4 0 5.600M15.700 3.800c2.700 3 2.700 7.400 0 10.400"/><path class="off" d="M13.500 6.800l4.400 4.400M17.900 6.800l-4.400 4.400"/></svg><span>Ligar o som</span>'; document.body.append(bt);
  /* o som é do filme: depois dele o botão sai da frente */
  const olha = () => { const s = naSala(); bt.classList.toggle('fora', !s && document.querySelector('#filme').getBoundingClientRect().bottom < innerHeight * .9); bt.classList.toggle('alto', s); }; addEventListener('scroll', olha, { passive: true }); addEventListener('resize', olha); addEventListener('load', olha);
  const mostra = () => { const x = !ligado ? 'Ligar o som' : soa() || window.__AC ? 'Desligar o som' : 'Clique para ouvir'; bt.setAttribute('aria-pressed', ligado); bt.querySelector('span').textContent = x; bt.setAttribute('aria-label', x); const c = document.querySelector('#abre .comsom'); if (c) c.textContent = x; };
  const liga = (v) => { if (v === ligado) return Promise.resolve(); ligado = v; if (!ac) { monta(); ac.addEventListener?.('statechange', mostra); } mostra(); if (!window.__AC) { clearTimeout(liga.r); if (v) ac.resume(); else liga.r = setTimeout(() => { if (!ligado) { rodando = false; ac.suspend(); } }, 900); } geral.gain.cancelScheduledValues(ac.currentTime); geral.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, v ? .35 : .18); if (v && !rodando) { rodando = true; ta = ac.currentTime - .016; if (!window.__AC) requestAnimationFrame(quadro); } return v ? baixa() : Promise.resolve(); };
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { tocava = soa(); }, true);
  bt.addEventListener('click', troca);
  document.addEventListener('click', (e) => { if (e.target.closest('#abre .comsom')) troca(); else if (e.target.closest('#tocar2, #tocar')) { liga(true); ac.resume?.(); } });
  /* vem ligado em toda visita. O navegador pode segurar até um gesto: o primeiro clique, toque ou tecla, em qualquer lugar, solta o som */
  if (!window.__AC) { liga(true); const solta = () => { if (ligado && ac.state === 'suspended') ac.resume(); }; for (const n of ['pointerup', 'click', 'keydown']) addEventListener(n, solta); }
  document.addEventListener('visibilitychange', () => { if (ac && !window.__AC && ligado) document.hidden ? ac.suspend() : ac.resume(); });
  window.__som = { soltou: () => ligado && !tocava && !window.__AC, A, liga, quadro, fala, calaVoz, voz: () => vz && !vz.fim ? vz.n : null, estado: () => ({ ligado, t: ac?.currentTime, trilha: mus?.n, lacos: Object.fromEntries(Object.entries(L).filter(([, o]) => o && o.g).map(([n, o]) => [n, +o.g.toFixed(2)])), prontos: Object.keys(B).length }) };
})();

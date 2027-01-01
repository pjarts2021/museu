(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* textos do filme: a pena escreve o ano e o título; cada cena tem o seu gesto */
  const GESTO = ['chama', 'agua', 'pena', 'rota', 'fresta', 'mar', 'peso', 'porta', 'brasa'];
  $$('.cena').forEach((c, k) => { c.dataset.gesto = GESTO[k] || 'pena'; const a = c.querySelector('time'); if (a) { const t = a.textContent; a.setAttribute('aria-label', t); a.setAttribute('role', 'text'); a.innerHTML = [...t].map((d, i) => `<span class="dg" aria-hidden="true" style="--i:${i}">${d}</span>`).join(''); } });
  $$('.cena h1,.cena h2').forEach((h) => {
    const t = h.textContent; h.setAttribute('aria-label', t);
    h.innerHTML = t.split(' ').map((p, i) => `<span class="pl" aria-hidden="true"><span style="--i:${i}">${p}</span></span>`).join(' ');
  });

  /* títulos das seções sobem palavra por palavra ao entrar na tela */
  if (!calmo && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { const acima = !e.isIntersecting && e.boundingClientRect.top < innerHeight * .5; e.target.classList.toggle('chegou', e.isIntersecting || acima); e.target.classList.toggle('foi', acima); }), { threshold: 0, rootMargin: '-9% 0px -14% 0px' });
    $$('main section:not(#filme) h2').forEach((h) => { const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map((p, i) => `<span class="pl" aria-hidden="true"><span style="--i:${i}">${p}</span></span>`).join(' '); h.classList.add('sobe'); io.observe(h); });
    const JEITO = { atalhos: 'porta', nomes: 'pena', citacao: 'brasa', sobre: 'pena', salas: 'fresta', video: 'fresta', artigos: 'rota', visite: 'porta', apoie: 'chama' }; Object.entries(JEITO).forEach(([id, g]) => { const s = $('#' + id); if (s) s.dataset.jeito = g; });
    { const q = $('#citacao blockquote>p'); if (q) { const t = q.textContent; q.setAttribute('aria-label', t); q.setAttribute('role', 'text'); q.innerHTML = t.split(' ').map((p, i) => `<span class="pl" aria-hidden="true"><span style="--i:${i}">${p}</span></span>`).join(' '); q.classList.add('sobe'); io.observe(q); } }
    $$('main section:not(#filme):not(#vela):not(#salas) p').forEach((p) => { if (!p.closest('dl,.planos,#artigos li,.fitas,.sobe,.pix,form')) { p.classList.add('linha'); io.observe(p); } });
    setTimeout(() => $$('dl>div,.planos a,#artigos li').forEach((e, i) => { e.classList.add('vem'); e.style.setProperty('--i', [...e.parentNode.children].indexOf(e)); io.observe(e); }));
  }

  /* salas */
  const SALAS = [
    ['sala-portugal', 'Sala Portugal', 'Sob arcos pintados, painéis e gravuras contam a Inquisição na península Ibérica.'],
    ['sala-da-tortura', 'Sala da Tortura', 'Réplicas em tamanho real do polé, do potro e do garrote.'],
    ['sala-brasil', 'Sala Brasil', 'A presença judaica na colônia, das capitanias ao nordeste holandês.'],
    ['sala-minas-gerais', 'Sala Minas Gerais', 'O ciclo do ouro e os cristãos-novos que vieram atrás dele.'],
    ['sala-da-tora', 'Sala da Torá', 'O Memorial dos Nomes lembra os brasileiros vítimas da Inquisição.'],
    ['sala-combate-a-intolerancia', 'Combate à Intolerância', 'O que a perseguição de ontem ensina sobre a de hoje.'],
    ['sala-de-pesquisa', 'Sala de Pesquisa', 'Objetos e documentos para quem quer investigar a própria origem.'],
    ['sala-biblioteca', 'Biblioteca', 'Livros sobre a Inquisição e o auditório onde passam os documentários.']
  ];
  $('#corredor').innerHTML = SALAS.map(([f, n, d], i) => `<article class="sala"><button data-i="${i}" aria-label="Ampliar ${n}"><img src="img/${f}.webp" alt="" loading="lazy"><span>Ampliar</span></button><h3>${n}</h3><p>${d}</p></article>`).join('');
  const amp = $('#ampla'), [aAnt, aProx] = amp.querySelectorAll('.setas button'); let aqui = 0;
  const mostra = (i) => { aqui = (i + SALAS.length) % SALAS.length; const [f, n, d] = SALAS[aqui]; const im = amp.querySelector('img'); im.src = `img/${f}.webp`; im.alt = n; $('#amplaT').textContent = n; amp.querySelector('p').textContent = d; amp.querySelector('output').textContent = `${aqui + 1} de ${SALAS.length}`; };
  $$('.sala button').forEach((b) => b.addEventListener('click', () => { mostra(+b.dataset.i); amp.showModal(); }));
  aAnt.addEventListener('click', () => mostra(aqui - 1)); aProx.addEventListener('click', () => mostra(aqui + 1)); $('#fecha').addEventListener('click', () => amp.close());
  amp.addEventListener('click', (e) => e.target === amp && amp.close()); amp.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); mostra(aqui + d); } });
  $$('.sala button').forEach((d) => d.addEventListener('pointermove', (e) => { const r = d.getBoundingClientRect(); d.style.setProperty('--x', (e.clientX - r.left) + 'px'); d.style.setProperty('--y', (e.clientY - r.top) + 'px'); }));

  /* cada plano acende mais uma vela */
  const velas = (n) => `<svg viewBox="0 0 220 150" aria-hidden="true"><defs><radialGradient id="luz"><stop offset="0" stop-color="#ffa04a" stop-opacity=".7"/><stop offset=".45" stop-color="#ff8f2e" stop-opacity=".2"/><stop offset="1" stop-color="#ff8f2e" stop-opacity="0"/></radialGradient></defs>${Array.from({ length: 4 }, (_, i) => { const x = 28 + i * 54, h = [62, 78, 54, 70][i], y = 146 - h, on = i < n; return `${on ? `<circle class="halo" cx="${x}" cy="${y - 18}" r="62"/>` : ''}<path class="cera" d="M${x - 11} 146V${y + 5}q2-7 11-5t11 2V146z"/><path class="pav" d="M${x} ${y}v-8"/>${on ? `<g class="chama" style="--a:${i * -.7}s;transform-origin:${x}px ${y - 5}px"><path d="M${x} ${y - 40}c4 12 10 17 10 25a10 10 0 0 1-20 0c0-8 6-13 10-25z"/><path class="mio" d="M${x} ${y - 24}c2 6 5 8 5 12a5 5 0 0 1-10 0c0-4 3-6 5-12z"/></g>` : ''}`; }).join('')}</svg>`;

  /* borda de papel queimado nas seções claras */
  for (const s of ['#atalhos', '#sobre', '#artigos']) {
    let y = 26, d = 'M0 60V26', a = 7 + s.length * 13; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let x = 0; x <= 1600; x += 7 + r() * 13) { y = lim(y + (r() - .5) * 15, 9, 46); d += `L${x.toFixed(1)} ${y.toFixed(1)}`; } d += 'L1600 26V60z';
    $(s).insertAdjacentHTML('afterbegin', `<svg class="rasgo" viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" transform="translate(0 -7)" fill="#3a1a0c"/><path d="${d}" transform="translate(0 -3)" fill="#a8764a"/><path d="${d}" fill="#f1eeea"/></svg>`);
  }

  /* planos de apoio */
  $('#planos').innerHTML = [
    ['Bronze', 30, 'R$ 324 por ano', 'Medalha Antônio José da Silva, o Judeu. Entrada com um acompanhante.'],
    ['Prata', 60, 'R$ 648 por ano', 'Medalha Rabino Isaac Aboab da Fonseca. Entrada com até 3 acompanhantes.'],
    ['Ouro', 120, 'R$ 1.296 por ano', 'Medalha Fernando de Noronha, certificado e acompanhantes sem limite.'],
    ['Diamante', 250, 'R$ 2.700 por ano', 'Medalha Marquês de Pombal, certificado e lugar de honra nos eventos.']
  ].map(([n, v, a, d], k) => `<a href="https://museudainquisicao.org.br/doacoes/#amigos">${velas(k + 1)}<h3>${n}</h3><strong>R$ ${v}</strong><small>por mês, ou ${a}</small><p>${d}</p></a>`).join('');

  /* citação, palavra por palavra */
  const cit = $('#citacao p'); cit.innerHTML = cit.textContent.split(' ').map((p) => `<span>${p}</span>`).join(' ');
  const pal = [...cit.children];

  /* salas: a rolagem vertical anda pelo corredor */
  const salas = $('#salas'), cor = $('#corredor'); let curso = 0;
  const mede = () => { const m = innerWidth <= 800; curso = m ? 0 : innerHeight * .62 * (SALAS.length - 1); salas.style.height = m ? '' : innerHeight + curso + 'px'; };
  addEventListener('resize', mede); addEventListener('load', mede); mede();
  const cartoes = $$('.sala'), [sAnt, sProx] = $$('#setasSalas button'); let sala = 0;
  const lista = $('#listaSalas'); lista.innerHTML = SALAS.map(([, n]) => `<button>${n}</button>`).join(''); const nomesS = [...lista.children];
  /* travessia em 3D entre as salas; sem WebGL ou com movimento reduzido, vale a troca em arco */
  const via = calmo || !window.criaTravessia ? null : criaTravessia($('#passeio canvas'), SALAS.map((s) => s[0])), mao = [0, 0]; let fS = 0, salto = null, parou = 0, yA = -1, curS = -1; const DUR = 1500, parte = (a, b, t) => { salto = { a, b, t }; curS = b; dispatchEvent(new CustomEvent('travessia', { detail: { a, b } })); onde(); }; if (via) salas.classList.add('com3d');
  salas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { mao[2] = e.clientX / innerWidth - .5; mao[3] = e.clientY / innerHeight - .5; } }, { passive: true });
  const passeia = (t, dt) => {
    const N = SALAS.length - 1, f = lim((scrollY - salas.offsetTop) / curso) * N; const dy = yA < 0 ? 0 : scrollY - yA; if (Math.abs(dy) > .5 || yA < 0) { parou = t; yA = scrollY; }
    /* a rolagem escolhe a sala; a passagem dura sempre o mesmo tempo */
    if (curS < 0 || Math.abs(scrollY - salas.offsetTop - curso / 2) > curso / 2 + innerHeight * .9) { const k = Math.round(f); if (curS !== k) { curS = k; onde(); } if (!salto) fS = curS; }
    else if (!salto) { const d = f - curS, k = Math.abs(d) > 1.4 ? Math.round(f) : dy > .5 && d > .22 ? curS + 1 : dy < -.5 && d < -.22 ? curS - 1 : curS; if (k !== curS) parte(curS, lim(k, 0, N), t); else if (t - parou > 260 && scrollY > salas.offsetTop + 2 && scrollY < salas.offsetTop + curso - 2 && Math.abs(d) > .004) { scrollTo({ top: salas.offsetTop + curS / N * curso, behavior: 'instant' }); yA = scrollY; } }
    mao[0] += ((mao[2] || 0) - mao[0]) * dt * 3; mao[1] += ((mao[3] || 0) - mao[1]) * dt * 3; let a, b, q;
    if (salto) { const u = lim((t - salto.t) / DUR); a = salto.a; b = salto.b; q = u * u * (3 - 2 * u) * .4 + u * .6; if (u >= 1) { fS = b; salto = null; parou = 0; a = Math.min(b, N - 1); q = a === b ? 0 : 1; b = a + 1; } }
    else { fS = curS; a = Math.min(N - 1, fS); b = a + 1; q = fS - a; }
    via.desenha(a, b, q, t / 1000, mao); $('#passeio').style.setProperty('--g', (1 - Math.sin(q * Math.PI) * .85).toFixed(3));
    cartoes.forEach((c, i) => { const v = i === a ? 1 - lim(q / .17) : i === b ? lim((q - .80) / .18) : 0; c.style.visibility = v > .001 ? 'visible' : 'hidden'; c.style.setProperty('--v', v.toFixed(3)); c.style.setProperty('--e', (i === a ? 1 + q * 1.5 : .90 + .10 * v).toFixed(3)); });
  };
  const vaiSala = (k) => { k = lim(k, 0, SALAS.length - 1); if (via && curso) { const de = salto ? salto.b : Math.max(0, curS); if (k !== de) parte(de, k, performance.now()); yA = salas.offsetTop + k / (SALAS.length - 1) * curso; scrollTo({ top: salas.offsetTop + k / (SALAS.length - 1) * curso, behavior: 'instant' }); return; } rolaSala(k); };
  const rolaSala = (k) => scrollTo({ top: salas.offsetTop + lim(k, 0, SALAS.length - 1) / (SALAS.length - 1) * curso, behavior: calmo ? 'auto' : 'smooth' });
  nomesS.forEach((b, i) => b.addEventListener('click', () => vaiSala(i)));
  new IntersectionObserver((x, o) => x[0].isIntersecting && (o.disconnect(), via && curso && (via.carrega(), (() => { const p = setInterval(() => via.prepara() && clearInterval(p), 250); })()), $$('.sala img').forEach((i) => { i.loading = 'eager'; })), { rootMargin: '450% 0px' }).observe(salas);
  let naTelaS = -1;
  const onde = () => { if (curso) { const k = via && curS >= 0 ? curS : Math.round(lim((scrollY - salas.offsetTop) / curso) * (SALAS.length - 1)); if (k === naTelaS) return; cartoes.forEach((c, i) => { c.classList.toggle('sai', i === naTelaS); c.classList.toggle('esta', i === k); c.querySelector('button').tabIndex = i === k ? 0 : -1; }); nomesS.forEach((b, i) => b.toggleAttribute('aria-current', i === k)); naTelaS = sala = k; $('#setasSalas output').textContent = `${k + 1} de ${cartoes.length}`; sAnt.disabled = k === 0; sProx.disabled = k === cartoes.length - 1; return; } if (naTelaS >= 0) { naTelaS = -1; cartoes.forEach((c) => { c.querySelector('button').tabIndex = 0; }); }
    const b = cor.getBoundingClientRect().left, x = curso ? -b : cor.scrollLeft, max = curso || cor.scrollWidth - cor.clientWidth; const c0 = cartoes[0].offsetLeft; let k = 0; cartoes.forEach((c, i) => { if (c.offsetLeft - c0 <= x + 40) k = i; }); if (x >= max - 4) k = cartoes.length - 1; sala = k; $('#setasSalas output').textContent = `${k + 1} de ${cartoes.length}`; sAnt.disabled = x < 4; sProx.disabled = x >= max - 4; };
  const anda = (d) => { if (curso) return vaiSala(sala + d); const c0 = cartoes[0].offsetLeft, x = curso ? -cor.getBoundingClientRect().left : cor.scrollLeft; const pos = cartoes.map((c) => c.offsetLeft - c0), al = d > 0 ? pos.find((p) => p > x + 40) ?? 1e6 : pos.filter((p) => p < x - 40).pop() ?? 0; curso ? scrollTo({ top: salas.offsetTop + Math.min(al, curso), behavior: 'smooth' }) : cor.scrollTo({ left: al, behavior: 'smooth' }); };
  sAnt.addEventListener('click', () => anda(-1)); sProx.addEventListener('click', () => anda(1)); cor.addEventListener('scroll', onde, { passive: true });
  cor.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); anda(d); } });

  const topo = $('#topo'), fitas = $$('.fitas p'), fImg = $('#citacao img'), sImg = $('#sobre img'), cSec = $('#citacao');
  let ys = scrollY, ant = scrollY, t0 = performance.now(), acum = 0;
  const quadro = (t) => {
    requestAnimationFrame(quadro);
    const dt = Math.min(.05, (t - t0) / 1000); t0 = t; const y = scrollY;
    ys = calmo ? y : ys + (y - ys) * (1 - Math.exp(-dt * 8)); const dif = y - ys;
    acum = Math.sign(y - ant) === Math.sign(acum) ? acum + y - ant : y - ant; ant = y;
    const fim = $('#filme').offsetTop + $('#filme').offsetHeight - innerHeight;
    marca(y);
    topo.classList.toggle('cheio', y > fim + 40);
    if (y < fim - 200) return;
    const pos = (el) => { const r = el.getBoundingClientRect(); return [r.top + dif, r.height]; };

    const [ft, fh] = pos($('.fitas')); if (ft < innerHeight * 1.3 && ft > -fh * 1.3) { const p = (innerHeight - ft) / (innerHeight + fh); fitas.forEach((f, i) => { const l = f.offsetWidth - innerWidth; f.style.transform = `translate3d(${-(i % 2 ? .95 - p * .75 : .05 + p * .75) * l}px,0,0)`; }); }
    const [ct, ch] = pos(cSec); if (ct < innerHeight && ct > -ch) { const p = lim(-ct / (ch - innerHeight)); fImg.style.transform = `scale(${1.55 - p * .5})`; pal.forEach((w, i) => { w.style.opacity = .38 + .62 * lim(p * 1.9 * pal.length - i); }); }
    const [st, sh] = pos($('#sobre')); if (st < innerHeight && st > -sh) sImg.style.transform = `translate3d(0,${-lim((innerHeight - st) / (innerHeight + sh)) * 13}%,0)`;
    if (curso) { const [rt] = pos(salas); if (rt < innerHeight && rt > -salas.offsetHeight) { onde(); if (via) { via.carrega(); passeia(t, dt); } } }
  };
  const secs = $$('#nav a[href^="#"]').map((a) => [a, $(a.getAttribute('href'))]);
  const marca = (y) => { let at = null; for (const [a, s] of secs) { const r = s.getBoundingClientRect(); if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5) at = a; } secs.forEach(([a]) => a.toggleAttribute('aria-current', a === at)); };
  onde(); requestAnimationFrame(quadro);

  /* sobrenome digitado vira letreiro; o museu responde, a página não dá veredito */
  const ZAP = 'https://api.whatsapp.com/send?phone=5531995117155&text=', faixa = $('.fitas p:nth-child(2)'), padrao = faixa.textContent;
  const nome = () => { const v = $('#sobrenome').value.trim().replace(/\s+/g, ' '); faixa.textContent = v ? Array(Math.max(4, Math.ceil(50 / (v.length + 1)))).fill(v).join(' ') : padrao; $('#perguntar').href = v ? ZAP + encodeURIComponent(`Olá! Meu sobrenome é ${v}. Como posso pesquisar se há relação com os cristãos-novos?`) : ZAP; };
  $('#sobrenome').addEventListener('input', nome); $('#busca').addEventListener('submit', (e) => { e.preventDefault(); $('#perguntar').click(); }); nome();

  /* menu */
  const mb = $('#menu'), abre = (v) => { topo.classList.toggle('aberto', v); mb.setAttribute('aria-expanded', v); mb.textContent = v ? 'Fechar' : 'Menu'; };
  mb.addEventListener('click', () => abre(!topo.classList.contains('aberto'))); $$('#nav a').forEach((a) => a.addEventListener('click', () => abre(false)));

  /* vídeo institucional dentro da página */
  $('#play').addEventListener('click', (e) => {
    const b = e.currentTarget, v = b.dataset.v; if (!/^http/.test(location.protocol)) { location.href = 'https://www.youtube.com/watch?v=' + v; return; }
    b.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v}?autoplay=1&rel=0" title="Vídeo institucional do museu" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  });

  /* aberto agora? horário de Belo Horizonte */
  const FECHADO = ['2026-12-31', '2027-01-01'];
  const agora = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const iso = `${p.year}-${p.month}-${p.day}`, h = +p.hour + p.minute / 60, base = Date.UTC(p.year, p.month - 1, p.day);
    const fim = (d) => { const x = new Date(base + d * 864e5), s = x.getUTCDay(); return s === 6 || FECHADO.includes(x.toISOString().slice(0, 10)) ? 0 : s === 0 ? 15 : 16; };
    let txt; if (fim(0) && h >= 10 && h < fim(0)) txt = `Aberto agora, até as ${fim(0)}h`;
    else { let d = fim(0) && h < 10 ? 0 : 1; while (!fim(d)) d++; const x = new Date(base + d * 864e5); txt = `Fechado agora. Abre ${d === 0 ? 'hoje' : d === 1 ? 'amanhã' : x.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}, às 10h`; }
    $('#agora').textContent = txt; $('#feriado').hidden = iso > FECHADO[FECHADO.length - 1];
  };
  agora(); setInterval(agora, 60000);

  /* planejador: dia, pessoas, total e mensagem pronta */
  const hojeBH = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), horaBH = +new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
  const b0 = Date.parse(hojeBH + 'T00:00:00Z'), qt = { i: 1, e: 0 }; let dia = null;
  const dd = (x, o) => x.toLocaleDateString('pt-BR', { timeZone: 'UTC', ...o });
  $('#dias').innerHTML = Array.from({ length: 10 }, (_, k) => { const x = new Date(b0 + k * 864e5), iso = x.toISOString().slice(0, 10), s = x.getUTCDay(), f = s === 6 || FECHADO.includes(iso) ? 0 : s ? 16 : 15, ok = f && !(k === 0 && horaBH >= f); return `<label><input type="radio" name="dia" value="${iso}" data-f="${f}" ${ok ? '' : 'disabled'}><span>${dd(x, { weekday: 'short' }).replace('.', '')}<b>${x.getUTCDate()}</b>${ok ? `até ${f}h` : 'fechado'}</span></label>`; }).join('');
  const resumo = () => {
    const n = qt.i + qt.e, tot = qt.i * 30 + qt.e * 15, x = new Date(dia.value + 'T00:00:00Z'), quando = dd(x, { weekday: 'long', day: 'numeric', month: 'long' });
    $('#qi').textContent = qt.i; $('#qe').textContent = qt.e;
    const quem = [qt.i && `${qt.i} inteira${qt.i > 1 ? 's' : ''}`, qt.e && `${qt.e} estudante${qt.e > 1 ? 's' : ''}`].filter(Boolean).join(' e ');
    $('#resumo').innerHTML = `<b>R$ ${tot}</b><span>${quando}, das 10h às ${dia.dataset.f}h. ${n > 5 ? 'Grupo com mais de 5 pessoas: agende antes de vir.' : 'Agendar é opcional, pode vir direto.'}</span>`;
    $('#enviar').href = ZAP + encodeURIComponent(`Olá! Quero visitar o museu na ${quando}: ${quem}. Podem confirmar?`);
  };
  $('#dias').addEventListener('change', (e) => { dia = e.target; resumo(); });
  $$('.qt button').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k, v = qt[k] + +b.dataset.d; if (v < 0 || v > 60 || (v === 0 && qt[k === 'i' ? 'e' : 'i'] === 0)) return; qt[k] = v; resumo(); }));
  $('#plano').addEventListener('submit', (e) => e.preventDefault());
  dia = $('#dias input:not(:disabled)'); dia.checked = true; resumo();

  $('#copiar').addEventListener('click', async (e) => {
    const b = e.currentTarget; try { await navigator.clipboard.writeText($('#chave').textContent); b.textContent = 'Chave copiada'; } catch { getSelection().selectAllChildren($('#chave')); b.textContent = 'Selecionada, copie'; }
    setTimeout(() => { b.textContent = 'Copiar chave'; }, 2500);
  });
})();

(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $('#year').textContent = new Date().getFullYear();
  const clock = $('#clock'), fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 1000);

  /* Menu */
  const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
  const closeMenu = () => { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir menu'); };
  burger.addEventListener('click', () => { const open = menu.classList.toggle('is-open'); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); });
  menu.addEventListener('click', e => e.target.closest('a') && closeMenu());
  document.addEventListener('click', e => { if (menu.classList.contains('is-open') && !e.target.closest('#nav')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { closeMenu(); burger.focus(); } });

  /* Cartão 3D da fachada: rolagem + mouse */
  const hero = $('#inicio'), card = $('#card'), stage = $('#stage'), text = $('.hero__text'), sky = $('.hero__sky');
  let p = 0, tx = 0, ty = 0, cx = 0, cy = 0;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const onScroll = () => {
    p = clamp(scrollY / (hero.offsetHeight * 0.8));
    nav.classList.toggle('is-solid', scrollY > 40);
  };
  const frame = () => {
    cx += (tx - cx) * .08; cy += (ty - cy) * .08;
    const e = 1 - Math.pow(1 - p, 3);
    card.style.transform = `translateY(${12 - e * 12}%) rotateX(${18 - e * 18 + cy}deg) rotateY(${cx}deg) scale(${.92 + e * .12})`;
    text.style.transform = `translateY(${p * -60}px)`; text.style.opacity = 1 - p * 1.1;
    sky.style.transform = `translateY(${scrollY * .25}px)`;
    requestAnimationFrame(frame);
  };
  if (!reduce) {
    addEventListener('scroll', onScroll, { passive: true });
    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tx = x * 8; ty = -y * 5; stage.classList.add('is-active');
    });
    hero.addEventListener('pointerleave', () => { tx = ty = 0; stage.classList.remove('is-active'); });
    frame();
  } else { card.style.transform = 'none'; }
  onScroll();

  /* Próximo culto dinâmico + contagem + ao vivo (ter/sáb/dom, até 2h) */
  const services = [...document.querySelectorAll('#services li')].map(li => {
    const [h,m]=li.dataset.time.split(':').map(Number);
    return {li,day:+li.dataset.day,h,m,live:li.dataset.live==='1',name:li.querySelector('b').textContent};
  });
  const dayNames=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
  const pad=n=>String(n).padStart(2,'0');
  const updateNext=()=>{
    const now=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Sao_Paulo'}));
    const occ=[];
    services.forEach(s=>{for(let add=0;add<8;add++){const d=new Date(now);d.setDate(now.getDate()+add);if(d.getDay()!==s.day)continue;d.setHours(s.h,s.m,0,0);occ.push({s,start:d});}});
    occ.sort((a,b)=>a.start-b.start);
    const live=occ.find(o=>o.s.live&&now>=o.start&&now<new Date(o.start.getTime()+2*3600e3));
    const next=occ.find(o=>o.start>now);
    const cur=live||next; if(!cur)return;
    services.forEach(s=>s.li.classList.toggle('is-next',s===cur.s));
    const panel=$('#next-service'),label=$('#next-label'),name=$('#next-name'),when=$('#next-when'),cd=$('#countdown'),btn=$('#live-btn');
    name.textContent=cur.s.name;
    const hour=cur.s.m?`${cur.s.h}h${pad(cur.s.m)}`:`${cur.s.h}h`;
    if(live){
      panel.classList.add('is-live');label.innerHTML='<span class="live-dot"></span> Estamos ao vivo agora';
      when.textContent=`${dayNames[cur.s.day]} · ${hour} · transmissão no Facebook`;
      cd.hidden=true;btn.hidden=false;$('#nextService').textContent='Estamos ao vivo agora';
    }else{
      panel.classList.remove('is-live');label.textContent='Próximo culto';
      const diff=cur.start-now, today=cur.start.toDateString()===now.toDateString();
      const tom=new Date(now);tom.setDate(now.getDate()+1);
      const dayTxt=today?'Hoje':cur.start.toDateString()===tom.toDateString()?'Amanhã':dayNames[cur.s.day];
      when.textContent=`${dayTxt} · ${hour}${cur.s.live?' · com transmissão ao vivo no Facebook':' · presencial na igreja'}`;
      $('#nextService').textContent=`Próximo: ${cur.s.name} — ${dayTxt.toLowerCase()} às ${hour}`;
      btn.hidden=true;cd.hidden=false;
      const sec=Math.max(0,Math.floor(diff/1000));
      const days=Math.floor(sec/86400);$('#cd-days').textContent=days;$('#cd-days-wrap').hidden=days===0;$('#cd-days-label').textContent=days===1?'dia':'dias';
      $('#cd-hours').textContent=pad(Math.floor(sec%86400/3600));
      $('#cd-minutes').textContent=pad(Math.floor(sec%3600/60));
      $('#cd-seconds').textContent=pad(sec%60);
    }
  };
  updateNext();setInterval(updateNext,1000);

  /* Sermões: página do Facebook */
  const feed = $('#fbFeed');
  const loadFeed = () => {
    const w = Math.max(280, Math.min(500, feed.clientWidth || 500));
    const f = document.createElement('iframe');
    f.title = 'Página da igreja no Facebook'; f.loading = 'lazy'; f.allow = 'encrypted-media; picture-in-picture';
    f.src = `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(feed.dataset.page)}&tabs=timeline&width=${w}&height=600&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false`;
    feed.replaceChildren(f);
  };
  new IntersectionObserver((es, o) => es[0].isIntersecting && (loadFeed(), o.disconnect()), { rootMargin: '300px' }).observe(feed);

  /* Galeria + ampliação */
  const shots = [...document.querySelectorAll('.gal__item img')], lb = $('#lightbox'), lbImg = $('#lbImg'), lbCount = $('#lbCount');
  let cur = 0;
  const show = i => { cur = (i + shots.length) % shots.length; lbImg.src = shots[cur].src; lbImg.alt = shots[cur].alt; lbCount.textContent = `${cur + 1} / ${shots.length}`; };
  shots.forEach((im, i) => im.parentElement.addEventListener('click', () => { show(i); lb.showModal(); }));
  $('.lb__x').addEventListener('click', () => lb.close());
  $('.lb__prev').addEventListener('click', () => show(cur - 1));
  $('.lb__next').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });

  /* ===== Contatos (WhatsApp) — usados no formulário de oração. Os botões do HTML já têm o número no link. ===== */
  const WA = { pastor: '5544999169739', pastora: '5544998977593' };

  /* Palavra da semana: 12 frases, ordem sorteada a cada ciclo, troca toda segunda-feira (horário de Brasília) */
  const FRASES = [ // texto: opcional, cole aqui o versículo na NVT se quiser exibi-lo
    { f: 'Confie no Senhor de todo o coração: Ele conhece o caminho melhor do que você.', r: 'Provérbios 3:5-6', t: '' },
    { f: 'Não carregue sozinho o peso do dia. Entregue a Deus o que está além das suas forças.', r: '1 Pedro 5:7', t: '' },
    { f: 'Escolha a coragem hoje. Deus já foi à sua frente.', r: 'Josué 1:9', t: '' },
    { f: 'Quem começa o dia na Palavra caminha com direção.', r: 'Salmos 119:105', t: '' },
    { f: 'Sua fé não precisa ser grande. Precisa estar em Jesus.', r: 'Mateus 17:20', t: '' },
    { f: 'Perdoar é uma decisão que liberta primeiro quem perdoa.', r: 'Colossenses 3:13', t: '' },
    { f: 'Permaneça em Jesus: longe d’Ele, nenhum esforço dá fruto.', r: 'João 15:5', t: '' },
    { f: 'Na ansiedade, ore. A paz de Deus guarda a sua mente e o seu coração.', r: 'Filipenses 4:6-7', t: '' },
    { f: 'Deus não desistiu de você: Ele termina a obra que começou.', r: 'Filipenses 1:6', t: '' },
    { f: 'Ame a sua família com atitudes: presença, paciência e palavras que edificam.', r: '1 Coríntios 13:4-7', t: '' },
    { f: 'Seja grato. A gratidão abre os olhos para ver o que Deus já fez.', r: '1 Tessalonicenses 5:18', t: '' },
    { f: 'Seja luz hoje: a sua vida é a Bíblia que muita gente vai ler.', r: 'Mateus 5:16', t: '' },
  ];
  (() => {
    const day = Math.floor((Date.now() - 3 * 36e5) / 864e5), wk = Math.floor((day - 4) / 7), n = FRASES.length;
    let s = Math.floor(wk / n) + 1; const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const order = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
    const it = FRASES[order[((wk % n) + n) % n]];
    const f = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' }), a = new Date((wk * 7 + 4) * 864e5), b = new Date((wk * 7 + 10) * 864e5);
    const same = a.getUTCMonth() === b.getUTCMonth();
    $('#devWeek').textContent = `Semana de ${same ? a.getUTCDate() : f.format(a)} a ${f.format(b)}`;
    $('#devPhrase').textContent = it.f; $('#devRef').textContent = it.r + ' (NVT)';
    $('#devLink').href = `https://www.biblegateway.com/passage/?search=${encodeURIComponent(it.r)}&version=NVT`;
    if (it.t) { $('#devText').textContent = it.t; $('#devText').hidden = false; }
  })();

  /* Pedido de oração -> WhatsApp */
  $('#prayForm').addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(e.target), v = k => (d.get(k) || '').toString().trim();
    const err = $('#prayErr');
    if (!v('nome') && !v('tel') && !v('tipo') && !v('pedido')) { err.hidden = false; return; }
    err.hidden = true;
    const linhas = ['Pedido de oração (enviado pelo site)'];
    if (v('nome')) linhas.push(`Nome: ${v('nome')}`);
    if (v('tel')) linhas.push(`Telefone: ${v('tel')}`);
    if (v('tipo')) linhas.push(`Tipo: ${v('tipo')}`);
    if (v('pedido')) linhas.push(`Pedido: ${v('pedido')}`);
    window.open(`https://wa.me/${WA[v('para')] || WA.pastor}?text=${encodeURIComponent(linhas.join('\n'))}`, '_blank', 'noopener');
  });

  /* Copiar chave Pix */
  const cp = $('#copyPix');
  cp.addEventListener('click', async () => {
    const chave = '04668530000163';
    try { await navigator.clipboard.writeText(chave); }
    catch { const t = document.createElement('textarea'); t.value = chave; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    cp.textContent = 'Chave copiada!'; setTimeout(() => cp.textContent = 'Copiar chave Pix', 2200);
  });

  /* Revelar ao rolar */
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .15 });
  document.querySelectorAll('.services li,.next__panel,.about__grid>*,.person,.mcard,.ser__intro,.ser__feed,.visit__grid>*,[data-rv]').forEach(el => { el.classList.add('rv'); io.observe(el); });
})();

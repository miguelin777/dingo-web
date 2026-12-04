// DINGO, la página. Todo se mueve con el scroll: la ruta de arriba, el reloj, la noche que se vuelve día
// y el video de los últimos 50 metros, que avanza al ritmo del dedo. Sin librerías.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const raiz = document.documentElement;
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chico = matchMedia('(max-width: 860px)');

  // ---------------------------------------------------------------- titulares por palabras
  function partir(el) {
    let i = 0;
    const caja = (h) => `<span class="pw"><span style="--i:${i++}">${h}</span></span>`;
    const palabras = (t) => t.trim().split(/\s+/).filter(Boolean);
    // Las frases con acento también se parten por palabra, para que puedan bajar de renglón en celular.
    el.innerHTML = [...el.childNodes]
      .map((n) => (n.nodeType === 3 ? palabras(n.textContent).map(caja).join(' ') : n.children.length ? caja(n.outerHTML) : palabras(n.textContent).map((w) => caja(`<span class="${n.className}">${w}</span>`)).join(' ')))
      .join(' ');
  }
  $$('.sube-al-cargar, [data-sube]').forEach(partir);
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.setAttribute(e.target.hasAttribute('data-sube') ? 'data-sube' : 'data-entra', 'ya');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -9% 0px' });
  $$('[data-sube], [data-entra]').forEach((el) => {
    if (calma || el.getBoundingClientRect().top < innerHeight * 0.94) return;
    el.setAttribute(el.hasAttribute('data-sube') ? 'data-sube' : 'data-entra', 'listo');
    io.observe(el);
  });

  // ---------------------------------------------------------------- cifras de rodillo
  $$('.rd-grupo').forEach((g) => {
    g.innerHTML = [...g.dataset.valor].map((d, i) => `<span class="rd"><span style="--n:${d};--i:${i}">${[...'0123456789'].map((n) => `<i>${n}</i>`).join('')}</span></span>`).join('');
    g.setAttribute('aria-label', g.dataset.valor);
    if (calma) return void (g.dataset.rueda = 'ya');
    new IntersectionObserver(([e], o) => {
      if (e.isIntersecting) {
        g.dataset.rueda = 'ya';
        o.disconnect();
      }
    }, { rootMargin: '0px 0px -12% 0px' }).observe(g);
  });

  // ---------------------------------------------------------------- cinta que acelera con el scroll
  let vel = 0;
  $$('.cinta').forEach((c) => {
    const a = c.getAnimations()[0];
    if (!a || calma) return;
    let rate = 1;
    (function tick() {
      rate += (1 + Math.min(Math.abs(vel) / 650, 3.6) - rate) * 0.1;
      a.playbackRate = rate;
      requestAnimationFrame(tick);
    })();
  });

  // ---------------------------------------------------------------- manifiesto que se enciende
  const man = $('#manifiesto');
  let palabras = [];
  if (man && !calma) {
    man.innerHTML = man.textContent.trim().split(/\s+/).map((w) => `<span style="opacity:.16">${w}</span>`).join(' ');
    palabras = [...man.children];
  }

  // ---------------------------------------------------------------- video de los pasos (avanza con el scroll)
  const pv = $('#pasos-video');
  const pista = $('#pasos');
  const lista = $$('#pasos-lista li');
  const cortes = lista.map((li) => +li.dataset.t);
  let meta = 0;
  let va = 0;
  let dur = 0;
  if (pv) {
    pv.src = chico.matches ? pv.dataset.v : pv.dataset.h;
    pv.addEventListener('loadedmetadata', () => (dur = pv.duration || 0));
    if (calma) {
      pv.controls = true;
      pv.loop = true;
    } else {
      // En iPhone el video no pinta cuadros hasta que alguien lo toca una vez.
      addEventListener('touchstart', () => pv.play().then(() => pv.pause()).catch(() => {}), { once: true, passive: true });
      (function sigue() {
        va += (meta - va) * 0.16;
        if (dur && Math.abs(pv.currentTime - va * dur) > 0.03 && !pv.seeking) pv.currentTime = clamp(va * dur, 0, dur - 0.05);
        requestAnimationFrame(sigue);
      })();
    }
    lista.forEach((li, i) => li.addEventListener('click', () => {
      const r = pista.getBoundingClientRect();
      scrollTo({ top: scrollY + r.top + (cortes[i] + 0.02) * (r.height - innerHeight), behavior: calma ? 'auto' : 'smooth' });
    }));
  }

  // ---------------------------------------------------------------- el scroll manda
  const barra = $('.barra');
  const ruta = $('.ruta');
  const reloj = $('#reloj');
  const relojNum = $('#reloj-num');
  const relojTxt = $('#reloj-txt');
  const tarde = $('#tarde');
  const tardeNum = $('#tarde-num');
  const amanece = $('#amanece');
  const principal = $('main');
  const piezas = $$('[data-flota]');
  const renglones = $$('[data-cruza]');
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let ult = scrollY;
  let ultT = performance.now();
  let quieto;

  function pinta() {
    const y = scrollY;
    const vh = innerHeight;
    const ahora = performance.now();
    vel += (((y - ult) / Math.max(1, ahora - ultT)) * 1000 - vel) * 0.3;
    // la ruta de arriba y el perrito
    raiz.style.setProperty('--avance', clamp(y / Math.max(1, raiz.scrollHeight - vh)).toFixed(4));
    ruta.classList.add('corre');
    clearTimeout(quieto);
    quieto = setTimeout(() => {
      ruta.classList.remove('corre');
      vel = 0;
    }, 140);
    // la barra
    barra.classList.toggle('solida', y > 24);
    if (y > 260 && y > ult + 6) barra.classList.add('oculta');
    else if (y < ult - 6 || y <= 260) barra.classList.remove('oculta');
    ult = y;
    ultT = ahora;
    // de noche a de día
    const ra = amanece.getBoundingClientRect();
    const dia = calma ? (ra.top < vh * 0.4 ? 1 : 0) : clamp(-ra.top / Math.max(1, (ra.height - vh) * 0.72));
    raiz.style.setProperty('--dia', dia.toFixed(3));
    const finMain = principal.getBoundingClientRect().bottom;
    void finMain;
    const esc = document.getElementById('escenario');
    if (esc) raiz.style.setProperty('--esc', lerp(0.86, 1, clamp((vh * 1.02 - esc.getBoundingClientRect().top) / (vh * 0.7))).toFixed(3));
    // el manifiesto
    if (palabras.length) {
      const r = man.getBoundingClientRect();
      const prog = clamp((vh - r.top) / (vh + r.height));
      palabras.forEach((s, i) => {
        const ini = 0.26 + (0.42 - 0.14) * (i / Math.max(1, palabras.length - 1));
        s.style.opacity = (0.16 + 0.84 * clamp((prog - ini) / 0.14)).toFixed(2);
      });
    }
    // "Tarde."
    const rt = tarde.getBoundingClientRect();
    const rojez = clamp((vh * 0.9 - rt.top) / (vh * 0.75));
    tarde.style.setProperty('--rojez', rojez.toFixed(3));
    // los pasos
    const rp = pista.getBoundingClientRect();
    const paso = clamp(-rp.top / Math.max(1, rp.height - vh));
    meta = paso;
    raiz.style.setProperty('--paso', paso.toFixed(3));
    let cual = -1;
    cortes.forEach((c, i) => {
      if (paso >= c - 0.02) cual = i;
    });
    if (rp.top > vh * 0.5) cual = -1;
    lista.forEach((li, i) => {
      li.classList.toggle('activo', i === cual);
      li.classList.toggle('hecho', i < cual);
    });
    // el reloj: se acaba en "Tarde", vuelve a empezar de día y termina a tiempo
    const entregado = paso >= 0.86;
    const yaDia = dia >= 0.5;
    let seg;
    reloj.classList.remove('apuro', 'tarde', 'bien');
    if (entregado) {
      reloj.classList.add('bien');
      relojNum.textContent = '3:42';
      relojTxt.textContent = 'a tiempo';
    } else if (yaDia) {
      seg = lerp(300, 222, clamp(paso / 0.86));
      relojNum.textContent = mmss(seg);
      relojTxt.textContent = 'para entregar';
    } else if (rojez < 0.5) {
      const total = Math.max(1, y + rt.top - vh * 0.52);
      seg = lerp(300, 0, clamp(y / total));
      relojNum.textContent = mmss(seg);
      relojTxt.textContent = 'para entregar';
      if (seg < 90) reloj.classList.add('apuro');
    } else {
      const tras = clamp((vh * 0.52 - rt.top) / Math.max(1, ra.top - rt.top + vh * 0.2));
      const t = `+${mmss(lerp(4, 171, clamp(tras * 1.6)))}`;
      reloj.classList.add('tarde');
      relojNum.textContent = t;
      relojTxt.textContent = 'tarde';
      tardeNum.textContent = t;
    }
    // tarjetas que flotan y renglones que cruzan
    piezas.forEach((p) => {
      const r = p.parentElement.getBoundingClientRect();
      p.style.setProperty('--flota', ((r.top + r.height / 2 - vh / 2) * +p.dataset.flota).toFixed(1));
    });
    renglones.forEach((p) => {
      const r = p.getBoundingClientRect();
      const k = clamp((vh - r.top) / (vh + r.height));
      p.style.setProperty('--cruce', ((k - 0.5) * +p.dataset.cruza * Math.min(innerWidth, 1400) * 0.5).toFixed(1));
    });
  }
  let pedido = false;
  const pide = () => {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => {
      pedido = false;
      pinta();
    });
  };
  addEventListener('scroll', pide, { passive: true });
  addEventListener('resize', pide);
  pinta();

  // ---------------------------------------------------------------- el video completo
  const cine = $('#cine');
  const cv = $('#cine-video');
  const play = $('#cine-play');
  if (cv) {
    const pon = () => (cv.poster = chico.matches ? cv.dataset.pv : cv.dataset.ph);
    pon();
    chico.addEventListener('change', () => {
      if (!cv.src) pon();
    });
    play.addEventListener('click', () => {
      if (!cv.src) cv.src = chico.matches ? cv.dataset.v : cv.dataset.h;
      cv.controls = true;
      cv.play();
    });
    cv.addEventListener('play', () => cine.classList.add('sonando'));
    cv.addEventListener('ended', () => cine.classList.remove('sonando'));
  }

  // ---------------------------------------------------------------- teléfonos con video: corren solo mientras se ven
  const teles = $$('.tel video');
  if (calma) {
    teles.forEach((v) => {
      v.removeAttribute('autoplay');
      v.pause();
      v.controls = true;
    });
  } else if (teles.length) {
    const ve = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) e.target.play().catch(() => {});
      else e.target.pause();
    }), { threshold: 0.15 });
    teles.forEach((v) => ve.observe(v));
  }

  // ---------------------------------------------------------------- cursor, botones magnéticos y el marco que se inclina
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calma) {
    const p = $('.cur-punto');
    const a = $('.cur-aro');
    const imanes = $$('[data-magnetic]');
    const marco = $('#marco-inicio');
    let x = 0;
    let yy = 0;
    let ax = 0;
    let ay = 0;
    addEventListener('pointermove', (e) => {
      x = e.clientX;
      yy = e.clientY;
      p.style.opacity = a.style.opacity = 1;
      p.style.transform = `translate(${x}px,${yy}px)`;
      a.classList.toggle('link', !!e.target.closest('a,button,li[data-t]'));
      const m = e.target.closest('[data-magnetic]');
      imanes.forEach((el) => {
        if (el !== m) return void (el.style.transform = '');
        const b = el.getBoundingClientRect();
        el.style.transform = `translate(${(x - (b.left + b.width / 2)) * 0.28}px,${(yy - (b.top + b.height / 2)) * 0.32}px)`;
      });
      if (marco) {
        marco.style.setProperty('--ry', `${lerp(-11, -3, x / innerWidth).toFixed(2)}deg`);
        marco.style.setProperty('--rx', `${lerp(6, 0, yy / innerHeight).toFixed(2)}deg`);
      }
    }, { passive: true });
    (function sigue() {
      ax += (x - ax) * 0.18;
      ay += (yy - ay) * 0.18;
      a.style.transform = `translate(${ax}px,${ay}px)`;
      requestAnimationFrame(sigue);
    })();
  }
})();

{
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)],
    lim = (n) => Math.min(1, Math.max(0, n));
  const calm = matchMedia('(prefers-reduced-motion:reduce)'),
    ease = 'cubic-bezier(.2,.7,.2,1)';

  // 1. 拡大表示：前へ、次へ、矢印キー、横スワイプで作品を順に見られる
  const d = $('#box'),
    big = d.querySelector('img'),
    zs = all('.z');
  let at = 0,
    sx = 0;
  const show = (k, dir) => {
    at = (k + zs.length) % zs.length;
    const s = zs[at].querySelector('img');
    big.src = s.src;
    big.alt = s.alt;
    d.classList.toggle('tall', s.getAttribute('height') > s.getAttribute('width') * 2);
    d.querySelector('figure').scrollTop = 0;
    d.querySelector('p').textContent = s.alt + '（' + (at + 1) + ' / ' + zs.length + '）';
    if (!calm.matches)
      big.animate(
        [
          { transform: dir ? `translateX(${dir * 60}px)` : 'scale(.94)', opacity: 0.2 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 450, easing: ease },
      );
  };
  zs.forEach((z, k) =>
    z.addEventListener('click', () => {
      show(k, 0);
      d.showModal();
      d.querySelector('figure').scrollTop = 0;
      cur.classList.remove('on');
    }),
  );
  $('#prev').onclick = () => show(at - 1, -1);
  $('#next').onclick = () => show(at + 1, 1);
  $('#shut').onclick = () => d.close();
  d.querySelector('figure').onclick = () => d.close();
  d.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1, -1);
    if (e.key === 'ArrowRight') show(at + 1, 1);
  });
  d.addEventListener(
    'touchstart',
    (e) => {
      sx = e.touches[0].clientX;
    },
    { passive: true },
  );
  d.addEventListener('touchend', (e) => {
    const m = e.changedTouches[0].clientX - sx;
    if (Math.abs(m) > 60) show(at + (m < 0 ? 1 : -1), m < 0 ? 1 : -1);
  });

  // メニューを押すと、行き先の名前が書かれた幕が下から上がり、移動してから上へ抜ける
  const veil = $('#veil');
  let busy = false;
  all('nav a').forEach((a) =>
    a.addEventListener('click', async (e) => {
      if (calm.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (busy) return;
      busy = true;
      const sec = $(a.hash),
        h = sec.querySelector('h2'),
        p = veil.querySelector('p');
      p.replaceChildren(
        ...[...h.querySelector('span').textContent].map((c) =>
          Object.assign(document.createElement('span'), { textContent: c }),
        ),
      );
      veil.querySelector('small').textContent = h.querySelector('small').textContent;
      veil.classList.toggle('inv', !!sec.closest('.dark'));
      veil.style.visibility = 'visible';
      const io = { easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' };
      [...p.children].forEach((c, k) =>
        c.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], {
          duration: 600,
          delay: 260 + k * 22,
          easing: ease,
          fill: 'both',
        }),
      );
      try {
        await veil.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], {
          ...io,
          duration: 600,
        }).finished;
        scrollTo({ top: h.getBoundingClientRect().top + scrollY - 130, behavior: 'instant' });
        try {
          history.replaceState(null, '', a.hash);
        } catch {}
        await new Promise((k) => setTimeout(k, 480));
        await veil.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], {
          ...io,
          duration: 650,
        }).finished;
      } finally {
        veil.getAnimations().forEach((n) => n.cancel());
        veil.style.visibility = '';
        busy = false;
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    }),
  );

  // 2. 作品の上でカーソルが「拡大」の丸に変わる
  const cur = $('#cur');
  let cx = 0,
    cy = 0,
    tx = 0,
    ty = 0,
    run = false;
  const chase = () => {
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    cur.style.translate = cx + 'px ' + cy + 'px';
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3) requestAnimationFrame(chase);
    else run = false;
  };
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && !calm.matches) {
    document.documentElement.classList.add('fine');
    addEventListener(
      'pointermove',
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        const on = !d.open && !!e.target.closest?.('.z');
        if (on && !cur.classList.contains('on')) {
          cx = tx;
          cy = ty;
        }
        cur.classList.toggle('on', on);
        if (!run) {
          run = true;
          requestAnimationFrame(chase);
        }
      },
      { passive: true },
    );
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  }

  // 3. 最初の画面：カーソルを動かした跡に作品が現れて消える
  const hero = $('.hero'),
    trail = $('.trail'),
    pics = ['z8-a', 'p2', 'mignon-a', 's1', 'hands-b', 'saga-b', 'pan-a', 'p3'].map((n) => {
      const i = new Image();
      i.src = 'img/t-' + n + '.jpg';
      i.alt = '';
      return i;
    });
  let tn = 0,
    lx = -999,
    ly = -999;
  const drop = (x, y) => {
    const i = pics[tn++ % pics.length].cloneNode();
    trail.append(i);
    const w = i.offsetWidth || 180,
      h = (i.naturalHeight / i.naturalWidth) * w || w;
    i.style.left = x - w / 2 + 'px';
    i.style.top = y - h / 2 + 'px';
    i.animate(
      [
        { transform: 'scale(.7)', clipPath: 'inset(50%)' },
        { transform: 'none', clipPath: 'inset(0)', offset: 0.25 },
        { transform: 'none', clipPath: 'inset(0)', offset: 0.7 },
        { transform: 'translateY(-24px)', clipPath: 'inset(0 0 100% 0)' },
      ],
      { duration: 1500, easing: ease },
    ).onfinish = () => i.remove();
  };
  hero.addEventListener(
    'pointermove',
    (e) => {
      if (calm.matches || e.pointerType === 'touch') return;
      const b = hero.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top;
      if (Math.hypot(x - lx, y - ly) > 110) {
        lx = x;
        ly = y;
        drop(x, y);
      }
    },
    { passive: true },
  );
  hero.addEventListener('pointerdown', (e) => {
    if (calm.matches || e.pointerType !== 'touch') return;
    const b = hero.getBoundingClientRect();
    drop(e.clientX - b.left, e.clientY - b.top);
  });
  if (!calm.matches)
    [0.16, 0.36, 0.56, 0.76].forEach((p, k) =>
      setTimeout(
        () => {
          if (scrollY < 200) drop(hero.clientWidth * p, hero.clientHeight * (k % 2 ? 0.52 : 0.34));
        },
        1100 + k * 230,
      ),
    );

  // 4. 映像：場面を切り替えて再生。画面に入ると始まり、外れると止まる
  const st = all('.stage img'),
    th = all('.th button'),
    pb = $('#play');
  let fr = 0,
    tm = 0,
    held = calm.matches;
  const cut = (k) => {
    fr = (k + st.length) % st.length;
    st.forEach((i, n) => i.classList.toggle('on', n === fr));
    th.forEach((b, n) =>
      n === fr ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'),
    );
  };
  const go = (on) => {
    clearInterval(tm);
    tm = on ? setInterval(() => cut(fr + 1), 1100) : 0;
    pb.textContent = on ? '停止' : '再生';
  };
  pb.onclick = () => {
    held = !!tm;
    go(!tm);
  };
  th.forEach(
    (b, k) =>
      (b.onclick = () => {
        held = true;
        go(false);
        cut(k);
      }),
  );
  cut(0);
  new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        if (!held && !tm) go(true);
      } else if (tm) go(false);
    },
    { threshold: 0.4 },
  ).observe($('.stage'));

  // 5. スクロール：大きな画像は左右に開き、ほかの作品は定位置に収まる。文字は最初から表示
  const els = all('[data-m]').map((el) => [
    el,
    el.firstElementChild,
    el.classList.contains('full') ||
      (el.matches('article>.z:first-child') && !el.closest('.logos')),
  ]);
  const links = all('nav a'),
    secs = links.map((a) => $(a.hash));
  let wait = false,
    last = -1;
  const draw = () => {
    wait = false;
    const vh = innerHeight;
    for (const [el, g, open] of els) {
      const r = el.getBoundingClientRect();
      if (calm.matches) {
        g.style.translate = 'none';
        el.style.clipPath = 'none';
        continue;
      }
      if (r.bottom < -80 || r.top > vh + 80) continue;
      const m = el.dataset.m;
      if (open) {
        const p = lim((vh - r.top) / (vh * 0.75));
        el.style.clipPath = 'inset(0 ' + (16 * (1 - p) ** 1.5).toFixed(2) + '%)';
      }
      if (m === 'par')
        g.style.translate = '0 ' + (-15.2 * lim((vh - r.top) / (vh + r.height))).toFixed(2) + '%';
      else if (m === 'x')
        g.style.translate = (9 * (1 - lim((vh - r.top) / (vh * 0.7))) ** 2).toFixed(2) + 'vw 0';
      else if (!open)
        g.style.translate =
          '0 ' + (44 * (1 - lim((vh - r.top) / (vh * 0.5))) ** 2).toFixed(1) + 'px';
    }
    let now = -1;
    secs.forEach((s, k) => {
      if (s.getBoundingClientRect().top < vh * 0.4) now = k;
    });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = secs.length - 1;
    links.forEach((a, k) => {
      if (k === now && scrollY > 40) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    if (now !== last) {
      last = now;
      const n = links[0].parentNode,
        a = links[Math.max(0, now)];
      n.scrollTo({
        left: a.offsetLeft - n.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2,
        behavior: calm.matches ? 'auto' : 'smooth',
      });
    }
  };
  const ask = () => {
    if (!wait) {
      wait = true;
      requestAnimationFrame(draw);
    }
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  calm.addEventListener('change', ask);
  draw();
}

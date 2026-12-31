// The same viewport-wide field sits behind every section.
(() => {
  const field = document.querySelector('.particles');
  if (!field) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, strength: 0, last: -Infinity };
  const dots = [];
  let width, height, radius, frame = 0, last = 0, clock = 0;
  let interval = 1000 / 60, slowFrames = 0;

  // Stratify the initial positions so the first frame already fills the sky.
  function addDot(i) {
    const node = document.createElement('i');
    const depth = Math.random();
    const size = 5 + 13 * depth * depth;
    node.style.width = node.style.height = size + 'px';
    field.append(node);
    dots.push({
      node, depth, half: size / 2,
      x: (i * .618034 + Math.random() * .058) % 1,
      y: (i * .414214 + Math.random() * .085) % 1,
      phase: 2 * Math.PI * Math.random(), drift: 0.34 + .29 * Math.random(),
      speed: 10 + depth * 18 + Math.random() * 5, pushX: 0, pushY: 0
    });
  }

  function paint(dt, now) {
    clock += dt;
    const ease = 1 - Math.exp(-dt * 6);
    pointer.strength = reduced.matches ? 0 : Math.exp(-Math.max(0, now - pointer.last - 110) / 360);
    for (const dot of dots) {
      const { phase, depth, node } = dot;
      dot.y -= dt * dot.speed / height;
      if (dot.y < 0) dot.y += 1;
      const sway = Math.sin(clock * dot.drift + phase);
      const x = dot.x * width + sway * Math.min(28, width * .035) * (.4 + depth);
      const y = dot.y * height;
      let tx = 0, ty = 0;
      if (pointer.strength > .01) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < radius) {
          const proximity = 1 - distance / radius;
          const push = proximity * proximity * (3 - 2 * proximity) * pointer.strength *
                       radius * (.26 + depth * .23);
          tx = push * dx / (distance + 20);
          ty = push * (.46 * dy / (distance + 20) - .59);
        }
      }
      dot.pushX += (tx - dot.pushX) * ease;
      dot.pushY += (ty - dot.pushY) * ease;
      const px = x + dot.pushX, py = y + dot.pushY;
      const fade = Math.max(0, Math.min(1, py / 85, (height - py) / 90, px / 48, (width - px) / 48));
      const shimmer = .9 + .1 * Math.sin(clock * 1.6 + phase);
      node.style.opacity = (fade * shimmer * (.33 + depth * .53)).toFixed(3);
      node.style.transform = 'translate3d(' + (px - dot.half).toFixed(2) + 'px,' +
                            (py - dot.half).toFixed(2) + 'px,0)';
    }
  }

  function tick(now) {
    if (reduced.matches || document.hidden) return;
    const delta = now - last;
    if (delta >= interval - 1) {
      // If the device is struggling, halve the update rate without changing speed.
      if (last && interval < 30) {
        slowFrames = delta > 28 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames >= 10) interval = 1000 / 30;
      }
      paint(last ? Math.min(delta, 80) / 1000 : 0, now);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = slowFrames = 0;
    interval = 1000 / 60;
    pointer.last = -Infinity;
    if (document.hidden) return;
    width = Math.max(1, field.clientWidth);
    height = Math.max(1, field.clientHeight);
    radius = Math.min(310, height * .35, width * .42);
    const count = Math.min(96, Math.max(26, Math.round(65 * Math.pow(width * height / 1360000, .66))));
    while (dots.length < count) addDot(dots.length);
    while (dots.length > count) dots.pop().node.remove();
    paint(0, performance.now());
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reduced.matches) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.last = performance.now();
  }, { passive: true });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  window.addEventListener('resize', sync);
  reduced.addEventListener('change', sync);
  sync();
})();

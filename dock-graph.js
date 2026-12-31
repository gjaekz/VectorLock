(() => {
  const dock = document.querySelector('.rail');
  const links = [...dock.querySelectorAll('a')];
  const mobile = matchMedia('(max-width: 800px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const expand = open => dock.classList.toggle('expanded', open && !mobile.matches);

  dock.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') expand(true); });
  dock.addEventListener('pointerleave', () => expand(dock.matches(':has(:focus-visible)')));
  dock.addEventListener('focusin', e => expand(e.target.matches(':focus-visible')));
  dock.addEventListener('focusout', e => { if (!dock.contains(e.relatedTarget)) expand(false); });
  dock.addEventListener('click', () => expand(false));
  dock.addEventListener('keydown', e => {
    const index = links.indexOf(e.target);
    if (e.key === 'Escape') return expand(false);
    const prev = mobile.matches ? 'ArrowLeft' : 'ArrowUp';
    const next = mobile.matches ? 'ArrowRight' : 'ArrowDown';
    const dest = { [prev]: index - 1, [next]: index + 1, Home: 0, End: links.length - 1 }[e.key];
    if (dest == null) return;
    e.preventDefault();
    links[(dest + links.length) % links.length].focus({preventScroll:true});
  });

  // Example offsets in pixels, sampled every 50 ms. No connection to the app.
  const feature = document.querySelector('#tracking');
  const panel = document.querySelector('.product');
  const chart = feature.querySelector('.sample');
  const summary = feature.querySelector('summary');
  const plot = chart.querySelector('.plot');
  const range = plot.querySelector('input');
  const guide = plot.querySelector('.guide');
  const [xValue,yValue] = chart.querySelectorAll('b');
  const time = chart.querySelector('time');
  const traces = chart.querySelector('.traces');
  const samples = Array.from({length:61}, (_,i) => {
    const t = i / 20;
    return [
      (6.6 * Math.sin(t*5.7) + 1.35 * Math.sin(t*14.8)) * Math.exp(-t*.52),
      (-4.2 * Math.sin(t*6.2) + .85 * Math.sin(t*13.8)) * Math.exp(-t*.53)
    ].map(n => Math.round(n*10)/10);
  });
  const point = (index,axis) => 100 - samples[index][axis]*10;
  function curve(axis) {
    // Limit tangents at each local extremum to avoid drawing false peaks.
    const delta = i => point(i+1,axis) - point(i,axis);
    const tangent = i => {
      if (!i || i === samples.length - 1) return 0;
      const a = delta(i-1), b = delta(i);
      return a*b > 0 ? 2*a*b/(a+b) : 0;
    };
    return samples.map((_,i) => {
      const x = i*10, y = point(i,axis);
      if (!i) return 'M0 '+y;
      return 'C'+(x-7)+' '+(point(i-1,axis)+.3*tangent(i-1))+' '+(x-3)+' '+
        (y-.3*tangent(i))+' '+x+' '+y;
    }).join(' ');
  }
  const line = curve(0);
  plot.querySelector('.xLine').setAttribute('d',line);
  plot.querySelector('.yLine').setAttribute('d',curve(1));
  plot.querySelector('.area').setAttribute('d',line+' L600 200 H0 Z');

  const signed = n => (n>0 ? '+' : '')+n.toFixed(1);
  function show(i) {
    const [x,y] = samples[i].map(signed);
    const label = (i/20).toFixed(2)+' s';
    xValue.textContent=x;
    yValue.textContent=y;
    time.textContent=label;
    guide.style.left=i/60*100+'%';
    guide.children[0].style.top=point(i,0)/2+'%';
    guide.children[1].style.top=point(i,1)/2+'%';
    range.value=i;
    range.setAttribute('aria-valuetext',label+', X '+x+' pixels, Y '+y+' pixels');
  }
  function stopReveal() {
    for (const el of [traces,guide]) el.getAnimations().forEach(a=>a.cancel());
  }
  function inspect(e) {
    if (e.type==='pointermove' && e.pointerType!=='mouse' && !e.buttons) return;
    stopReveal();
    const box=plot.getBoundingClientRect();
    show(Math.max(0,Math.min(60,Math.round((e.clientX-box.left)*60/box.width))));
  }
  range.addEventListener('pointermove',inspect);
  range.addEventListener('pointerdown',inspect);
  range.addEventListener('input',()=>{stopReveal();show(range.valueAsNumber)});
  range.addEventListener('focus',stopReveal);
  // On wide screens the plot moves before the accordion in the DOM.
  // Keep the keyboard sequence aligned with the selected feature.
  summary.addEventListener('keydown', e => {
    if (mobile.matches || !feature.open || e.key!=='Tab' || e.shiftKey) return;
    e.preventDefault();
    range.focus();
  });
  range.addEventListener('keydown', e => {
    if (mobile.matches || e.key!=='Tab') return;
    e.preventDefault();
    (e.shiftKey ? summary : feature.nextElementSibling.querySelector('summary')).focus();
  });
  function displayChart() {
    stopReveal();
    if (mobile.matches) feature.append(chart);
    else panel.append(chart);
    range.tabIndex=mobile.matches ? 0 : -1;
    chart.hidden=!feature.open;
    if (chart.hidden) return;
    show(60);
    if (!reduced.matches) {
      traces.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 -2% 0 0)'}],
        {duration:840,easing:'cubic-bezier(.22,.7,.25,1)'});
      guide.animate([{opacity:0},{opacity:1}],{delay:650,duration:190,fill:'backwards'});
    }
  }
  feature.addEventListener('toggle',displayChart);
  mobile.addEventListener('change',()=>{expand(false);displayChart()});
  reduced.addEventListener('change',stopReveal);
  displayChart();
})();

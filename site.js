const one = selector => document.querySelector(selector);
const film = one('#film');
const watch = one('#watch');
watch.onclick = () => {
  watch.hidden = true;
  film.hidden = false;
  film.focus({preventScroll:true});
  film.play().catch(() => {});
};
film.onended = () => {
  film.hidden = true;
  watch.hidden = false;
  watch.focus({preventScroll:true});
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const paused = new WeakSet();
const automatic = new WeakSet();
const observer = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) {
      if (!target.paused) automatic.add(target);
      target.pause();
    }
    else if (!reduce.matches && !paused.has(target)) target.play().catch(() => {});
  }
});
document.querySelectorAll('video[loop]').forEach(video => {
  video.onpause = () => {
    if (automatic.delete(video) || document.hidden) return;
    const box = video.getBoundingClientRect();
    if (box.height && box.bottom > 0 && box.top < innerHeight) paused.add(video);
  };
  video.onplay = () => paused.delete(video);
  observer.observe(video);
});
const reel = one('.hero video');
const motion = one('#motion');
function syncMotion(){
  motion.textContent = reel.paused ? '▶' : 'Ⅱ';
  motion.setAttribute('aria-label', reel.paused ? 'Play highlights' : 'Pause highlights');
}
reel.addEventListener('play',syncMotion);
reel.addEventListener('pause',syncMotion);
motion.onclick = () => reel.paused ? reel.play() : reel.pause();
syncMotion();
const links = [...document.querySelectorAll('nav a')];
function updateNav() {
  const active = links.filter(a => one(a.hash).getBoundingClientRect().top <= 105).pop();
  links.forEach(a => a === active ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll',updateNav,{passive:true});
updateNav();




document.querySelectorAll('.resources a:not([href])').forEach(link => {
  link.setAttribute('aria-disabled','true');
  link.title = 'Coming soon';
});

document.querySelectorAll('.figure-title button').forEach(button => {
  const map = document.getElementById(button.getAttribute('aria-controls'));
  button.onclick = () => {
    const zoomed = map.classList.toggle('zoomed');
    button.setAttribute('aria-pressed', String(zoomed));
    button.textContent = zoomed ? 'Fit diagram' : 'Zoom in';
    map.scrollTo(0, 0);
  };
});
// The three 9 × 9 sheets share the last movement from B_Goal, starting at 7.16 s.
function animateCoordination(map) {
  const cameras = [...map.querySelectorAll('.camera')].map(svg => svg.viewBox.baseVal);
  const sensors = [...map.querySelectorAll('.pressure')].flatMap((grid, side) =>
    [...grid.children].map((dot, i) => {
      const dx = Math.floor(i / 7) - 4 - (1 - 2 * side);
      const dy = i % 7 - 3;
      return {dot, weight: Math.exp(-dx * dx / 5 - dy * dy / 8)};
    })
  );
  function ease(t, start, end) {
    const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return u * u * (3 - 2 * u);
  }
  let previous = -1, pressure = -1;
  function draw(frame) {
    if (previous === frame) return;
    previous = frame;
    for (const box of cameras) {
      box.x = frame % 9 * box.width;
      box.y = Math.floor(frame / 9) * box.height;
    }
    const t = 7.16 + frame / 24;
    const force = ease(t, 8.05, 8.15) - ease(t, 9.65, 9.73);
    if (force === pressure) return;
    pressure = force;
    for (const {dot, weight} of sensors) {
      const z = force * weight;
      const mix = Math.min(1, z * 1.55);
      dot.setAttribute('r', 1.8 + 1.25 * z);
      dot.setAttribute('fill', 'rgb(' + [76 + 179 * mix, 94 + 84 * mix, 116 - 21 * mix].join(',') + ')');
    }
  }
  let visible = false, start, request;
  function tick(now) {
    start ??= now;
    // Hold the completed placement before resetting the scene.
    draw(Math.min(80, Math.floor((now - start) * 0.024) % 96));
    request = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);
    if (reduce.matches) draw(40);
    else if (visible && !document.hidden) {
      start = undefined;
      request = requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(map);
  reduce.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
}
animateCoordination(one('#goal-map'));

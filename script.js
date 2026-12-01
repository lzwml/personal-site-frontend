const buttons = document.querySelectorAll('[data-filter]');
const articles = document.querySelectorAll('[data-topic]');
buttons.forEach(button => button.addEventListener('click', () => {
  const filter = button.dataset.filter;
  buttons.forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
  articles.forEach(article => { article.hidden = filter !== 'all' && !article.dataset.topic.split(' ').includes(filter); });
}));

const bars = document.querySelector('.visualizer-bars');
if (bars) for (let i = 0; i < 42; i++) {
  const bar = document.createElement('span');
  const height = 20 + Math.round((Math.sin(i * .62) + 1) * 25 + Math.random() * 36);
  bar.style.setProperty('--bar-height', `${height}%`);
  bar.style.setProperty('--speed', `${.5 + Math.random() * .8}s`);
  bar.style.setProperty('--delay', `${-Math.random() * 1.2}s`);
  bars.append(bar);
}
const visualizer = document.querySelector('.visualizer');
const playButton = document.querySelector('#play-bars');
if (playButton) playButton.addEventListener('click', () => {
  const playing = visualizer.classList.toggle('is-playing');
  playButton.setAttribute('aria-pressed', String(playing));
  playButton.textContent = playing ? '暂停画面' : '让画面动起来';
});

const hero = document.querySelector('.hero');
const heroArt = document.querySelector('.hero-art');
if (hero && heroArt && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    hero.style.setProperty('--pointer-x', `${(x + .5) * 100}%`);
    hero.style.setProperty('--pointer-y', `${(y + .5) * 100}%`);
    heroArt.style.setProperty('--tilt-x', `${-y * 7}deg`);
    heroArt.style.setProperty('--tilt-y', `${x * 7}deg`);
  });
  hero.addEventListener('pointerleave', () => {
    heroArt.style.setProperty('--tilt-x', '0deg');
    heroArt.style.setProperty('--tilt-y', '0deg');
  });
}

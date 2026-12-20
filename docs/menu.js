'use strict';
const sources = {
  dive: 'https://p3re.jp/en/resources/img/top/fv_movie1_bef3ec38c6b4ba869207fc85cf95bc78.mp4',
  loop: 'https://p3re.jp/en/resources/img/top/fv_movie2_1aaf21a0de60678450744da0dbaf9ef4.mp4'
};
const labels = { dive: '01 / DIVE', loop: '02 / SUBMERGED', workshop: '03 / AFTER SCHOOL' };
const atelier = 'https://www.youtube-nocookie.com/embed/wlAaL9xUz-w?rel=0';
const workshop = 'https://steamcommunity.com/sharedfiles/filedetails/?id=3380824007';
const buttons = [...document.querySelectorAll('.scene')];
const tabs = [...document.querySelectorAll('.tabs button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const video = document.getElementById('scene-video');
const player = document.getElementById('workshop-player');
const motion = document.getElementById('motion');
const tag = document.getElementById('scene-tag');
const message = document.getElementById('media-note');
const credit = document.getElementById('scene-credit');
let selected = 'loop';
let request = 0;
function note(text) {
  message.textContent = text;
  message.hidden = !text;
}
function updateMotionLabel() {
  motion.textContent = video.paused ? 'Play' : 'Pause';
}
function setCredit(key) {
  const a = document.createElement('a');
  if (key === 'workshop') {
    a.href = workshop;
    a.textContent = 'CatchallVirus on Steam Workshop';
    credit.replaceChildren('Animated scene by ', a, '.');
    const direct = document.createElement('a');
    direct.href = 'https://www.youtube.com/watch?v=wlAaL9xUz-w';
    direct.textContent = 'Open on YouTube';
    credit.append(' ', direct, '.');
  } else {
    a.href = sources[key];
    a.textContent = 'ATLUS';
    credit.replaceChildren('Official motion from ', a, '.');
  }
}
function showScene(key, play) {
  if (!Object.hasOwn(labels, key)) return;
  const current = ++request;
  selected = key;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.scene === key));
  tag.textContent = labels[key];
  setCredit(key);
  note('');
  if (key === 'workshop') {
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.hidden = true;
    motion.hidden = true;
    const iframe = document.createElement('iframe');
    iframe.title = 'Makoto and Aigis — animated art by CatchallVirus';
    iframe.src = atelier;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    player.replaceChildren(iframe);
    player.hidden = false;
    return;
  }
  player.replaceChildren();
  player.hidden = true;
  video.hidden = !play;
  motion.hidden = false;
  video.muted = true;
  video.loop = key === 'loop';
  video.src = sources[key];
  if (play) video.play().catch(() => {
    if (request === current && selected === key) {
      video.hidden = true;
      note('The clip could not start here. Try Play or open the source link.');
      updateMotionLabel();
    }
  });
  updateMotionLabel();
}
for (const button of buttons) button.addEventListener('click', () => showScene(button.dataset.scene, true));
motion.addEventListener('click', async () => {
  if (selected === 'workshop') return;
  if (!video.paused) { video.pause(); return; }
  video.hidden = false;
  try {
    if (video.error) video.load();
    await video.play();
    note('');
  } catch {
    video.hidden = true;
    note('The clip is unavailable here. You can open the ATLUS source below.');
  }
});
video.addEventListener('play', updateMotionLabel);
video.addEventListener('pause', updateMotionLabel);
video.addEventListener('ended', () => { if (selected === 'dive') showScene('loop', true); });
video.addEventListener('error', () => {
  if (selected === 'workshop') return;
  video.hidden = true;
  note('The clip is unavailable here. You can open the ATLUS source below.');
});
reduced.addEventListener('change', event => {
  if (event.matches && selected !== 'workshop') { video.pause(); video.hidden = true; }
});
for (const tab of tabs) tab.addEventListener('click', () => {
  for (const item of tabs) {
    const current = item === tab;
    item.setAttribute('aria-pressed', String(current));
    document.getElementById(item.getAttribute('aria-controls')).hidden = !current;
  }
});
function addArrows(group) {
  group.forEach((button, i) => button.addEventListener('keydown', event => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    group[(i + keys[event.key] + group.length) % group.length].focus();
  }));
}
addArrows(buttons);
addArrows(tabs);
showScene('loop', !reduced.matches);

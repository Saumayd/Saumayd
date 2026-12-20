'use strict';
const sources = {
  dive: 'https://p3re.jp/en/resources/img/top/fv_movie1_bef3ec38c6b4ba869207fc85cf95bc78.mp4',
  loop: 'https://p3re.jp/en/resources/img/top/fv_movie2_1aaf21a0de60678450744da0dbaf9ef4.mp4',
  workshop: './after-school.mp4'
};
const labels = { dive: '01 / DIVE', loop: '02 / SUBMERGED', workshop: '03 / AFTER SCHOOL' };
const workshop = 'https://steamcommunity.com/sharedfiles/filedetails/?id=3380824007';
const buttons = [...document.querySelectorAll('.scene')];
const tabs = [...document.querySelectorAll('.tabs button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
const video = document.getElementById('scene-video');
const motion = document.getElementById('motion');
const sound = document.getElementById('sound');
const fit = document.getElementById('fit');
const view = document.getElementById('view');
const fullscreen = document.getElementById('fullscreen');
const tag = document.getElementById('scene-tag');
const message = document.getElementById('media-note');
const credit = document.getElementById('scene-credit');
let selected = 'loop';
let request = 0;

function note(text) {
  message.textContent = text;
  message.hidden = !text;
}
function updateControls() {
  motion.textContent = video.paused ? 'Play' : 'Pause';
  sound.textContent = video.muted ? 'Unmute' : 'Mute';
}
function setCredit(key) {
  const a = document.createElement('a');
  if (key === 'workshop') {
    a.href = workshop;
    a.textContent = 'CatchallVirus';
    const original = document.createElement('a');
    original.href = 'https://www.youtube.com/watch?v=wlAaL9xUz-w';
    original.textContent = 'Original video';
    credit.replaceChildren('Animated art by ', a, ' · ', original);
  } else {
    a.href = sources[key];
    a.textContent = 'ATLUS';
    credit.replaceChildren('Official motion from ', a, '.');
  }
}
async function playScene(current) {
  video.hidden = false;
  try {
    if (video.error) video.load();
    await video.play();
    if (request === current) note('');
  } catch {
    if (request !== current) return;
    video.hidden = true;
    note('Playback didn’t start. Try Play or open the source from the scene menu.');
  }
  if (request === current) updateControls();
}
function showScene(key, play) {
  if (!Object.hasOwn(labels, key)) return;
  const current = ++request;
  selected = key;
  stage.classList.toggle('is-after-school', key === 'workshop');
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.scene === key));
  tag.textContent = labels[key];
  setCredit(key);
  note('');
  video.pause();
  video.hidden = !play;
  video.muted = true;
  video.loop = key !== 'dive';
  video.src = sources[key];
  document.querySelector('.backdrop').src = key === 'workshop' ? './after-school-poster.jpg' : './dark-hour-cover.svg';
  sound.hidden = key !== 'workshop';
  if (play) void playScene(current);
  updateControls();
}
function wallpaper(enabled) {
  stage.classList.toggle('is-wallpaper', enabled);
  view.textContent = enabled ? 'Show menu' : 'Hide menu';
  view.setAttribute('aria-pressed', String(enabled));
}

for (const button of buttons) button.addEventListener('click', () => showScene(button.dataset.scene, true));
motion.addEventListener('click', () => {
  if (video.paused) void playScene(request);
  else video.pause();
});
sound.addEventListener('click', () => { video.muted = !video.muted; });
fit.addEventListener('click', () => {
  const enabled = stage.classList.toggle('is-fit');
  fit.setAttribute('aria-pressed', String(enabled));
  fit.textContent = enabled ? 'Fill page' : 'Fit video';
});
view.addEventListener('click', () => wallpaper(!stage.classList.contains('is-wallpaper')));
if (document.fullscreenEnabled && stage.requestFullscreen) {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      note('Full screen is unavailable in this browser. You can still hide the menu.');
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreen.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  });
}
for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, updateControls);
video.addEventListener('ended', () => { if (selected === 'dive') showScene('loop', true); });
video.addEventListener('error', () => {
  video.hidden = true;
  note('The clip is unavailable here. Open the source from the scene menu.');
});
reduced.addEventListener('change', event => {
  if (event.matches) { video.pause(); video.hidden = true; }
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
const page = new URLSearchParams(location.search);
wallpaper(page.get('view') === 'wallpaper');
showScene(page.get('scene') === 'after-school' ? 'workshop' : 'loop', !reduced.matches);

const clock = document.getElementById('local-time');
const day = document.getElementById('local-day');
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
function refreshClock() {
  const now = new Date();
  clock.textContent = timeFormat.format(now);
  day.textContent = dayFormat.format(now).toUpperCase();
}
refreshClock();
setInterval(refreshClock, 15000);
'use strict';

const sources = {
  dive: './dive-720p.mp4?v=lite',
  loop: './submerged-720p.mp4?v=lite',
  workshop: './after-school.mp4'
};
const originals = {
  dive: 'https://p3re.jp/en/resources/img/top/fv_movie1_bef3ec38c6b4ba869207fc85cf95bc78.mp4',
  loop: 'https://p3re.jp/en/resources/img/top/fv_movie2_1aaf21a0de60678450744da0dbaf9ef4.mp4'
};
const workshop = 'https://steamcommunity.com/sharedfiles/filedetails/?id=3380824007';
const buttons = [...document.querySelectorAll('.scene')];
const tabs = [...document.querySelectorAll('.tabs button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
const mainVideo = document.getElementById('scene-video');
const submergedVideo = document.getElementById('submerged-video');
const motion = document.getElementById('motion');
const music = document.getElementById('music');
const soundtrack = document.getElementById('soundtrack');
const fit = document.getElementById('fit');
const view = document.getElementById('view');
const fullscreen = document.getElementById('fullscreen');
const tag = document.getElementById('scene-tag');
const message = document.getElementById('media-note');
const credit = document.getElementById('scene-credit');
let video = mainVideo;
let selected = 'dive';
let request = 0;

function note(text) {
  message.textContent = text;
  message.hidden = !text;
}
function updateControls() {
  motion.textContent = video.paused ? 'Play video' : 'Pause video';
  motion.setAttribute('aria-controls', video.id);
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
    a.href = originals.dive;
    a.textContent = 'Dive';
    const loop = document.createElement('a');
    loop.href = originals.loop;
    loop.textContent = 'Submerged';
    credit.replaceChildren('ATLUS · ', a, ' → ', loop);
  }
}
function resetPlayer(player) {
  player.pause();
  player.hidden = true;
  player.classList.remove("is-pending");
  player.removeAttribute('src');
  player.load();
}
function prepareLoop() {
  if (submergedVideo.getAttribute('src') === sources.loop) return;
  submergedVideo.muted = true;
  submergedVideo.loop = true;
  submergedVideo.preload = 'auto';
  submergedVideo.src = sources.loop;
  submergedVideo.load();
}
async function playScene(current) {
  const active = video;
  if (active.hidden) active.classList.add("is-pending");
  active.hidden = false;
  try {
    if (active.error) active.load();
    await active.play();
    if (request !== current || video !== active) return;
    active.classList.remove("is-pending");
    if (active === submergedVideo) mainVideo.hidden = true;
    note('');
  } catch {
    if (request !== current || video !== active) return;
    if (active.classList.contains("is-pending")) active.hidden = true;
    active.classList.remove("is-pending");
    note('Playback didn’t start. Try Play or open the source from the scene menu.');
  }
  if (request === current) updateControls();
}
function showScene(key, play) {
  const current = ++request;
  selected = key === 'workshop' ? 'workshop' : 'dive';
  resetPlayer(mainVideo);
  resetPlayer(submergedVideo);
  video = mainVideo;
  const afterSchool = selected === 'workshop';
  stage.classList.toggle('is-after-school', afterSchool);
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.scene === selected));
  tag.textContent = afterSchool ? '02 / AFTER SCHOOL' : '01 / DIVE';
  setCredit(selected);
  setMusicTrack(selected);
  note('');
  mainVideo.muted = true;
  mainVideo.loop = afterSchool;
  mainVideo.src = sources[selected];
  document.querySelector('.backdrop').src = afterSchool ? './after-school-poster.jpg' : './submerged-poster.jpg';
  if (play) {
    void playScene(current);
  }
  updateControls();
}
function wallpaper(enabled) {
  stage.classList.toggle('is-wallpaper', enabled);
  view.textContent = enabled ? 'Show menu' : 'Hide menu';
  view.setAttribute('aria-pressed', String(enabled));
}

for (const button of buttons) button.addEventListener('click', () => { showScene(button.dataset.scene, true); void startMusic(true); });
motion.addEventListener('click', () => {
  if (video.paused) {
    void playScene(request);
  } else {
    video.pause();
  }
});
const MUSIC_PREF = 'dark-hour-music-v2';
const tracks = {
  dive: { src: './color-your-night.m4a', label: 'Color Your Night · instrumental' },
  workshop: { src: './after-school-piano.m4a', label: 'Color Your Night · PianoDao piano cover' }
};
let musicEnabled = true;
try { musicEnabled = localStorage.getItem(MUSIC_PREF) !== 'off'; } catch {}
let musicState = 'ready';
let musicRequest = 0;
let track = null;
const musicCaption = document.getElementById('music-caption');

function renderMusicButton() {
  const on = musicEnabled && (musicState === 'playing' || musicState === 'loading');
  music.setAttribute('aria-pressed', String(on));
  music.textContent = !musicEnabled ? 'Music: Off'
    : musicState === 'playing' ? 'Music: On'
    : musicState === 'loading' ? 'Music: Starting'
    : 'Play music';
  music.title = !musicEnabled ? 'Turn music on'
    : musicState === 'blocked' ? 'Tap or press a key to start music'
    : track?.label || 'Scene soundtrack';
}
function setMusicTrack(scene) {
  const next = tracks[scene];
  if (track === next) return;
  ++musicRequest;
  soundtrack.pause();
  soundtrack.removeAttribute('src');
  soundtrack.load();
  track = next;
  musicState = 'ready';
  soundtrack.setAttribute('aria-label', next.label);
  musicCaption.textContent = next.label;
  renderMusicButton();
}
async function startMusic(gesture = false) {
  if (!musicEnabled || !track || musicState === 'playing' || musicState === 'loading') return;
  if (!gesture && (musicState === 'blocked' || musicState === 'error')) return;
  const current = ++musicRequest;
  musicState = 'loading';
  renderMusicButton();
  if (soundtrack.getAttribute('src') !== track.src) {
    soundtrack.src = track.src;
    soundtrack.volume = 0.65;
  }
  try {
    await soundtrack.play();
    if (current !== musicRequest) return;
    musicState = 'playing';
  } catch (error) {
    if (current !== musicRequest) return;
    musicState = error.name === 'NotAllowedError' ? 'blocked' : 'error';
    if (musicState === 'error' && gesture) note('Music couldn’t start. Select Play music to try again.');
  }
  renderMusicButton();
}
music.addEventListener('click', () => {
  if (musicEnabled && (musicState === 'playing' || musicState === 'loading')) {
    ++musicRequest;
    musicEnabled = false;
    soundtrack.pause();
    musicState = 'ready';
    try { localStorage.setItem(MUSIC_PREF, 'off'); } catch {}
    renderMusicButton();
    return;
  }
  musicEnabled = true;
  try { localStorage.setItem(MUSIC_PREF, 'on'); } catch {}
  void startMusic(true);
});
function unlockMusic(event) {
  if (!event.isTrusted || music.contains(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
  if (musicState === 'blocked' || musicState === 'ready') void startMusic(true);
}
document.addEventListener('click', unlockMusic);
document.addEventListener('keydown', unlockMusic);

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
for (const player of [mainVideo, submergedVideo]) {
  player.addEventListener('playing', () => { if (player === video) void startMusic(); });
  for (const event of ['play', 'pause']) {
    player.addEventListener(event, () => { if (player === video) updateControls(); });
  }
  player.addEventListener('error', () => {
    if (player === video) note('The clip is unavailable here. Open the source from the scene menu.');
  });
}
mainVideo.addEventListener('timeupdate', () => {
  if (selected === 'dive' && video === mainVideo && mainVideo.currentTime >= 2.25) prepareLoop();
});
mainVideo.addEventListener('ended', () => {
  if (selected !== 'dive' || video !== mainVideo) return;
  prepareLoop();
  video = submergedVideo;
  tag.textContent = '01 / SUBMERGED';
  updateControls();
  void playScene(request);
});
reduced.addEventListener('change', event => {
  if (event.matches) {
    request++;
    mainVideo.pause();
    submergedVideo.pause();
    mainVideo.hidden = true;
    submergedVideo.hidden = true;
  }
});

function selectPanel(id) {
  for (const item of tabs) {
    const target = item.getAttribute('aria-controls');
    const current = target === id;
    item.setAttribute('aria-pressed', String(current));
    document.getElementById(target).hidden = !current;
  }
}
for (const tab of tabs) tab.addEventListener('click', () => selectPanel(tab.getAttribute('aria-controls')));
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
const requestedPanel = page.get('panel');
if (['projects', 'status', 'activity'].includes(requestedPanel)) {
  selectPanel(requestedPanel);
  document.getElementById('directory').scrollIntoView();
}
showScene(page.get('scene') === 'after-school' ? 'workshop' : 'dive', !reduced.matches);
if (reduced.matches) void startMusic();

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

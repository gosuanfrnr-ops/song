import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const script = readFileSync(new URL('../public/game-audio.js', import.meta.url), 'utf8');
const base = new URL('https://target180.test/music/');
const emitters = () => ({
  handlers: {},
  addEventListener(type, handler) { this.handlers[type] = handler; },
  emit(type, event) { this.handlers[type]?.(event); },
});

function audioSession(saved = new Map()) {
  const elements = [], page = emitters(), doc = {...emitters(), hidden: false};
  const events = [];
  doc.body = {append(dialog) { doc.dialog = dialog; }};
  doc.querySelector = () => null;
  doc.createElement = () => ({
    ...emitters(), setAttribute() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
  });
  const root = {ownerDocument: doc, before(toolbar) { doc.toolbar = toolbar; }, querySelector: () => null};
  class Audio {
    constructor() {
      Object.assign(this, emitters(), {paused: true, ended: false, currentTime: 0, volume: 1});
      elements.push(this);
    }
    set src(url) { this.url = url; this.currentTime = 0; this.ended = false; }
    get src() { return this.url; }
    play() { this.paused = false; this.emit('play'); return Promise.resolve(); }
    pause() { this.paused = true; this.emit('pause'); }
    finish() { this.paused = true; this.ended = true; this.emit('ended'); }
  }
  const storage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  const context = createContext({Audio, URL, localStorage: storage, sessionStorage: storage,
    addEventListener: page.addEventListener.bind(page), Math: Object.assign(Object.create(Math), {random: () => .25}),
  });
  runInContext(script, context);
  const audio = context.Target180Audio.mount(root, {
    base, onLobby: () => events.push('lobby'), onQuit: () => { events.push('quit'); return true; },
  });
  return {
    audio, doc, page, events, saved, elements,
    click: (settings = false) => doc.emit('click', {isTrusted: true, target: {closest: () => settings ? {} : null}}),
    change(channel, value) {
      doc.dialog.emit('input', {target: {dataset: {mix:channel}, value, closest: () => ({querySelector: () => ({})})}});
    },
  };
}

test('music starts on interaction, alternates tracks and resumes across pages', () => {
  const game = audioSession();
  const [music] = game.elements;
  assert.equal(music.src, undefined);
  game.click();
  assert.equal(music.src, new URL('bgm-1.mp3', base).href);
  music.finish();
  assert.equal(music.src, new URL('bgm-2.mp3', base).href);
  music.currentTime = 15;
  game.page.emit('pagehide');
  const next = audioSession(game.saved);
  const [resumed] = next.elements;
  next.click();
  resumed.duration = 100;
  resumed.emit('loadedmetadata');
  assert.equal(resumed.src, music.src);
  assert.equal(resumed.currentTime, 15);
  next.doc.hidden = true;
  next.doc.emit('visibilitychange');
  assert.equal(resumed.paused, true);
  next.doc.hidden = false;
  next.doc.emit('visibilitychange');
  assert.equal(resumed.paused, false);
});

test('options independently mute channels, and operation variants duck the background', () => {
  const game = audioSession();
  const [music, effect, voice] = game.elements;
  game.click(true);
  assert.match(game.doc.toolbar.innerHTML, /aria-label="게임 옵션"/);
  for (const label of ['배경음','효과음','음성','로비로','게임 종료']) assert.ok(game.doc.dialog.innerHTML.includes(label));
  const original = music.volume;
  game.audio.cue('aim');
  assert.match(effect.src, /aim\.mp3$/);
  game.audio.cue('card');
  assert.match(effect.src, /card\.mp3$/);
  game.audio.cue('operation');
  assert.match(voice.src, /operation-1\.mp3$/);
  assert.ok(music.volume < original);
  voice.finish();
  assert.equal(music.volume, original);
  game.audio.cue('operation');
  assert.match(voice.src, /operation-2\.mp3$/);
  game.change('voice', 0);
  assert.equal(voice.paused, true);
  assert.equal(music.volume, original);
  game.change('effects', 0);
  game.audio.cue('aim');
  assert.match(effect.src, /card\.mp3$/);
  game.change('music', 0);
  assert.equal(music.paused, true);
  const next = audioSession(game.saved);
  next.click(true);
  assert.match(next.doc.dialog.innerHTML, /value="0" data-mix="voice"/);
  assert.equal(next.elements[0].paused, true);
  for (const gameNav of ['lobby','quit'])
    game.doc.dialog.emit('click', {target: {closest: () => ({dataset: {gameNav}})}});
  assert.deepEqual(game.events, ['lobby','quit']);
  assert.equal(game.doc.dialog.open, false);
});

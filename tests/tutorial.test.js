import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';

test('tutorial uses the match screen, teaches all cards and advances to the real round-two board', async t => {
  const uiElement = () => ({
    listeners: {},
    addEventListener(type, handler) { this.listeners[type] = handler; },
    focus() {},
    scrollIntoView() {},
  });
  const app = {
    ...uiElement(),
    set innerHTML(markup) {
      this.markup = markup;
      const start = markup.indexOf('<dialog class="turn-dialog"');
      const end = markup.indexOf('</dialog>', start);
      this.turnDialog = start < 0 ? null : {...uiElement(), showModal() {}, querySelector: () => uiElement()};
      this.controls = [...markup.matchAll(/<button ([^>]+)>/g)].map(({1: attrs, index}) => ({
        attrs, dataset: Object.fromEntries([...attrs.matchAll(/data-(\w+)="([^"]+)"/g)].map(([, key, value]) => [key, value])),
        inDialog: start >= 0 && index > start && index < end,
        disabled: /\bdisabled\b/.test(attrs),
        classList: {add() {}}, focus() {}, scrollIntoView() {}, querySelector() { return null; },
      }));
    },
    querySelector(selector) {
      if (selector === '.turn-dialog') return this.turnDialog;
      const attrs = [...selector.matchAll(/\[([^\]]+)\]/g)].map(([, attr]) => attr);
      return this.controls.find(button => (!selector.startsWith('.turn-dialog ') || button.inDialog) && attrs.every(attr => button.attrs.includes(attr))) ?? null;
    },
    querySelectorAll() { return this.controls; },
  };
  const dialog = {
    ...uiElement(), open: false,
    querySelector() { return uiElement(); },
    showModal() { this.open = true; },
    close() { this.open = false; this.listeners.close(); },
  };
  const help = uiElement();
  const setGlobal = (name, value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {configurable: true, value});
    t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  };
  setGlobal('document', {
    querySelector: selector => ({'#app': app, '#lesson-dialog': dialog, '#lesson-help': help}[selector]),
    querySelectorAll: () => [],
  });
  setGlobal('location', new URL('https://example.test/tutorial/'));
  setGlobal('fetch', () => assert.fail('Tutorial must not send room requests'));

  await import('../public/app.js');
  for (let i = 0; i < 30 && !dialog.open; i++) await setImmediate();
  assert.ok(dialog.open);
  assert.match(app.markup, /class="turn-board" aria-label="공용 현상금 보드"/);
  assert.doesNotMatch(app.markup, /180°/);
  assert.equal((app.markup.match(/class="turn-point\b/g) ?? []).length, 10);
  assert.doesNotMatch(app.markup, /<img/);
  assert.doesNotMatch(app.markup, /TOP VIEW|붕어빵|scene-hint/);
  assert.match(app.markup, /class="zonegrid"/);
  assert.match(dialog.innerHTML, /격발 위치 선택/);

  function tab(tab) {
    dialog.listeners.click({target: {closest: selector => selector === '[data-tab]' ? {dataset: {tab}} : null}});
  }
  tab('rules');
  assert.match(dialog.innerHTML, /발동 순서/);
  assert.match(dialog.innerHTML, /공개되는 정보/);
  tab('cards');
  assert.equal((dialog.innerHTML.match(/<details>/g) ?? []).length, 10);
  assert.equal((dialog.innerHTML.match(/<b>예시<\/b>/g) ?? []).length, 10);
  assert.match(dialog.innerHTML, /대비·도박 카드는 조회할 수 없습니다/);
  tab('guide');

  function enabled() {
    const controls = app.controls.filter(control => !control.disabled);
    assert.equal(controls.length, 1);
    return controls[0];
  }
  async function click(action, data = {}) {
    if (dialog.open) dialog.close();
    const control = enabled();
    assert.equal(control.dataset.act, action);
    for (const [key, value] of Object.entries(data)) assert.equal(control.dataset[key], value);
    await app.listeners.click({target: {closest: () => control}});
  }

  await click('zone', {z: '3'});
  assert.match(app.markup, /class="turn-point turn-point-picked"[^>]+>\s*<small>4번<\/small><b>\+4<\/b>/);
  await click('shot');
  assert.match(app.markup, /RED · 비밀 작전/);
  assert.doesNotMatch(app.markup, /class="op-card-art"/);
  await click('card-category', {group: 'action'});
  assert.equal((app.markup.match(/class="op-card-art"/g) ?? []).length, 4);
  assert.doesNotMatch(app.markup, /data-type="positive"/);

  let finishFlip;
  t.mock.method(globalThis.Target180Cards, 'flip', () => new Promise(resolve => { finishFlip = resolve; }));
  const choose = click('card', {t: 'bounty'});
  assert.doesNotMatch(app.markup, /현상금 조작 · 효과 설정/);
  finishFlip();
  await choose;
  assert.match(app.markup, /현상금 조작 · 효과 설정/);
  t.mock.restoreAll();
  t.mock.method(globalThis.Target180Cards, 'flip', async () => {});

  for (let i = 0; i < 3; i++) await click('alloc', {kind: 'mods', z: '3', d: '1'});
  await click('card-effect-done');
  await click('card-category', {group: 'bet'});
  await click('card', {t: 'positive'});
  for (let i = 0; i < 2; i++) await click('alloc', {kind: 'bets', z: '6', d: '1'});
  await click('card-effect-done');
  await click('card-category', {group: 'prep'});
  assert.match(app.markup, /상대가 이전 라운드 중 하나에 어떤 작전카드를 냈는지 조회\. 즉시확인\./);
  await click('card', {t: 'reload'});
  assert.match(app.markup, /id="turn-title"[^>]*>작전 카드 확인/);
  assert.match(app.markup, /data-act="card-back"[^>]*>뒤로/);
  await click('plan');
  assert.match(app.markup, /R1\/5 · 현상금 배분/);
  assert.doesNotMatch(app.markup, /RED · 비밀 작전|class="turn-dialog"/);
  assert.equal((app.markup.match(/class="grant-token"/g) ?? []).length, 10);
  await click('grant-zone', {z: '3'});
  await click('grant-adjust', {d: '-1'});
  assert.match(app.markup, /4번 · 배분 -1점/);
  await click('grant-submit');
  assert.match(app.markup, /우리 팀 비밀 정산/);
  assert.match(app.markup, /사격 양수칩 \/ 음수칩<\/td><td>10 \/ 3/);
  assert.match(dialog.innerHTML, /최종 양수 17개, 음수 8개/);
  assert.match(dialog.innerHTML, /공개 획득 칩 17개/);

  await click('next');
  assert.match(app.markup, /R2\/5 · 격발 위치 지정/);
  assert.match(app.markup, /<small>4번<\/small>\+12/);
  assert.match(app.markup, /<small>9번<\/small>\?/);
  assert.match(app.markup, /class="turn-point turn-point-hidden"[^>]+>\s*<small>9번<\/small><b>\?<\/b>/);
  assert.match(app.markup, /이번 사격 2발/);
  assert.match(dialog.innerHTML, /2라운드 · 바뀐 공용 보드/);
  assert.ok(app.controls.every(control => control.disabled));
});

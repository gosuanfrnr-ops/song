import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {readFileSync} from 'node:fs';
import '../public/turn-ui.js';
import '../public/card-ui.js';

test('tutorial uses the match screen, teaches all cards and advances to the real round-two board', async t => {
  const uiElement = () => ({
    listeners: {},
    addEventListener(type, handler) { this.listeners[type] = handler; },
    focus() {},
    scrollIntoView() {},
  });
  const app = {
    ...uiElement(),
    controls: [],
    openings: [],
    set innerHTML(markup) {
      this.markup = markup;
      const start = markup.indexOf('<dialog class="turn-dialog"');
      const end = markup.indexOf('</dialog>', start);
      this.turnDialog = start < 0 ? null : {
        ...uiElement(),
        showModal() { this.open = true; },
        querySelector: () => uiElement(),
        getBoundingClientRect() {
          assert.ok(this.open);
          return {left: 200, top: 100, width: 400, height: 300};
        },
        style: {setProperty(name, value) { assert.equal(name, '--turn-entry'); this.entry = value; }},
        classList: {add: name => {
          assert.equal(name, 'turn-dialog-opening');
          this.openings.push(this.turnDialog.style.entry);
        }},
      };
      this.controls = [...markup.matchAll(/<button ([^>]+)>/g)].map(({1: attrs, index}) => ({
        attrs, dataset: Object.fromEntries([...attrs.matchAll(/data-(\w+)="([^"]+)"/g)].map(([, key, value]) => [key, value])),
        inDialog: start >= 0 && index > start && index < end,
        disabled: /\bdisabled\b/.test(attrs),
        classList: {add() {}}, focus() {}, scrollIntoView() {}, querySelector() { return null; },
        getBoundingClientRect: () => ({left: 30, top: 40, width: 100, height: 60}),
      }));
    },
    querySelector(selector) {
      if (selector === '.turn-dialog') return this.turnDialog;
      const attrs = [...selector.matchAll(/\[([^\]]+)\]/g)].map(([, attr]) => attr);
      return this.controls.find(button => (!selector.startsWith('.turn-dialog ') || button.inDialog) && attrs.every(attr => button.attrs.includes(attr))) ?? null;
    },
    querySelectorAll(selector) { return selector === 'button[data-act]' ? this.controls.filter(button => button.dataset.act) : this.controls; },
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
  assert.doesNotMatch(app.markup, /class="round-report"/);
  assert.doesNotMatch(app.markup, /180°/);
  assert.equal((app.markup.match(/class="turn-point\b/g) ?? []).length, 10);
  assert.doesNotMatch(app.markup, /<img/);
  assert.doesNotMatch(app.markup, /TOP VIEW|붕어빵|scene-hint/);
  assert.match(app.markup, /class="zonegrid"/);
  assert.match(app.markup, /이번 라운드 필수 카드/);
  assert.match(app.markup, /남은 카드 15장/);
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
    const controls = app.controls.filter(control => control.dataset.act && !control.disabled);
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
  assert.deepEqual([...app.markup.matchAll(/op-card-sequence">발동순서 (\d+)</g)].map(match => Number(match[1])), [1,2,2,3]);
  assert.equal((app.markup.match(/class="op-card-art"/g) ?? []).length, 4);
  assert.doesNotMatch(app.markup, /data-type="positive"/);
  assert.match(app.markup, /data-board-peek aria-expanded="false"/);
  assert.match(app.markup, /내 격발 4번/);

  assert.equal(app.openings.length, 1);
  await click('card', {t: 'bounty'});
  assert.match(app.markup, /현상금 조작 · 효과 설정/);
  assert.equal(app.openings.length, 2);
  assert.equal(app.openings[1], 'translate3d(-320px, -180px, 0) scale(0.25, 0.2)');

  for (let i = 0; i < 3; i++) await click('alloc', {kind: 'mods', z: '3', d: '1'});
  assert.equal(app.openings.length, 2);
  await click('card-effect-done');
  await click('card-category', {group: 'bet'});
  assert.doesNotMatch(app.markup, /op-card-sequence/);
  await click('card', {t: 'positive'});
  assert.equal(app.openings.length, 3);
  for (let i = 0; i < 2; i++) await click('alloc', {kind: 'bets', z: '6', d: '1'});
  await click('card-effect-done');
  await click('card-category', {group: 'prep'});
  assert.match(app.markup, /같은 구역 2발 · 두 발의 격발 점수를 합산한 뒤 크랙 1회/);
  assert.doesNotMatch(app.markup, /op-card-sequence/);
  assert.match(app.markup, /상대가 이전 라운드 중 하나에 어떤 작전카드를 냈는지 조회\. 즉시확인\./);
  await click('card', {t: 'reload'});
  assert.match(app.markup, /id="turn-title"[^>]*>작전 카드 확인/);
  assert.match(app.markup, /data-act="card-back"[^>]*>뒤로/);
  await click('plan');
  assert.match(app.markup, /R1\/5 · 현상금 배분/);
  assert.doesNotMatch(app.markup, /RED · 비밀 작전|class="turn-dialog"/);
  assert.equal((app.markup.match(/class="grant-token"/g) ?? []).length, 10);
  assert.match(app.markup, /<small>4번<\/small><b>\+4<\/b>/);
  assert.match(app.markup, /내 격발 4번/);
  await click('grant-zone', {z: '3'});
  await click('grant-adjust', {d: '-1'});
  assert.match(app.markup, /4번 · 기존 \+4 \/ 배분 -1점/);
  assert.match(app.markup, /<small>4번<\/small><b>\+4<\/b><span class="grant-token-change"[^>]*>-1/);
  await click('grant-submit');
  const publicReport = app.markup.match(/<section class="round-report"[\s\S]*?<\/section>/)?.[0];
  assert.ok(publicReport);
  assert.match(publicReport, /srcset="\.\.\/turn-art\/result\.png"/);
  assert.match(publicReport, /src="\.\.\/turn-art\/desktop\/result\.png"/);
  assert.deepEqual([...publicReport.matchAll(/<dd><strong>(\d+)<\/strong>/g)].map(match => Number(match[1])), [17, 3]);
  assert.doesNotMatch(publicReport, /순점수|최종 보유|격발 구역|현상금 배분|양수|음수/);
  assert.match(app.markup, /우리 팀 비밀 정산/);
  assert.match(app.markup, /정산 과녁판/);
  assert.match(app.markup, /보유 칩 증감/);
  assert.doesNotMatch(app.markup, /사격 양수칩 \/ 음수칩|양수베팅 지급/);
  assert.match(dialog.innerHTML, /최종 양수 17개, 음수 8개/);
  assert.match(dialog.innerHTML, /공개 획득 칩 17개/);

  await click('next');
  assert.match(app.markup, /R2\/5 · 격발 위치 지정/);
  assert.doesNotMatch(app.markup, /class="round-report"/);
  assert.match(app.markup, /<small>4번<\/small>\+12/);
  assert.match(app.markup, /<small>9번<\/small>\?/);
  assert.match(app.markup, /class="turn-point turn-point-hidden"[^>]+>\s*<small>9번<\/small><b>\?<\/b>/);
  assert.match(app.markup, /이번 사격 2발/);
  assert.match(dialog.innerHTML, /2라운드 · 바뀐 공용 보드/);
  assert.ok(app.controls.every(control => control.disabled));
});

test('only action cards show activation order, numbered in listing order', () => {
  const {groups, face} = globalThis.Target180Cards;
  assert.deepEqual(groups.action.types, ['counter','bounty','swap','reverse','vest']);
  groups.action.types.forEach((type,i) =>
    assert.match(face(type,type,'',false), new RegExp(`발동순서 ${i+1}<`)));
  for (const type of [...groups.prep.types,...groups.bet.types]) {
    assert.doesNotMatch(face(type,type,'',false), /발동순서/);
  }
});

test('popup expansion CSS applies at all widths and honors reduced motion', () => {
  const css = readFileSync(new URL('../public/turn-ui.css', import.meta.url), 'utf8');
  assert.match(css, /\.turn-dialog\[open\]\.turn-dialog-opening\s*\{\s*animation: turn-dialog-expand/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.turn-dialog\[open\]\.turn-dialog-opening\s*\{\s*animation: none/);
});

test('holding the board button reveals the shot and releases on pointer up, cancellation and keyboard up', () => {
  const callbacks = {};
  const root = {addEventListener(type, handle) { callbacks[type] = handle; }};
  const overlay = {
    hidden: true, isConnected: true, open: false,
    showPopover() { this.open = true; },
    hidePopover() { this.open = false; },
  };
  const button = {
    nextElementSibling: overlay,
    closest: () => button,
    setPointerCapture(id) { this.pointerId = id; },
    setAttribute(_name, value) { this.expanded = value; },
  };
  const fire = (type, data = {}) => callbacks[type]({target: button, preventDefault() {}, stopPropagation() {}, ...data});
  globalThis.Target180Turn.enableBoardPeek(root);

  fire('pointerdown', {button: 0, pointerId: 23});
  assert.equal(button.pointerId, 23);
  assert.equal(button.expanded, 'true');
  assert.equal(overlay.hidden, false);
  assert.equal(overlay.open, true);
  fire('pointerup', {pointerId: 24});
  assert.equal(overlay.open, true);
  fire('pointerup', {pointerId: 23});
  assert.equal(button.expanded, 'false');
  assert.equal(overlay.hidden, true);
  assert.equal(overlay.open, false);

  fire('pointerdown', {button: 0, pointerId: 25});
  fire('pointercancel', {pointerId: 25});
  assert.equal(overlay.hidden, true);
  fire('keydown', {key: ' '});
  assert.equal(overlay.hidden, false);
  fire('keyup', {key: ' '});
  assert.equal(overlay.hidden, true);
});

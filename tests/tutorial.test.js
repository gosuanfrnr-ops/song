import test from 'node:test';
import assert from 'node:assert/strict';
import {mountTutorial} from '../public/tutorial/app.js';

test('guided first round reveals chip calculations and the second-round board', async t => {
  const root = {
    addEventListener(type, listener) { this[type] = listener; },
    querySelector(selector) { this.focusTarget = selector; return null; },
  };
  function click(action, isCard = false) {
    const button = {dataset: {action}, classList: {contains: name => isCard && name === 'op-card'}};
    return root.click({target: {closest: () => button}});
  }
  const goal = action => {
    assert.deepEqual([...root.innerHTML.matchAll(/data-goal data-action="([^"]+)"/g)].map(([, value]) => value), action ? [action] : []);
  };
  mountTutorial(root);

  goal('aim');
  await click('submit');
  goal('aim');
  await click('aim');
  goal('lock');
  await click('lock');
  goal('bounty');
  assert.match(root.innerHTML, /class="op-card-meta">작전<span>/);

  let finishFlip;
  t.mock.method(globalThis.Target180Cards, 'flip', () => new Promise(resolve => { finishFlip = resolve; }));
  const selection = click('bounty', true);
  goal('bounty');
  await click('bounty', true);
  finishFlip();
  await selection;
  goal('raise');
  t.mock.restoreAll();
  t.mock.method(globalThis.Target180Cards, 'flip', async () => {});

  await click('raise');
  await click('raise');
  goal('raise');
  await click('raise');
  goal('positive');
  await click('positive', true);
  await click('stake');
  goal('stake');
  await click('stake');
  goal('reload');
  await click('reload', true);
  goal('grant');
  await click('grant');
  goal('submit');
  await click('submit');

  goal('next');
  assert.equal(root.focusTarget, '#lesson-result-title');
  assert.match(root.innerHTML, /기본 \+4점 \+ 내 조작 3점 \+ 상대 조작 6점 = <b>\+13점/);
  assert.match(root.innerHTML, /양수 10개와 음수 3개/);
  assert.match(root.innerHTML, /5 시작 \+ 10 사격 − 2 베팅 \+ 4 적중/);
  assert.match(root.innerHTML, /음수 8개/);
  assert.match(root.innerHTML, /순점수 \+9점/);
  assert.match(root.innerHTML, /공개 지급량은 17개/);
  await click('next');

  goal();
  assert.equal(root.focusTarget, '#lesson-next-title');
  assert.match(root.innerHTML, /<small>4번<\/small><strong>\+12<\/strong>/);
  assert.match(root.innerHTML, /<small>9번<\/small><strong>\?<\/strong>/);
  assert.match(root.innerHTML, /내 격발 2발/);
  assert.match(root.innerHTML, /양수 17개/);
  assert.match(root.innerHTML, /href="\/solo\/">솔로 플레이 시작/);
});

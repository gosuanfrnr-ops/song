import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';
import worker, {GameRoom} from '../src/index.js';
import * as engine from '../public/engine.js';
import {fresh, settle} from '../src/engine.js';
import '../public/turn-ui.js';

const origin = 'https://target180.test';
const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const scripts = ['card-ui.js', 'turn-ui.js'].map(read);
scripts.push(read('app.js').replace(/^import .*;\r?\n/gm, ''));

function workerFetch() {
  const rooms = new Map();
  const env = {
    ASSETS: {fetch: request => new Response(read(new URL(request.url).pathname.slice(1) + 'index.html'))},
    ROOMS: {
      idFromName: id => id,
      get(id) {
        if (!rooms.has(id)) {
          const data = new Map();
          rooms.set(id, new GameRoom({
            storage: {
              get: async key => structuredClone(data.get(key)),
              put: async (key, value) => data.set(key, structuredClone(value)),
            },
            getWebSockets: () => [],
          }));
        }
        return rooms.get(id);
      },
    },
  };
  return (path, options) => worker.fetch(new Request(new URL(path, origin), options), env);
}

function client(path, fetch, storage = new Map()) {
  const handlers = {}, form = {}, status = {};
  const cues = [];
  const picker = {addEventListener(type, handler) { this[type] = handler; }};
  const historyEntry = {};
  const history = {
    setAttribute() {}, close() { this.open = false; }, showModal() { this.open = true; },
    querySelector: selector => selector === 'select' ? picker : historyEntry,
  };
  const app = {
    addEventListener(type, handler) { handlers[type] = handler; },
    querySelector: () => null,
    after() {},
    ownerDocument: {createElement: () => history},
  };
  const location = new URL(path, origin);
  let redirect;
  location.assign = path => { redirect = path; };
  const sessionStorage = {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)};
  const context = createContext({
    ...engine, URL, URLSearchParams, location, sessionStorage, localStorage: sessionStorage, fetch,
    Target180Audio: {mount: () => ({cue: name => cues.push(name), raise() {}}), button: () => ''},
    confirm: () => true, setInterval() {}, setTimeout() {}, clearTimeout() {}, WebSocket: class {},
    FormData: class {
      constructor(fields) { this.fields = fields; }
      get(key) { return this.fields[key]; }
    },
    document: {querySelector: selector => ({'#app': app, '#create': form, '#join': form, '#status': status}[selector])},
  });
  scripts.forEach(script => runInContext(script, context));
  return {
    app, status, storage, history, cues,
    submit: fields => form.onsubmit({target: fields, preventDefault() {}}),
    click: (act, data) => handlers.click({target: {closest: () => ({
      dataset: {act, ...data}, getBoundingClientRect: () => ({}),
    })}}),
    refresh: () => runInContext('refresh(true)', context),
    redirect: () => redirect,
    selectRound(index) { picker.value = String(index); picker.change(); return historyEntry.innerHTML; },
  };
}

test('home links to local and online individual modes', async () => {
  const fetch = workerFetch();
  const selection = await fetch('/').then(r => r.text());
  assert.match(selection, /href="\/target180\/"/);
  assert.match(selection, /href="\/stock\/"/);
  const home = client('/target180/', fetch);
  assert.match(home.app.innerHTML, /href="\/individual\/"[\s\S]*?<strong>개인전<\/strong>/);
  const modes = await fetch('/individual/').then(r => r.text());
  assert.match(modes, /href="\/solo\/"[\s\S]*?연습 모드[\s\S]*?봇전/);
  assert.match(modes, /href="\/individual\/online\/"[\s\S]*?온라인 모드/);
  assert.match(await fetch('/solo/').then(r => r.text()), /id="player-count"/);
});

for (const size of [2, 3, 4]) {
  test(`online individual mode invites and completes a match with ${size} people`, async () => {
    const fetch = workerFetch();
    const creator = client('/individual/online/', fetch);
    assert.match(creator.app.innerHTML, /value="2".*value="3".*value="4"/);
    await creator.submit({name: 'Host', size, total: 2});
    const path = creator.redirect();
    assert.match(path, /^\/room\/\?room=[A-F0-9]{12}$/);
    const host = client(path, fetch, creator.storage);
    await host.refresh();
    assert.match(host.app.innerHTML, /data-act="start"[^>]*disabled/);
    const invite = host.app.innerHTML.match(/data-url="([^"]+mode=ffa#[^"]+)"/)[1].replaceAll('&amp;', '&');
    const players = [host];
    for (let i = 1; i < size; i++) {
      const joiner = client(invite, fetch);
      assert.match(joiner.app.innerHTML, /개인전 참가/);
      await joiner.submit({name: 'Player ' + i, code: new URL(path, origin).searchParams.get('room'), invite: new URL(invite).hash.slice(1)});
      assert.equal(joiner.redirect(), path);
      players.push(client(path, fetch, joiner.storage));
    }
    await host.refresh();
    assert.doesNotMatch(host.app.innerHTML, /data-act="start"[^>]*disabled/);
    assert.match(host.app.innerHTML, new RegExp(`${size}/${size}명 입장`));
    const code = new URL(path, origin).searchParams.get('room');
    const endpoint = name => '/api/room/' + code + '/' + name;
    const credentials = players.map(player => player.storage.get('target180_online_room_' + code));
    const state = key => fetch(endpoint('state'), {headers: key ? {'x-room-key': key} : {}}).then(r => r.json());
    const action = async (key, body) => {
      const response = await fetch(endpoint('action'), {
        method: 'POST', headers: {'x-room-key': key}, body: JSON.stringify(body),
      });
      const result = await response.json();
      assert.equal(response.status, 200, result.error);
      return result;
    };
    const full = await fetch(endpoint('join'), {
      method: 'POST', body: JSON.stringify({name: 'Extra', invite: new URL(invite).hash.slice(1)}),
    });
    assert.equal(full.status, 409);
    await host.click('start');
    for (let round = 1; round <= 2; round++) {
      for (const [i, player] of players.entries()) {
        await player.refresh();
        if (round === 2) {
          assert.match(player.app.innerHTML, /data-act="round-history"/);
          await player.click('round-history');
          assert.match(player.history.innerHTML, /라운드 시작 현상금/);
          assert.match(player.history.innerHTML, /내 순점수와 카드/);
          assert.match(player.history.innerHTML, /시크릿/);
          player.history.close();
          await player.click('zone', {z: '8'});
          assert.equal((player.app.innerHTML.match(/class="turn-aim-line"/g) ?? []).length, 2);
          assert.match(player.app.innerHTML, /시크릿 구역이라 합계와 크랙 여부를 알 수 없습니다/);
        }
        await player.click('zone', {z: String(i ? 1 : 0)});
        assert.equal(player.cues.at(-1), 'aim');
        if (round === 1) assert.equal((player.app.innerHTML.match(/class="turn-aim-line"/g) ?? []).length, 1);
        await player.click('shot');
        if (i === 0) assert.equal((await state(credentials.at(-1))).own.choice, null);
      }
      for (const [i, key] of credentials.entries()) {
        const current = await state(key);
        assert.equal(current.own.i, i);
        assert.equal(current.own.choice.z, i ? 1 : 0);
        assert.equal(current.own.submitted, false);
        assert.equal(current.gm, undefined);
        const bets = engine.Z(); bets[1] = 1;
        const cards = round === 1 ? [{t:'reload'},{t:'secret',z:8},{t:'positive',bets}] : [{t:'swap',z:2,to:3},{t:'reverse',z:5},{t:'counter',target:'vest',z:4}];
        if (round === 2 && i === 0) {
          const heard = host.cues.filter(name => name === 'operation').length;
          await host.refresh();
          await host.refresh();
          assert.equal(host.cues.filter(name => name === 'operation').length, heard + 1);
          await host.click('card-category', {group:'action'});
          assert.match(host.app.innerHTML, /<dialog class="turn-dialog"[\s\S]*data-act="round-history"/);
          await host.click('round-history');
          assert.equal(host.history.open, true);
          host.history.close();
          await host.click('card', {t:'swap', j:'-1'});
          assert.equal(host.cues.at(-1), 'card');
          await host.click('card-back');
          await host.click('card-back');
        }
        await action(key, {action:'plan', phase:'cards', round, cards, grant:engine.Z()});
      }
      const report = await state();
      assert.equal(report.phase, 'result');
      assert.equal(report.own, undefined);
      assert.equal(report.board, null);
      assert.equal(report.final, undefined);
      assert.equal(report.history.at(-1).received.length, size);
      assert.deepEqual(Object.keys(report.history.at(-1)), ['round','received','board']);
      if (round === 2) assert.equal(report.history.at(-1).board[8], null);
      const privateView = await state(credentials[0]);
      assert.deepEqual(Object.keys(privateView.own.result.row), ['start','end','delta','publicReceived']);
      assert.deepEqual(Object.keys(privateView.own.history.at(-1).row), ['start','end','delta','publicReceived']);
      for (const player of players) {
        await player.refresh();
        assert.match(player.app.innerHTML, /내 비밀 정산/);
        assert.match(player.app.innerHTML, /보유 칩 증감/);
        assert.doesNotMatch(player.app.innerHTML, /사격 양수칩|양수베팅 지급|과녁 변동과 격발 기록/);
        assert.match(player.app.innerHTML, /정산 과녁판/);
        if (round === 2) {
          assert.match(player.app.innerHTML, /시크릿 공개<\/b> · 9번 [+-]?\d+/);
          assert.match(player.app.innerHTML, /turn-point-revealed/);
          const ownResult = (await state(credentials[players.indexOf(player)])).own.result;
          assert.equal(ownResult.board.startDisplay[8], null);
          assert.ok(Number.isInteger(ownResult.board.actual[8]));
          assert.equal(ownResult.board.next, undefined);
        }
        assert.equal((player.app.innerHTML.match(/class="round-report-team"/g) ?? []).length, size);
        await player.click('next');
      }
    }
    await host.refresh();
    assert.match(host.app.innerHTML, /전체 복기/);
    assert.match(host.app.innerHTML, /과녁 변동과 격발 기록/);
    assert.match(host.app.innerHTML, /BLUE · Player 1 2발/);
    await host.click('round-history');
    assert.match(host.history.innerHTML, /2라운드<\/option>/);
    assert.match(host.selectRound(0), /시크릿/);
    assert.doesNotMatch(host.selectRound(0), /자리교체/);
    const end = await state();
    assert.equal(end.final.score.length, size);
    assert.equal(end.final.history.length, 2);
    assert.equal(end.final.history[0].rows[0].win, 1);
  });
}

test('final target recap shows applied cards in order and all shooters on the affected target', () => {
  const game = fresh(2,5,[1,2,3,4,5,6,7,8,9,10],0,5,4);
  const mods = engine.Z(); mods[0] = 2;
  const blockedMods = engine.Z(); blockedMods[6] = -2;
  game.choices = [0,0,1,9].map(z => ({z,grant:engine.Z()}));
  game.plans = [
    [{t:'bounty',mods},{t:'swap',z:1,to:2}],
    [{t:'reverse',z:0},{t:'vest',z:0}],
    [{t:'swap',z:3,to:4},{t:'counter',target:'bounty',z:6}],
    [{t:'swap',z:4,to:5},{t:'bounty',mods:blockedMods}],
  ];
  const html = globalThis.Target180Turn.targetRecap(settle(game),
    i => ['RED','<BLUE>','GREEN','GOLD'][i], type => engine.CARDS[type][0]);
  assert.match(html, /1번 · \+1 → -3/);
  assert.match(html, /RED · <b>현상금 조작<\/b> · \+1 → \+3[\s\S]*&lt;BLUE&gt; · <b>반전<\/b> · \+3 → -3/);
  assert.match(html, /&lt;BLUE&gt; · <b>방탄조끼<\/b> · 사격 0점/);
  assert.match(html, /RED 1발 \/ &lt;BLUE&gt; 1발/);
  assert.match(html, /2번 · \+2 → \+3/);
  assert.match(html, /3번 · \+3 → \+2/);
  assert.doesNotMatch(html, /<h4>[4567]번|GOLD · <b>현상금 조작/);
});

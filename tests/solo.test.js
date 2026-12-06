import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext, runInContext} from 'node:vm';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const scripts = ['card-ui.js', 'turn-ui.js'].map(read);
scripts.push(read('solo/index.html').match(/<script>([\s\S]*?)<\/script>/)[1]);

function solo(count, saved = null) {
  const handlers = {};
  const cues = [];
  const fields = {'player-count': count, total: 5, start: 5, startNeg: 5, difficulty: 'easy'};
  const app = {
    addEventListener(type, handler) { handlers[type] = handler; },
    querySelector() { return null; },
  };
  const context = createContext({
    URL, location: new URL('https://target180.test/solo/'),
    Target180Audio: {mount: () => ({cue: name => cues.push(name)}), button: () => ''},
    document: {getElementById: id => id === 'app' ? app : {value: fields[id]}},
    localStorage: {getItem: () => saved, setItem: (_, value) => { saved = value; }},
  });
  scripts.forEach(script => runInContext(script, context));
  return {
    app, cues,
    run: code => runInContext(code, context),
    click: act => handlers.click({target: {closest: () => ({dataset: {act}})}}),
    saved: () => saved,
  };
}

for (const count of [2, 3, 4]) {
  test(`solo completes five rounds with ${count} individual players`, () => {
    const game = solo(count);
    assert.match(game.app.innerHTML, /개인전 연습 모드/);
    assert.match(game.app.innerHTML, /id="player-count"/);
    assert.match(game.app.innerHTML, /data-act="start"[^>]*>봇전 시작/);
    game.click('start');
    for (let round = 1; round <= 5; round++) {
      assert.equal(game.run('s.teams.length'), count);
      assert.equal(game.run('s.round'), round);
      assert.equal(game.run('s.plans[0]'), null);
      assert.match(game.app.innerHTML, /이번 라운드 필수 카드/);
      if (round === 5) assert.doesNotMatch(game.app.innerHTML, /필수 카드<\/b><span>없음/);
      assert.equal(game.run('s.plans.slice(1).every((plan,k)=>!validate(s,k+1,plan))'), true);
      game.run(`const auto${round}=decideBot(botView(s,0),'easy');priv.d=auto${round}.choice`);
      game.click('submitChoice');
      assert.equal(game.cues.at(-1), 'operation');
      game.run(`priv.d=auto${round}.plan;for(const c of priv.d)if(c.t==='spy')c.used=spyAnswer(s,0,c);turnPanel='review'`);
      game.click('submitCards');
      if (round < 5) game.click('grant-submit');
      assert.equal(game.run('s.phase'), 'result');
      assert.equal(game.run('s.history.at(-1).rows.length'), count);
      assert.equal((game.app.innerHTML.match(/class="round-report-team"/g) ?? []).length, count);
      assert.match(game.app.innerHTML, /data-act="round-history"/);
      assert.match(game.app.innerHTML, /정산 과녁판/);
      assert.match(game.app.innerHTML, /보유 칩 증감/);
      assert.doesNotMatch(game.app.innerHTML, /과녁 변동과 격발 기록|사격 지급: 양수/);
      assert.equal(game.run('roundRecords().at(-1).own.cards.length'), 3);
      assert.doesNotMatch(game.app.innerHTML, /전체 작전 복기|작전 오류/);
      if (round === 1) {
        const resumed = solo(count, game.saved());
        assert.equal(resumed.run('s.teams.length'), count);
        assert.equal(resumed.run('s.phase'), 'result');
      }
      game.click('next');
    }
    assert.equal(game.run('s.phase'), 'end');
    assert.match(game.app.innerHTML, /전체 작전 복기/);
    assert.match(game.app.innerHTML, /과녁 변동과 격발 기록/);
    assert.equal(game.run('s.teams.every((_,i)=>sum(remaining(s,i))===0)'), true);
  });
}

test('free-for-all bets pay each opposing zone once and intel sees every opponent', () => {
  const game = solo(4);
  game.run(`
    s=fresh(2,5,Array(10).fill(1),0,5,4);
    s.choices=[0,1,1,2].map(z=>({z,grant:Z()}));
    const bets=Z(); bets[0]=1; bets[1]=2; bets[2]=1;
    s.plans=[[{t:'positive',bets}],[],[{t:'reverse',z:3}],[{t:'counter',target:'reverse',z:3}]];
    const report=settle(s);
    s.history.push(report);
    s.round=2;
  `);
  assert.equal(game.run('report.rows[0].win'), 3);
  assert.equal(game.run('report.rows[0].publicReceived'), 7);
  assert.equal(game.run('report.effective[2].length'), 0);
  assert.equal(game.run("spyAnswer(s,0,{r:1,target:'reverse'})"), true);
  assert.equal(game.run("spyAnswer(s,2,{r:1,target:'reverse'})"), false);
  assert.equal(game.run('winnerText([{pos:1,neg:0},{pos:4,neg:1},{pos:3,neg:0},{pos:2,neg:1}])'), '공동 1위 · BLUE / GREEN');
});

test('loaded solo aim shows two lines and the signed chip conversion for one target', () => {
  const game = solo(2);
  game.run(`
    s=fresh(2,5,[5,8,-8,1,1,1,1,1,1,1]);s.phase='choice';s.round=2;
    s.history=[{plans:[[],[]],effective:[[{t:'reload'}],[{t:'secret',z:3}]]}];
    priv={i:0,d:{z:0,grant:Z()}};render();
  `);
  assert.equal((game.app.innerHTML.match(/class="turn-aim-line"/g) ?? []).length, 2);
  assert.match(game.app.innerHTML, /\+5 × 2발 = \+10 · 크랙 없음 · 양수 10개 \/ 음수 0개/);
  game.run('priv.d.z=1;render()');
  assert.match(game.app.innerHTML, /\+8 × 2발 = \+16 · 크랙 6개 전환 · 양수 10개 \/ 음수 6개/);
  game.run('priv.d.z=2;render()');
  assert.match(game.app.innerHTML, /-8 × 2발 = -16 · 크랙 6개 전환 · 양수 6개 \/ 음수 10개/);
  game.run('priv.d.z=3;render()');
  assert.match(game.app.innerHTML, /시크릿 구역이라 합계와 크랙 여부를 알 수 없습니다/);
});

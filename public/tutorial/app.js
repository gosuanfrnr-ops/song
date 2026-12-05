import {CARDS, Z, advance, bulletCount, display, fresh, net, settle, sum} from '../engine.js';
import '../card-ui.js';

const cards = globalThis.Target180Cards;
const ownZone = 3, opponentZone = 6, hiddenZone = 8;
const practiceBoard = [1, 2, 1, 4, 2, 1, 3, 2, 1, 3];
const label = zone => `${zone + 1}번`;
const signed = amount => amount > 0 ? `+${amount}` : String(amount).replace('-', '−');
const allocation = (zone, amount) => Z().map((_, index) => index === zone ? amount : 0);
const phases = ['격발 위치', '작전 턴', '현상금 배분', '정산', '2라운드'];
const steps = [
  {action: 'aim', phase: 0, title: '격발 위치를 고르세요', text: '보드의 숫자는 각 구역의 현상금입니다. 이번 예제에서는 현상금이 +4인 4번 구역을 누르세요.'},
  {action: 'lock', phase: 0, title: '4번 구역을 확정하세요', text: '양 팀은 서로의 격발 위치를 모른 채 먼저 확정합니다. 확정한 위치는 작전 턴에서도 유지됩니다.'},
  {action: 'bounty', phase: 1, title: '현상금 조작 카드를 선택하세요', text: '작전 턴에는 카드 3장을 고릅니다. 현상금 조작은 이번 라운드에 적용되는 작전 카드입니다.'},
  {action: 'raise', phase: 1, title: '4번 현상금에 +3점을 더하세요', text: '4번 아래의 + 버튼을 세 번 누르세요. 내가 확정한 구역의 현상금을 높일 수 있습니다.'},
  {action: 'positive', phase: 1, title: '데드풀 양수 카드를 선택하세요', text: '이번에는 상대의 격발 위치를 예측해 내 양수칩을 겁니다.'},
  {action: 'stake', phase: 1, title: '7번에 양수칩 2개를 거세요', text: '이 예제에서는 상대가 7번을 택한다고 가정합니다. 7번 아래의 + 버튼을 두 번 누르세요.'},
  {action: 'reload', phase: 1, title: '장전 카드를 선택하세요', text: '장전은 대비 카드입니다. 구역을 따로 고르지 않아도 다음 라운드에 같은 구역으로 2발을 격발합니다.'},
  {action: 'grant', phase: 2, title: '다음 라운드 4번에 −1점을 배분하세요', text: '현상금 배분은 카드와 별도의 무료 행동입니다. 4번 아래의 − 버튼을 한 번 누르세요. 이 배분은 다음 라운드부터 적용됩니다.'},
  {action: 'submit', phase: 2, title: '작전과 배분을 확정하세요', text: '카드 3장과 다음 라운드 배분이 준비됐습니다. 확정하면 상대가 낸 카드까지 적용해 정산합니다.'},
  {action: 'next', phase: 3, title: '어떻게 계산됐는지 확인하세요', text: '현상금 변화와 칩 이동을 읽은 뒤 2라운드로 넘어가세요.'},
  {phase: 4, title: '2라운드에 도착했습니다', text: '이번에 계산한 칩 잔액과 다음 라운드의 현상금이 적용됐습니다.'},
];
const selectedTypes = ['bounty', 'positive', 'reload'];

export function mountTutorial(root) {
  let step = 0;
  let aimed = null;
  let game = fresh(5, 5, practiceBoard.slice());
  let hand = [];
  let report = null;
  let flipping = false;

  function nextButton(action, content, {className = '', ariaLabel = ''} = {}) {
    const current = Boolean(action) && steps[step].action === action;
    return `<button type="button" class="${className}"${current ? ` data-goal data-action="${action}" aria-describedby="lesson-instruction"` : ' disabled'}${ariaLabel ? ` aria-label="${ariaLabel}"` : ''}>${content}</button>`;
  }

  function chips() {
    const balance = game.teams[0];
    return `<div class="lesson-chips" aria-label="내 보유 칩">
      <span class="chip good">양수 ${balance.pos}개</span>
      <span class="chip bad">음수 ${balance.neg}개</span>
      <span class="chip">순점수 ${signed(net(balance))}점</span>
    </div>`;
  }

  function choice() {
    return `<section class="panel" aria-labelledby="lesson-board-title">
      <h2 id="lesson-board-title">공용 현상금</h2>
      <div class="zonegrid lesson-zones">${display(game).map((value, zone) => nextButton(
        zone === ownZone ? 'aim' : '', `<small>${label(zone)}</small>${signed(value)}`,
        {className: zone === aimed ? 'lesson-chosen' : '', ariaLabel: `${label(zone)} 구역, 현상금 ${signed(value)}`},
      )).join('')}</div>
      ${nextButton('lock', '4번 격발 확정', {className: 'primary full lesson-confirm'})}
    </section>`;
  }

  function allocate(values, zone, action, direction, unit) {
    return `<div class="lesson-alloc">${display(game).map((bounty, index) => {
      const buttonAction = index === zone ? action : '';
      return `<div class="lesson-allocation">
        <small>${label(index)} · ${signed(bounty)}</small>
        <strong>${signed(values[index])}<small>${unit}</small></strong>
        <div class="lesson-adjust">
          ${nextButton(direction === 1 ? buttonAction : '', '+', {ariaLabel: `${label(index)} ${unit} 늘리기`})}
          ${nextButton(direction === -1 ? buttonAction : '', '−', {ariaLabel: `${label(index)} ${unit} 줄이기`})}
        </div>
      </div>`;
    }).join('')}</div>`;
  }

  function plan() {
    return `<section class="panel" aria-labelledby="lesson-card-title">
      <div class="row between"><h2 id="lesson-card-title">카드 선택</h2><b>${hand.length}/3장</b></div>
      <div class="op-card-grid lesson-card-grid">${selectedTypes.map(type => {
        const chosen = hand.some(card => card.t === type);
        return nextButton(type, cards.face(type, CARDS[type][0], '', chosen), {className: `op-card${chosen ? ' lesson-picked' : ''}`});
      }).join('')}</div>
    </section>`;
  }

  function editCard(card, action, zone, unit, limit) {
    const values = card.mods ?? card.bets;
    return `<section class="panel op-card-editor" data-group="${cards.groupFor(card.t)}" aria-labelledby="lesson-effect-title">
      <div class="row between"><h2 id="lesson-effect-title">${CARDS[card.t][0]} · 효과 설정</h2><b>${sum(values)}/${limit}${unit}</b></div>
      ${allocate(values, zone, action, 1, unit)}
    </section>`;
  }

  function draft() {
    const grant = game.choices[0].grant;
    return `<section class="panel" aria-labelledby="lesson-grant-title">
      <h2 id="lesson-grant-title">다음 라운드 현상금 배분</h2>
      ${allocate(grant, ownZone, 'grant', -1, '점')}
      ${nextButton('submit', '작전 3장과 배분 확정', {className: 'primary full lesson-confirm'})}
    </section>`;
  }

  function result() {
    const own = report.rows[0];
    const start = report.base[ownZone];
    const mine = hand[0].mods[ownZone];
    const theirs = sum(report.effective[1].filter(card => card.t === 'bounty').map(card => card.mods[ownZone]));
    const opponentShot = report.shots[1][0];
    const payout = 2 * own.win;
    return `<section class="panel lesson-result" aria-labelledby="lesson-result-title">
      <h2 id="lesson-result-title" tabindex="-1">1라운드 정산</h2>
      <dl class="lesson-breakdown">
        <div><dt>4번 현상금</dt><dd>기본 ${signed(start)}점 + 내 조작 ${mine}점 + 상대 조작 ${theirs}점 = <b>${signed(report.actual[ownZone])}점</b>. 양 팀이 이 구역에 더한 현상금이 모두 합쳐졌습니다.</dd></div>
        <div><dt>격발 칩과 크랙</dt><dd>${label(ownZone)} 명중으로 ${signed(own.hit)}점이 나왔습니다. 10점을 넘은 ${own.posCrack}점이 크랙으로 음수칩이 되어 <b>양수 ${own.shotPos}개와 음수 ${own.shotNeg}개</b>를 받았습니다.</dd></div>
        <div><dt>데드풀 양수</dt><dd>상대는 ${label(opponentShot)}을 격발했습니다. 건 양수칩 ${own.stake}개가 차감되고, 적중한 ${own.win}개의 2배인 <b>양수 ${payout}개</b>를 받았습니다.</dd></div>
      </dl>
      <div class="lesson-totals" aria-label="라운드 종료 내 칩 계산">
        <p class="good"><b>양수 ${own.end.pos}개</b><span>${own.start.pos} 시작 + ${own.shotPos} 사격 − ${own.stake} 베팅 + ${payout} 적중</span></p>
        <p class="bad"><b>음수 ${own.end.neg}개</b><span>${own.start.neg} 시작 + ${own.shotNeg} 크랙</span></p>
        <p><b>순점수 ${signed(own.net)}점</b><span>${own.end.pos} 양수 − ${own.end.neg} 음수</span></p>
      </div>
      <p class="muted lesson-public">공개 지급량은 ${own.publicReceived}개입니다. 이번 사격으로 받은 ${own.shotPos + own.shotNeg}개와 베팅 지급 ${payout}개를 더한 숫자입니다.</p>
      ${nextButton('next', '2라운드로', {className: 'primary full'})}
    </section>`;
  }

  function roundTwo() {
    const grant = report.choices[0].grant[ownZone];
    return `<section class="panel lesson-result" aria-labelledby="lesson-next-title">
      <h2 id="lesson-next-title" tabindex="-1">2라운드 · 공용 현상금</h2>
      <ol class="lesson-board" aria-label="2라운드 구역별 현상금">${display(game).map((value, zone) => `<li${zone === ownZone || zone === hiddenZone ? ' class="lesson-changed"' : ''}>
        <small>${label(zone)}</small><strong>${value === null ? '?' : signed(value)}</strong>
      </li>`).join('')}</ol>
      <dl class="lesson-breakdown">
        <div><dt>4번 · ${signed(game.board[ownZone])}점</dt><dd>1라운드에서 조작한 ${signed(report.actual[ownZone])}점에 다음 라운드 배분 ${signed(grant)}점이 더해졌습니다. 배분은 1라운드 사격 정산에 영향을 주지 않았습니다.</dd></div>
        <div><dt>9번 · ?</dt><dd>상대가 사용한 시크릿으로 이번 라운드에는 양 팀에 현상금이 숨겨집니다. 정산할 때는 실제값을 계산합니다.</dd></div>
        <div><dt>내 격발 ${bulletCount(game, 0)}발</dt><dd>지난 라운드에 장전을 사용했습니다. 이번 라운드에 새로 확정할 한 구역으로 2발을 격발합니다.</dd></div>
      </dl>
      <div class="row lesson-links"><a class="button primary" href="/solo/">솔로 플레이 시작</a><a class="button" href="/tutorial/">다시 연습</a></div>
    </section>`;
  }

  function render(focus = false) {
    const current = steps[step];
    let body;
    switch (current.phase) {
      case 0: body = choice(); break;
      case 1:
        body = plan();
        if (current.action === 'raise') body += editCard(hand[0], 'raise', ownZone, '점', 3);
        if (current.action === 'stake') body += editCard(hand[1], 'stake', opponentZone, '칩', 2);
        break;
      case 2: body = draft(); break;
      case 3: body = result(); break;
      case 4: body = roundTwo(); break;
    }

    root.innerHTML = `
      <ol class="lesson-progress" aria-label="튜토리얼 진행 단계">${phases.map((phase, i) =>
        `<li${i === current.phase ? ' aria-current="step"' : i < current.phase ? ' class="lesson-done"' : ''}>${phase}</li>`,
      ).join('')}</ol>
      ${chips()}
      <section class="panel lesson-guide" aria-live="polite"><h2>${current.title}</h2><p id="lesson-instruction">${current.text}</p></section>
      ${body}`;

    if (focus) {
      const target = root.querySelector(current.phase === 3 ? '#lesson-result-title' : current.phase === 4 ? '#lesson-next-title' : '[data-goal]');
      target?.focus({preventScroll: true});
      target?.scrollIntoView({block: 'nearest'});
    }
  }

  const actions = {
    aim() { aimed = ownZone; },
    lock() { game.choices = [{z: aimed, grant: Z()}, {z: opponentZone, grant: Z()}]; },
    bounty() { hand.push({t: 'bounty', mods: Z()}); },
    raise() { return ++hand[0].mods[ownZone] === 3; },
    positive() { hand.push({t: 'positive', bets: Z()}); },
    stake() { return ++hand[1].bets[opponentZone] === 2; },
    reload() { hand.push({t: 'reload'}); },
    grant() { game.choices[0].grant[ownZone] = -1; },
    submit() {
      game.plans = [hand, [
        {t: 'bounty', mods: allocation(ownZone, 3)},
        {t: 'bounty', mods: allocation(ownZone, 3)},
        {t: 'secret', z: hiddenZone},
      ]];
      report = settle(game);
      game.teams = report.rows.map(row => row.end);
    },
    next() { game = advance(game, report); },
  };

  root.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    const action = button?.dataset.action;
    if (!action || button.disabled || action !== steps[step].action || flipping) return;
    if (button.classList.contains('op-card')) {
      flipping = true;
      try { (await cards.flip(button))?.cancel(); } finally { flipping = false; }
    }
    if (actions[action]() !== false) step++;
    render(true);
  });

  render();
}

const tutorial = globalThis.document?.getElementById('tutorial');
if (tutorial) mountTutorial(tutorial);

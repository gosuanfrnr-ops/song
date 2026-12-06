import {CARDS, SEQ, Z, advance, bulletCount, display, feasible, fresh, mandatory, net, remaining, settle, validate, validChoice} from '../engine.js?v=settlement-board';
import {cardCatalog, guideSteps, rules} from './lessons.js?v=settlement-board';

const ownZone = 3, rivalZone = 6, hiddenZone = 8;
const exampleBoard = [1, 2, 1, 4, 2, 1, 3, 2, 1, 3];

export function createPractice() {
  let game = fresh(5, 5, exampleBoard.slice());
  let revision = 0, report;
  game.phase = 'choice';

  function view() {
    const {phase, teams, choices, round, total} = game;
    const currentCards = phase === 'cards';
    const stock = remaining(game, 0);
    const reports = phase === 'result' ? [...game.history, report] : game.history;
    const ownHistory = reports.map(h => ({round: h.round, row: h.rows[0], choice: h.choices[0], plans: h.plans[0], blocked: []}));
    return {
      mode: 'tutorial', code: '연습 경기', phase, round, total, revision,
      me: {name: '나', team: 0, captain: true}, ready: [false, phase === 'result'],
      board: phase === 'result' ? null : display(game),
      choiceReady: choices.map(Boolean), planReady: game.plans.map(Boolean),
      history: reports.map(h => ({round: h.round, received: h.rows.map(row => row.publicReceived)})),
      own: {
        i: 0, chips: teams[0], score: net(teams[0]), ammo: bulletCount(game, 0),
        stock, mandatory: mandatory(stock, [], round, total),
        combos: currentCards ? feasible(stock, [], round, total).map(combo => combo.map(card => card.t)) : [],
        choice: choices[0], submitted: Boolean(game.plans[0]), draft: null, locked: [],
        plans: game.plans[0], history: ownHistory, result: phase === 'result' ? {...ownHistory.at(-1), board: report} : null,
      },
    };
  }

  function apply(action, data) {
    if (action === 'shot' && game.phase === 'choice' && game.round === 1 && data.z === ownZone) {
      game.choices = [{z: data.z, grant: Z()}, {z: rivalZone, grant: Z()}];
      game.phase = 'cards';
    } else if (action === 'plan' && game.phase === 'cards') {
      const choice = {...game.choices[0], grant: data.grant};
      const rivalMods = Z();
      rivalMods[ownZone] = 3;
      const rivalCards = [{t: 'bounty', mods: rivalMods}, {t: 'bounty', mods: rivalMods}, {t: 'secret', z: hiddenZone}];
      const error = validate(game, 0, data.cards) || validate(game, 1, rivalCards);
      if (error || !validChoice(game, choice)) throw Error(error || '현상금 배분을 확인하세요.');
      game.choices[0] = choice;
      game.plans = [data.cards, rivalCards];
      report = settle(game);
      game.teams = report.rows.map(row => row.end);
      game.phase = 'result';
    } else if (action === 'next' && game.phase === 'result') {
      game = advance(game, report);
      game.phase = 'choice';
    } else {
      throw Error('튜토리얼 안내의 단계를 먼저 진행하세요.');
    }
    revision++;
    return view();
  }

  return {view, apply, get report() { return report; }};
}

export function currentGuide(view, selected, draft, panel, group, grantZone) {
  if (view.round === 2) return 'complete';
  if (view.phase === 'choice') return selected === ownZone ? 'shot' : 'aim';
  if (view.phase === 'result') return 'result';
  if (!draft.cards[0]) return panel === 'group' && group === 'action' ? 'bounty' : 'actionGroup';
  if (draft.cards[0].mods[ownZone] < 3) return panel === 'effect' ? 'raise' : panel === 'group' ? 'backGroup' : 'editBounty';
  if (!draft.cards[1]) {
    if (panel === 'effect') return 'finishEffect';
    return panel === 'group' && group === 'bet' ? 'positive' : 'betGroup';
  }
  if (draft.cards[1].bets[rivalZone] < 2) return panel === 'effect' ? 'stake' : panel === 'group' ? 'backGroup' : 'editBet';
  if (!draft.cards[2]) {
    if (panel === 'effect') return 'finishEffect';
    return panel === 'group' && group === 'prep' ? 'reload' : 'prepGroup';
  }
  if (panel === 'grant') {
    if (grantZone !== ownZone) return 'grantZone';
    return draft.grant[ownZone] === -1 ? 'finishGrant' : 'grant';
  }
  return panel === 'review' ? 'openGrant' : 'openReview';
}

export function createTutorial(dialog, help) {
  const practice = createPractice();
  let step, target, review;

  function open(tab = 'guide') {
    const {title, body, selector} = guideSteps[step];
    const report = practice.report;
    const tabs = [['guide', '진행 안내'], ['rules', '기본 규칙'], ['cards', '카드 10종 예시']];
    dialog.innerHTML = `<div class="lesson-tabs" role="group" aria-label="튜토리얼 자료">${tabs.map(([id, label]) =>
      `<button type="button" data-tab="${id}" aria-pressed="${id === tab}">${label}</button>`,
    ).join('')}</div>
    <div class="lesson-dialog-content">
      <h2 id="lesson-title" tabindex="-1">${tab === 'guide' ? title : tabs.find(([id]) => id === tab)[1]}</h2>
      ${tab === 'rules' ? rules : tab === 'cards' ? cardCatalog(CARDS, SEQ, globalThis.Target180Cards.groups) : typeof body === 'function' ? body(report) : body}
    </div>
    <div class="lesson-dialog-actions">
      ${tab === 'guide' && step === 'complete' ? '<a class="button primary" href="/solo/">솔로 플레이</a><a class="button" href="/tutorial/">다시 연습</a>' : ''}
      <button type="button" data-close class="${selector && tab === 'guide' ? 'primary' : ''}">${selector && tab === 'guide' ? '게임 화면에서 해보기' : '게임 화면 보기'}</button>
    </div>`;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('#lesson-title').focus();
  }

  function guide(root, view, selected, draft, panel, group, grantZone) {
    const nextStep = currentGuide(view, selected, draft, panel, group, grantZone);
    const {selector, review: reviewSelector} = guideSteps[nextStep];
    target = selector ? (panel ? root.querySelector(`.turn-dialog ${selector}`) : null) ?? root.querySelector(selector) : null;
    review = reviewSelector ? root.querySelector(reviewSelector) : null;
    for (const control of root.querySelectorAll('button[data-act]')) {
      if (control !== target) control.disabled = true;
    }
    if (target) target.classList.add('lesson-target');
    if (step !== nextStep) {
      step = nextStep;
      open();
    } else if (!dialog.open && target) {
      target.focus({preventScroll: true});
    }
  }

  help.addEventListener('click', () => open());
  dialog.addEventListener('click', event => {
    const tab = event.target.closest('[data-tab]');
    if (tab) open(tab.dataset.tab);
    else if (event.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const destination = review || target;
    if (destination) {
      destination.focus({preventScroll: true});
      destination.scrollIntoView({block: review ? 'start' : 'center'});
    } else help.focus();
  });

  return {practice, guide};
}

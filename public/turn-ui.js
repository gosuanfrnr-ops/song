(() => {
  const order = ['prep', 'action', 'bet'];
  const pageSize = 4;
  const signed = n => n > 0 ? `+${n}` : String(n);
  const bountyText = value => value === null ? '?' : signed(value);
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);

  function publicReport(round, received, names = ['RED', 'BLUE']) {
    const multiplayer = names.length > 2;
    return `<section class="round-report" aria-label="공개 정산">
      <h2 data-match-report tabindex="-1">${round}라운드 공개 정산</h2>
      <div class="round-report-art${multiplayer ? ' round-report-many' : ''}">
        <picture>
          <source media="(max-width: 680px) and (pointer: coarse)" srcset="../turn-art/result.png" width="941" height="1672">
          <img src="../turn-art/desktop/result.png" width="1672" height="941" alt="" decoding="async">
        </picture>
        <dl class="round-report-counts" aria-label="이번 라운드 획득 칩">${names.map((team, index) => `
          <div class="round-report-team" data-team="${team}">
            <dt class="round-report-team-label">${team}</dt>
            <dd><strong>${received[index]}</strong><small>개</small></dd>
          </div>`).join('')}
        </dl>
      </div>
      <p>이번 라운드에 각 팀이 획득한 칩 개수</p>
    </section>`;
  }

  function aimLines(x, y, shots) {
    return (shots === 2 ? [-1, 1] : [0]).map(offset => {
      const start = 50 + offset * 1.8;
      const end = x + offset * 1.25;
      const line = `polygon(${start - .28}% 100%, ${start + .28}% 100%, ${end + .34}% ${y}%, ${end - .34}% ${y}%)`;
      return `<span class="turn-aim-line" aria-hidden="true" style="--aim-line:${line}"></span>`;
    }).join('');
  }

  function board(values, selected, aimShots = 0, revealed = []) {
    const points = values.map((value, zone) => {
      const angle = (zone + .5) * Math.PI / 10;
      return {value, x: Number((50 - 43 * Math.cos(angle)).toFixed(2)), y: Number((92 - 72 * Math.sin(angle)).toFixed(2))};
    });
    const target = points[selected];
    return `<figure class="turn-board" aria-label="공용 현상금 보드">
      <div class="turn-board-arc" aria-hidden="true"></div>
      ${target && aimShots ? aimLines(target.x, target.y, aimShots) : ''}
      <ol role="list">${points.map(({value, x, y}, zone) => {
        const picked = zone === selected;
        return `<li class="turn-point${picked ? ' turn-point-picked' : ''}${value === null ? ' turn-point-hidden' : value < 0 ? ' turn-point-negative' : ''}${revealed.includes(zone) ? ' turn-point-revealed' : ''}"
          style="--x:${x}%;--y:${y}%">
          <small>${zone + 1}번</small><b>${bountyText(value)}</b>
        </li>`;
      }).join('')}</ol>
    </figure>`;
  }

  function settledBoard({actual, startDisplay, shielded}, shot) {
    const revealed = startDisplay.flatMap((value, zone) => value === null ? [zone] : []);
    return `<section class="panel turn-settled-board" aria-label="정산 과녁판">
      <h2>정산 과녁판</h2>
      ${board(actual, shot, 0, revealed)}
      ${Number.isInteger(shot) ? `<p>내 격발 ${shot + 1}번</p>` : ''}
      ${revealed.length ? `<p class="turn-secret-reveal"><b>시크릿 공개</b> · ${revealed.map(zone => `${zone + 1}번 ${signed(actual[zone])}`).join(' / ')}</p>` : ''}
      ${shielded.length ? `<p>방탄 구역 · ${shielded.map(zone => `${zone + 1}번`).join(', ')} 사격 0점</p>` : ''}
      <small>이번 라운드 격발에 적용된 현상금</small>
    </section>`;
  }

  function chipSummary({start, end, delta}) {
    return `<dl class="round-chip-summary">
      <div><dt>이번 순득점</dt><dd>${signed(delta)}점</dd></div>
      <div><dt>보유 칩 증감</dt><dd>양수 ${signed(end.pos - start.pos)}개 · 음수 ${signed(end.neg - start.neg)}개</dd></div>
      <div><dt>최종 보유</dt><dd>양수 ${end.pos}개 · 음수 ${end.neg}개</dd></div>
    </dl>`;
  }

  function targetRecap(round, playerName, cardName) {
    const values = round.base.slice();
    const changes = values.map(() => []);
    const active = round.effective.flatMap((cards, player) => cards.map(card => ({card, player})));
    const recordValue = (zone, next, entry) => {
      const before = values[zone];
      if (before !== next) changes[zone].push({...entry, effect: `${signed(before)} → ${signed(next)}`});
      values[zone] = next;
    };
    for (const entry of active.filter(e => e.card.t === 'bounty')) {
      entry.card.mods.forEach((delta, zone) => { if (delta) recordValue(zone, values[zone] + delta, entry); });
    }
    const swaps = active.filter(e => e.card.t === 'swap');
    for (const [index, entry] of swaps.entries()) {
      const {z, to} = entry.card;
      const conflict = swaps.some(({card}, other) => index !== other &&
        [card.z, card.to].some(zone => zone === z || zone === to));
      if (conflict) continue;
      const fromValue = values[z];
      recordValue(z, values[to], entry);
      recordValue(to, fromValue, entry);
    }
    for (const entry of active.filter(e => e.card.t === 'reverse')) {
      const {z} = entry.card;
      recordValue(z, -values[z], entry);
    }
    for (const entry of active.filter(e => e.card.t === 'vest')) {
      changes[entry.card.z].push({...entry, effect: '사격 0점'});
    }

    const zones = changes.map((effects, zone) => {
      const shooters = round.shots.flatMap((shots, player) => {
        const count = shots.filter(z => z === zone).length;
        return count ? [`${escape(playerName(player))} ${count}발`] : [];
      });
      if (!effects.length && !shooters.length) return '';
      return `<article class="target-recap-zone">
        <h4>${zone + 1}번 · ${signed(round.base[zone])} → ${signed(round.actual[zone])}</h4>
        ${effects.length ? `<ul>${effects.map(({player, card, effect}) =>
          `<li>${escape(playerName(player))} · <b>${escape(cardName(card.t))}</b> · ${effect}</li>`).join('')}</ul>` : ''}
        <p><b>격발</b> · ${shooters.join(' / ') || '없음'}</p>
      </article>`;
    }).join('');
    return `<section class="target-recap"><h3>과녁 변동과 격발 기록</h3>${zones}</section>`;
  }

  function inventory(cards, expanded = false) {
    const required = cards.filter(card => card.required > 0);
    return `<section class="turn-inventory">
      <p class="turn-mandatory"><b>이번 라운드 필수 카드</b><span>${required.length ?
        required.map(card => `${escape(card.name)} ${card.required}장`).join(' · ') : '없음'}</span></p>
      <details class="turn-stock"${expanded ? ' open' : ''}>
        <summary>남은 카드 ${cards.reduce((sum, card) => sum + card.count, 0)}장</summary>
        <ul>${cards.filter(card => card.count > 0).map(card =>
          `<li><span>${escape(card.name)}</span><b>${card.count}장</b></li>`).join('')}</ul>
      </details>
    </section>`;
  }

  function reloadPreview(values, selected, shots) {
    if (shots !== 2) return '';
    const value = values[selected];
    let text = '같은 구역에 2발 · 격발 점수 합계의 절댓값이 10점을 넘으면 크랙';
    if (value === null) text = `${selected + 1}번 · 시크릿 구역이라 합계와 크랙 여부를 알 수 없습니다.`;
    if (Number.isInteger(value)) {
      const total = value * 2;
      const excess = Math.max(0, Math.abs(total) - 10);
      const kept = Math.abs(total) - excess;
      const [pos, neg] = total < 0 ? [excess, kept] : [kept, excess];
      text = `${selected + 1}번 · 격발 점수 ${signed(value)} × 2발 = ${signed(total)} · ${excess ? `크랙 ${excess}개 전환` : '크랙 없음'} · 양수 ${pos}개 / 음수 ${neg}개`;
    }
    return `<p class="turn-reload-preview" aria-live="polite">${text}<small>공개 현상금 기준 · 작전 효과 적용 전</small></p>`;
  }

  function historyButton(available) {
    return available ? '<button type="button" data-act="round-history" aria-haspopup="dialog">이전 라운드 기록</button>' : '';
  }

  function historyEntry({board: values, received, names, own}) {
    return `${values ? `<h3>라운드 시작 현상금</h3>${board(values, own?.shot)}` : ''}
      <h3>공개 획득 칩</h3>
      <dl class="turn-history-counts">${received.map((n,i) => `<div><dt>${escape(names[i])}</dt><dd>${n}개</dd></div>`).join('')}</dl>
      ${own ? `<h3>내 순점수와 카드</h3>
        <p>순점수 ${signed(own.chips.pos - own.chips.neg)} · 양수 ${own.chips.pos}개 · 음수 ${own.chips.neg}개</p>
        <p>내 격발 ${own.shot + 1}번</p>
        <ol class="turn-summary">${own.cards.map(card => `<li>${escape(card)}</li>`).join('')}</ol>` : ''}`;
  }

  function roundHistory(root, getRecords) {
    let dialog;
    function open() {
      const records = getRecords();
      if (!records.length || dialog?.open) return;
      if (!dialog) {
        dialog = root.ownerDocument.createElement('dialog');
        dialog.className = 'turn-history-dialog';
        dialog.setAttribute('aria-labelledby', 'turn-history-title');
        root.after(dialog);
      }
      dialog.innerHTML = `<header>
        <h2 id="turn-history-title">이전 라운드 기록</h2>
        <form method="dialog"><button type="submit">닫기</button></form>
      </header>
      <label for="turn-history-round">조회할 라운드</label>
      <select id="turn-history-round" autofocus>${records.map((record,index) =>
        `<option value="${index}"${index === records.length - 1 ? ' selected' : ''}>${record.round}라운드</option>`).join('')}</select>
      <div class="turn-history-entry">${historyEntry(records.at(-1))}</div>`;
      const select = dialog.querySelector('select');
      const entry = dialog.querySelector('.turn-history-entry');
      select.addEventListener('change', () => { entry.innerHTML = historyEntry(records[select.value]); });
      dialog.scrollTop = 0;
      dialog.showModal();
    }
    function raise() {
      if (!dialog?.open || !root.querySelector('.turn-dialog[open]')) return;
      const scrollTop = dialog.scrollTop;
      dialog.close();
      dialog.showModal();
      dialog.scrollTop = scrollTop;
    }
    return {open, raise};
  }

  function boardPeek({values, shot, chips}) {
    return `<div class="turn-peek">
      <button type="button" class="turn-peek-button" data-board-peek aria-expanded="false" aria-controls="turn-peek-board">누르고 보드 보기</button>
      <section id="turn-peek-board" class="turn-peek-overlay" popover="manual" aria-label="현재 공용 현상금" hidden>
        <div class="turn-peek-panel">
          <div class="turn-peek-heading"><b>공용 현상금</b><strong>내 격발 ${shot + 1}번</strong></div>
          ${board(values, shot)}
          <div class="turn-peek-score"><span>양수 ${chips.pos}</span><span>음수 ${chips.neg}</span><b>순점수 ${signed(chips.pos - chips.neg)}</b></div>
        </div>
      </section>
    </div>`;
  }

  function grantDesk(values, grant, selected, validAlloc, player, showHistory = false) {
    const used = grant.reduce((sum, value) => sum + Math.abs(value), 0);
    const adjust = delta => {
      if (selected < 0) return false;
      const next = grant.slice();
      next[selected] += delta;
      return validAlloc(next);
    };
    const target = selected < 0 ? '책상 위 구역을 선택하세요' :
      `${selected + 1}번 · 기존 ${bountyText(values[selected])} / 배분 ${signed(grant[selected])}점`;
    return `<section class="grant-turn" aria-labelledby="grant-title">
      <header class="grant-header">
        <div><h2 id="grant-title" tabindex="-1">현상금 배분</h2>
          <p>절댓값 합계 0~3점 · 다음 라운드부터 적용</p></div>
        <div class="turn-tools">${historyButton(showHistory)}${boardPeek({values, ...player})}${globalThis.Target180Audio?.button() || ''}</div>
      </header>
      <div class="grant-desk" role="group" aria-label="현상금을 배분할 구역">
        <div class="grant-arc" aria-hidden="true"></div>
        ${values.map((value, zone) => {
          const angle = (zone + .5) * Math.PI / 10;
          const bounty = bountyText(value);
          const amount = grant[zone];
          return `<button type="button" class="grant-token" data-act="grant-zone" data-z="${zone}" aria-pressed="${zone === selected}"
            aria-label="${zone + 1}번 구역, 공용 현상금 ${bounty}, 배분 ${signed(amount)}점"
            style="--x:${(50 - 43 * Math.cos(angle)).toFixed(2)}%;--y:${(53 + 34 * Math.sin(angle)).toFixed(2)}%">
            <small>${zone + 1}번</small><b>${bounty}</b>${amount ? `<span class="grant-token-change" aria-hidden="true">${signed(amount)}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      <div class="grant-controls" aria-label="현상금 조절">
        <div class="grant-totals"><b aria-live="polite">${target}</b><small>${used}/3점 사용</small></div>
        <div class="grant-adjustments">
          <button type="button" data-act="grant-adjust" data-d="-1" aria-label="선택 구역 현상금 1점 감소"${adjust(-1) ? '' : ' disabled'}>−</button>
          <button type="button" data-act="grant-adjust" data-d="1" aria-label="선택 구역 현상금 1점 증가"${adjust(1) ? '' : ' disabled'}>+</button>
          <button type="button" data-act="grant-reset"${used ? '' : ' disabled'}>초기화</button>
        </div>
        <div class="grant-footer">
          <button type="button" data-act="grant-back">작전으로 돌아가기</button>
          <button type="button" data-act="grant-submit" class="primary">배분 및 작전 확정</button>
        </div>
      </div>
    </section>`;
  }

  function categories(groups, active) {
    return `<div class="turn-categories" role="group" aria-label="카드 분류">${order.map(id =>
      `<button type="button" data-act="card-category" data-group="${id}"${active ? ` aria-pressed="${active === id}"` : ' aria-haspopup="dialog"'}>${groups[id].label}</button>`,
    ).join('')}</div>`;
  }

  function cardPage(items, requestedPage) {
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Math.max(0, Math.min(requestedPage, pages - 1));
    return `<div class="op-card-grid turn-card-grid">${items.slice(page * pageSize, (page + 1) * pageSize).join('') || '<p>이 분류의 카드가 없습니다.</p>'}</div>${pages > 1 ? `
      <div class="turn-pages"><button type="button" data-act="card-page" data-page="${page - 1}" ${page === 0 ? 'disabled' : ''}>이전</button>
        <small>${page + 1} / ${pages}</small><button type="button" data-act="card-page" data-page="${page + 1}" ${page + 1 === pages ? 'disabled' : ''}>다음</button></div>` : ''}`;
  }

  function dialog(title, body, actions, group = '', peek, showHistory = false) {
    return `<dialog class="turn-dialog" aria-labelledby="turn-title"${group ? ` data-group="${group}"` : ''}>
      <header><h3 id="turn-title" tabindex="-1">${title}</h3><div class="turn-tools">${historyButton(showHistory)}${peek ? boardPeek(peek) : ''}${globalThis.Target180Audio?.button() || ''}</div></header>
      <div class="turn-dialog-body">${body}</div>
      <footer>${actions}</footer>
    </dialog>`;
  }

  function show(root, onBack, opening) {
    const dialog = root.querySelector('.turn-dialog');
    if (!dialog) return;
    dialog.addEventListener('cancel', event => { event.preventDefault(); onBack(); });
    dialog.showModal();
    dialog.querySelector('#turn-title').focus({preventScroll: true});
    if (!opening?.width || !opening.height) return;

    const popup = dialog.getBoundingClientRect();
    if (!popup.width || !popup.height) return;
    const x = opening.left - popup.left + (opening.width - popup.width) / 2;
    const y = opening.top - popup.top + (opening.height - popup.height) / 2;
    dialog.style.setProperty('--turn-entry', `translate3d(${x}px, ${y}px, 0) scale(${opening.width / popup.width}, ${opening.height / popup.height})`);
    dialog.classList.add('turn-dialog-opening');
  }

  function enableBoardPeek(root) {
    let active;
    const getButton = event => event.target.closest?.('button[data-board-peek]');
    const isHoldKey = key => key === ' ' || key === 'Enter';
    function hide() {
      if (!active) return;
      const {button, overlay} = active;
      active = null;
      if (overlay.isConnected) overlay.hidePopover?.();
      overlay.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }

    function reveal(button, mode, pointerId) {
      hide();
      const overlay = button.nextElementSibling;
      if (!overlay) return;
      active = {button, overlay, mode, pointerId};
      overlay.hidden = false;
      overlay.showPopover?.();
      button.setAttribute('aria-expanded', 'true');
    }

    root.addEventListener('pointerdown', event => {
      const button = getButton(event);
      if (!button || event.button !== 0 || event.isPrimary === false) return;
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      reveal(button, 'pointer', event.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      root.addEventListener(type, event => { if (active?.pointerId === event.pointerId) hide(); });
    }
    root.addEventListener('contextmenu', event => { if (getButton(event)) event.preventDefault(); });
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && active) {
        event.preventDefault();
        event.stopPropagation();
        hide();
        return;
      }
      const button = getButton(event);
      if (!button || !isHoldKey(event.key)) return;
      event.preventDefault();
      if (!event.repeat) reveal(button, 'key');
    });
    root.addEventListener('keyup', event => {
      if (!isHoldKey(event.key) || !getButton(event)) return;
      event.preventDefault();
      if (active?.mode === 'key') hide();
    });
    root.addEventListener('click', event => {
      const button = getButton(event);
      if (!button || event.detail !== 0) return;
      if (active?.button === button) hide();
      else reveal(button, 'accessibility');
    });
    root.addEventListener('focusout', event => { if (event.target === active?.button) hide(); });
    globalThis.addEventListener?.('blur', hide);
  }

  globalThis.Target180Turn = {board, settledBoard, chipSummary, targetRecap, inventory, reloadPreview, grantDesk, publicReport, categories, cardPage, dialog, show, enableBoardPeek, historyButton, roundHistory};
})();

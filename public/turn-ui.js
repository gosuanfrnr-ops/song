(() => {
  const order = ['prep', 'action', 'bet'];
  const pageSize = 4;
  const signed = n => n > 0 ? `+${n}` : String(n);

  function board(values, selected) {
    return `<figure class="turn-board" aria-label="공용 현상금 보드">
      <div class="turn-board-arc" aria-hidden="true"></div>
      <ol role="list">${values.map((value, zone) => {
        const angle = (zone + .5) * Math.PI / 10;
        return `<li class="turn-point${zone === selected ? ' turn-point-picked' : ''}${value === null ? ' turn-point-hidden' : value < 0 ? ' turn-point-negative' : ''}"
          style="--x:${(50 - 43 * Math.cos(angle)).toFixed(2)}%;--y:${(92 - 72 * Math.sin(angle)).toFixed(2)}%">
          <small>${zone + 1}번</small><b>${value === null ? '?' : signed(value)}</b>
        </li>`;
      }).join('')}</ol>
    </figure>`;
  }

  function grantDesk(values, grant, selected, validAlloc) {
    const used = grant.reduce((sum, value) => sum + Math.abs(value), 0);
    const adjust = delta => {
      if (selected < 0) return false;
      const next = grant.slice();
      next[selected] += delta;
      return validAlloc(next);
    };
    const target = selected < 0 ? '책상 위 구역을 선택하세요' : `${selected + 1}번 · 배분 ${signed(grant[selected])}점`;
    return `<section class="grant-turn" aria-labelledby="grant-title">
      <header class="grant-header">
        <h2 id="grant-title" tabindex="-1">현상금 배분</h2>
        <p>절댓값 합계 0~3점 · 다음 라운드부터 적용</p>
      </header>
      <div class="grant-desk" role="group" aria-label="현상금을 배분할 구역">
        <div class="grant-arc" aria-hidden="true"></div>
        ${values.map((value, zone) => {
          const angle = (zone + .5) * Math.PI / 10;
          const bounty = value === null ? '?' : signed(value);
          const amount = grant[zone];
          return `<button type="button" class="grant-token" data-act="grant-zone" data-z="${zone}" aria-pressed="${zone === selected}"
            aria-label="${zone + 1}번 구역, 공용 현상금 ${bounty}, 배분 ${signed(amount)}점"
            style="--x:${(50 - 43 * Math.cos(angle)).toFixed(2)}%;--y:${(53 + 34 * Math.sin(angle)).toFixed(2)}%">
            <b>${zone + 1}</b><small>${amount ? signed(amount) : '·'}</small>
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

  function dialog(title, body, actions, group = '') {
    return `<dialog class="turn-dialog" aria-labelledby="turn-title"${group ? ` data-group="${group}"` : ''}>
      <header><h3 id="turn-title" tabindex="-1">${title}</h3></header>
      <div class="turn-dialog-body">${body}</div>
      <footer>${actions}</footer>
    </dialog>`;
  }

  function show(root, onBack) {
    const dialog = root.querySelector('.turn-dialog');
    if (!dialog) return;
    dialog.addEventListener('cancel', event => { event.preventDefault(); onBack(); });
    dialog.showModal();
    dialog.querySelector('#turn-title').focus({preventScroll: true});
  }

  globalThis.Target180Turn = {board, grantDesk, categories, cardPage, dialog, show};
})();

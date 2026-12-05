(() => {
  const order = ['prep', 'action', 'bet'];
  const pageSize = 4;
  const signed = n => n > 0 ? `+${n}` : String(n);

  function board(values, selected) {
    return `<figure class="turn-board" aria-label="180도 공용 현상금">
      <div class="turn-board-arc" aria-hidden="true"></div>
      <ol role="list">${values.map((value, zone) => {
        const angle = (zone + .5) * Math.PI / 10;
        return `<li class="turn-point${zone === selected ? ' turn-point-picked' : ''}${value === null ? ' turn-point-hidden' : value < 0 ? ' turn-point-negative' : ''}"
          style="--x:${(50 - 43 * Math.cos(angle)).toFixed(2)}%;--y:${(92 - 72 * Math.sin(angle)).toFixed(2)}%">
          <small>${zone + 1}번</small><b>${value === null ? '?' : signed(value)}</b>
        </li>`;
      }).join('')}</ol><span aria-hidden="true" class="turn-board-angle">180°</span>
    </figure>`;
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

  globalThis.Target180Turn = {board, categories, cardPage, dialog, show};
})();

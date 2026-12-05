(() => {
  const groups = {
    prep: {label: '대비', types: ['spy', 'secret', 'reload']},
    bet: {label: '도박', types: ['positive', 'negative']},
    action: {label: '작전카드', types: ['counter', 'bounty', 'swap', 'reverse', 'vest']},
  };
  const art = {
    spy: ['◉', '지난 라운드에 상대가 작전카드를 냈는지 조회'],
    secret: ['?', '다음 라운드에 한 구역의 현상금을 숨김'],
    reload: ['Ⅱ', '다음 라운드에 같은 구역으로 2발 격발'],
    positive: ['+', '적중한 양수칩을 2배로 지급'],
    negative: ['−', '적중한 음수칩을 양수칩으로 교환'],
    counter: ['⊘', '종류와 구역이 일치하는 상대 카드 1장 무효'],
    bounty: ['◆', '이번 라운드 현상금에 ±1~3점 분산'],
    swap: ['⇄', '두 구역의 현상금을 교환'],
    reverse: ['±', '한 구역의 현상금 부호를 반전'],
    vest: ['⬟', '한 구역에 적중한 양 팀 사격을 0점으로 처리'],
  };

  const groupFor = type => Object.keys(groups).find(key => groups[key].types.includes(type));

  function face(type, title, copy, chosen) {
    const group = groupFor(type);
    const [symbol, description] = art[type];
    return `<span class="op-card-turn" data-group="${group}">
      <span class="op-card-front">
        <span class="op-card-meta">${groups[group].label}<span>${chosen ? '선택됨' : copy}</span></span>
        <span class="op-card-art" data-type="${type}" aria-hidden="true">${symbol}</span>
        <strong>${title}</strong><span class="op-card-desc">${description}</span>
      </span>
      <span class="op-card-back" aria-hidden="true">180°</span>
    </span>`;
  }

  async function flip(button) {
    const card = button.querySelector('.op-card-turn');
    if (!card?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = card.animate([{transform: 'rotateY(0deg)'}, {transform: 'rotateY(180deg)'}], {
      duration: 340, easing: 'ease-in-out', fill: 'forwards',
    });
    try { await animation.finished; } catch {}
    return animation;
  }

  function focusEffect(id) {
    const heading = document.getElementById(id);
    if (!heading) return;
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  }

  globalThis.Target180Cards = {groups, groupFor, face, flip, focusEffect};
})();


(function(){
  function applyStyle(){
    const phrase = 'CUSTOMER BEPAR HISHOB';
    const nodes = document.querySelectorAll('body *');

    for (const node of nodes) {
      if (node.children.length > 0) continue;
      if ((node.textContent || '').trim().toUpperCase() !== phrase) continue;

      let target = node;
      for (let i = 0; i < 8 && target.parentElement; i++) {
        target = target.parentElement;
        if (target === document.body) break;

        const s = getComputedStyle(target);
        const bg = s.backgroundColor;
        const hasBackground =
          bg !== 'transparent' &&
          bg !== 'rgba(0, 0, 0, 0)' &&
          target.offsetWidth > 100 &&
          target.offsetHeight > 35;

        if (hasBackground) {
          target.style.setProperty(
            'background', 'rgba(255,255,255,0.80)', 'important'
          );
          target.style.setProperty('background-image', 'none', 'important');
          target.style.setProperty(
            'border', '1px solid #064E3B', 'important'
          );
          return;
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyStyle);
  } else {
    applyStyle();
  }
  window.addEventListener('load', applyStyle);
})();

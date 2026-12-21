
(function(){
  function updateButtonBorders(){
    document.querySelectorAll(
      'button, .btn, input[type="button"], input[type="submit"]'
    ).forEach(function(el){
      var s = getComputedStyle(el);
      var color = s.backgroundColor;
      var image = s.backgroundImage;

      if (image && image !== 'none') {
        var match = image.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/);
        if (match) color = match[0];
      }

      if (!color || color === 'transparent' ||
          color === 'rgba(0, 0, 0, 0)') {
        color = s.color;
      }

      el.style.setProperty('border-width', '2px', 'important');
      el.style.setProperty('border-style', 'solid', 'important');
      el.style.setProperty('border-color', color, 'important');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateButtonBorders);
  } else {
    updateButtonBorders();
  }
  window.addEventListener('load', updateButtonBorders);
})();

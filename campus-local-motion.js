/* Optional registered raster motion for scenes that have no ambient film. */
window.CampusLocalMotion = (() => {
  const game = document.getElementById('game');
  const world = document.getElementById('world');
  const canvas = document.createElement('canvas');
  canvas.width = 836;
  canvas.height = 470;
  canvas.hidden = true;
  canvas.className = 'campus-local-motion';
  canvas.setAttribute('aria-hidden', 'true');
  world.prepend(canvas);
  const painter = new window.CampusScene.EnvironmentAnimator(
    canvas, null, undefined, () => window.CampusExperience.motionEnabled
  );
  const art = window.FridayEffects.landscape;
  const effects = {
    track: art({
      asset:'assets/track.jpg',
      leaves:[[702,8,205,110],[928,16,205,145],[1124,55,295,182],[1358,246,208,173]],
      lights:[[[1014,649],[1138,626],[1354,657],[1249,686]]],
      strength:.82,
    }),
    home: art({
      asset:'assets/home.jpg',
      leaves:[[318,48,105,219],[561,80,139,117]],
      cloth:[[115,125,150,347,.52]],
      strength:.62,
    }),
    secondYear: art({
      asset:'assets/year-newclass-v15.jpg',
      leaves:[[209,46,115,151],[306,201,87,193]],
      cloth:[[63,103,137,254,.53],[402,104,142,300,.52]],
      lights:[[[618,738],[677,717],[828,767],[766,789]]],
      strength:.66,
    }),
  };
  let previous = '';

  function show({place, week}, covered) {
    const key = game.classList.contains('at-title') ? 'title'
      : place==='classroom' && week>=21 ? 'secondYear'
      : place;
    const isBook = game.classList.contains('weekend-active') || game.classList.contains('on-holiday');
    world.dataset.crop = key;
    if (previous && previous!==key) {
      for (const transition of world.getAnimations()) transition.cancel();
      if (!covered && !isBook && painter.enabled && painter.active) {
        world.animate?.([{opacity:.79},{opacity:1}],{duration:245,easing:'ease-out'});
      }
    }
    previous = key;
    painter.show(!covered && !isBook ? effects[key] ?? null : null);
  }
  return {show};
})();

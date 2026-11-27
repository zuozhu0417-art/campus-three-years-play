/* Prefer landscape on phone entry without changing the device's rotation settings. */
(() => {
  const dialog = document.getElementById('landscape-gate');
  const portraitPhone = matchMedia('(orientation: portrait) and (max-width: 600px) and (pointer: coarse) and (hover: none)');
  const key = 'campus-portrait-this-session';

  try {
    if (sessionStorage.getItem(key) === 'yes') return;
  } catch { /* Older or restricted browsers can still dismiss the prompt. */ }

  if (!portraitPhone.matches || typeof dialog.showModal !== 'function') return;
  dialog.showModal();

  function resume() {
    portraitPhone.removeEventListener('change', onOrientationChange);
    dialog.close();
    const target = document.querySelector('#continue-game:not(:disabled)') || document.getElementById('new-game');
    target.focus({preventScroll:true});
  }

  function onOrientationChange() {
    if (!portraitPhone.matches) resume();
  }

  function keepPortrait() {
    try { sessionStorage.setItem(key, 'yes'); } catch {}
    resume();
  }

  portraitPhone.addEventListener('change', onOrientationChange);
  document.getElementById('keep-portrait').addEventListener('click', keepPortrait);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    keepPortrait();
  });
})();

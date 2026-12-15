/* Page « La table » : onglets des menus, jour courant, coefficient. */
{
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = t => {
    for (const b of tabs) {
      const on = b === t;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    }
    t.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') select(tabs[(i + 1) % tabs.length]);
      if (e.key === 'ArrowLeft') select(tabs[(i - 1 + tabs.length) % tabs.length]);
    });
  });

  const days = document.querySelectorAll('[data-hours] div');
  const idx = (new Date().getDay() + 6) % 7;
  if (days[idx]) { days[idx].classList.add('now'); days[idx].setAttribute('aria-current', 'date'); }

  const LUNE = 14.77 * 86400e3, REF = new Date(2026, 0, 1, 10, 12).getTime();
  const coef = Math.round(72 + 26 * Math.cos(2 * Math.PI * ((Date.now() - REF) % LUNE) / LUNE));
  const out = document.querySelector('[data-coef]');
  if (out) out.textContent = `coefficient ${coef}, ${coef >= 70 ? 'vives-eaux' : 'mortes-eaux'}`;
  const pick = coef >= 70 ? tabs[0] : tabs[1];
  if (pick) { for (const b of tabs) { const on = b === pick; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = !on; } }
}

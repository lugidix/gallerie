/* Page « Le bain » : calcul du rituel et passage à la réservation. */
{
  const form = document.getElementById('rituel');
  const boxes = [...form.querySelectorAll('input[type=checkbox]')];
  const dur = form.querySelector('[data-dur]'), sum = form.querySelector('[data-sum]');
  const fmt = m => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`);
  const update = () => {
    const on = boxes.filter(b => b.checked);
    const m = on.reduce((a, b) => a + +b.dataset.min, 0), e = on.reduce((a, b) => a + +b.dataset.eur, 0);
    dur.textContent = m ? fmt(m) : '—';
    sum.textContent = `${e} €`;
    form.querySelector('button').disabled = !on.length;
    return { steps: on.map(b => b.closest('label').querySelector('b').textContent), eur: e, min: m };
  };
  form.addEventListener('change', update);
  form.addEventListener('submit', e => {
    e.preventDefault();
    try { sessionStorage.setItem('albatre-rituel', JSON.stringify(update())); } catch {}
    location.href = 'reserver.html';
  });
  update();
  const days = document.querySelectorAll('[data-hours] div');
  const idx = (new Date().getDay() + 6) % 7;
  if (days[idx]) { days[idx].classList.add('now'); days[idx].setAttribute('aria-current', 'date'); }
}

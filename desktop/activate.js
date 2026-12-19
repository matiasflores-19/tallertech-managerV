const id = document.querySelector('#id');
id.value = new URLSearchParams(location.search).get('id');
document.querySelector('div button').onclick = async event => {
  const btn = event.currentTarget;
  id.select();
  try { await navigator.clipboard.writeText(id.value); btn.textContent = 'Copiado'; }
  catch { btn.textContent = 'Usá Ctrl+C'; }
};
document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const msg = document.querySelector('small');
  try {
    if (!await window.activateDesktop(document.querySelector('#code').value))
      msg.textContent = 'La licencia no corresponde a este equipo o está incompleta.';
  } catch { msg.textContent = 'No se pudo guardar la licencia. Revisá los permisos de tu perfil.'; }
};

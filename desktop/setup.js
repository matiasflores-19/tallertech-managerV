document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const message = document.querySelector('small');
  const password = document.querySelector('#password').value;
  if (password !== document.querySelector('#repeat').value) {
    message.textContent = 'Las contraseñas no coinciden.';
    return;
  }
  if (!await window.createWorkshop(document.querySelector('#workshop').value, password)) {
    message.textContent = 'Revisá el nombre y usá de 12 a 72 caracteres con letras y números (máximo 72 bytes).';
  }
};

let installPrompt;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;

  const actions = document.querySelector('.actions');
  if (!actions || document.querySelector('#install-app-button')) return;

  const button = document.createElement('button');
  button.id = 'install-app-button';
  button.type = 'button';
  button.className = 'secondary-button';
  button.textContent = 'Install App';
  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = undefined;
    button.remove();
    await prompt.prompt();
  });
  actions.append(button);
});

window.addEventListener('appinstalled', () => {
  installPrompt = undefined;
  document.querySelector('#install-app-button')?.remove();
});

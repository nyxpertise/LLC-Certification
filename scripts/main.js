/* Local interactions. No credentials, remote submissions, or WordPress needed. */
window.colibriFrontendData = window.colibriFrontendData || [];

document.querySelectorAll('[data-local-form]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    let message = form.querySelector('.local-form-status');
    if (!message) {
      message = document.createElement('p');
      message.className = 'local-form-status';
      message.setAttribute('role', 'status');
      message.setAttribute('aria-live', 'polite');
      form.append(message);
    }
    message.textContent = form.matches('[role="search"]')
      ? 'La vérification nécessite une connexion à la base de certificats. Aucun certificat n’a été vérifié.'
      : 'Votre message n’a pas été envoyé. Connectez un service d’envoi pour activer ce formulaire.';
  });
});

document.querySelectorAll('.siteleads-widget').forEach(widget => {
  widget.removeAttribute('data-init-state');
  widget.removeAttribute('data-initial-delay');
  const toggle = widget.querySelector('.siteleads-button');
  const channels = widget.querySelector('.siteleads-widget__channels');
  if (!toggle || !channels) return;
  channels.id = 'contact-channels';
  toggle.type = 'button';
  toggle.setAttribute('aria-label', 'Ouvrir les options de contact');
  toggle.setAttribute('aria-controls', channels.id);
  toggle.setAttribute('aria-expanded', 'false');

  function setOpen(open) {
    channels.classList.toggle('sl-show-channels', open);
    channels.setAttribute('aria-hidden', String(!open));
    channels.querySelectorAll('a').forEach(a => a.tabIndex = open ? 0 : -1);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer les options de contact' : 'Ouvrir les options de contact');
  }
  setOpen(false);
  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    widget.querySelector('.siteleads-greeting')?.remove();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setOpen(false);
  });
  channels.querySelectorAll('a').forEach(link => {
    const channel = link.dataset.channel;
    link.setAttribute('aria-label', link.textContent.trim());
    link.addEventListener('click', event => {
      event.preventDefault();
      if (channel === 'email') {
        const contact = document.querySelector('#contact');
        if (contact) {
          contact.scrollIntoView({ behavior: 'smooth' });
          document.querySelector('[name="your-name"]')?.focus({ preventScroll: true });
        } else {
          window.location.href = '../index.html#contact';
        }
      } else {
        let notice = widget.querySelector('.local-contact-notice');
        if (!notice) {
          notice = document.createElement('div');
          notice.className = 'local-contact-notice';
          notice.setAttribute('role', 'status');
          widget.append(notice);
        }
        notice.textContent = 'Le numéro de contact n’est pas renseigné sur le site d’origine.';
      }
      setOpen(false);
    });
  });
});

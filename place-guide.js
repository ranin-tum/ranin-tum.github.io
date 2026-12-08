(() => {
  const dialog = document.querySelector('#place-dialog');
  const content = dialog.querySelector('.place-dialog-content');
  const title = dialog.querySelector('#place-dialog-title');
  let trigger;

  document.querySelectorAll('[data-place-guide]').forEach(button => {
    button.addEventListener('click', () => {
      const template = document.getElementById(button.dataset.placeGuide);
      if (!template) return;
      trigger = button;
      title.textContent = template.dataset.guideTitle;
      content.replaceChildren(template.content.cloneNode(true));
      content.scrollTop = 0;

      const gallery = content.querySelector('[data-guide-gallery]');
      const thumbs = [...gallery.querySelectorAll('.guide-photo-thumb')];
      const main = gallery.querySelector('.guide-photo-main');
      let current = 0;
      function showPhoto(index) {
        current = (index + thumbs.length) % thumbs.length;
        const photo = thumbs[current];
        main.src = photo.dataset.guideSrc;
        main.alt = photo.dataset.guideCaption;
        gallery.querySelector('.guide-photo-caption').textContent = photo.dataset.guideCaption;
        const credit = gallery.querySelector('.guide-photo-credit');
        credit.textContent = `ภาพ · ${photo.dataset.guideCredit}`;
        credit.href = photo.dataset.guideSource;
        gallery.querySelector('.guide-photo-count').textContent = `${current + 1} / ${thumbs.length}`;
        thumbs.forEach((item, n) => {
          item.classList.toggle('selected', n === current);
          item.setAttribute('aria-pressed', String(n === current));
        });
      }
      thumbs.forEach((photo, index) => photo.addEventListener('click', () => showPhoto(index)));
      gallery.querySelector('.guide-photo-prev').addEventListener('click', () => showPhoto(current - 1));
      gallery.querySelector('.guide-photo-next').addEventListener('click', () => showPhoto(current + 1));
      gallery.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          showPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
        }
      });
      document.body.classList.add('place-viewing');
      dialog.showModal();
      dialog.querySelector('.place-dialog-close').focus();
    });
  });
  dialog.querySelector('.place-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('place-viewing');
    if (trigger) trigger.focus({preventScroll: true});
  });
})();

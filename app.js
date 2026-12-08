const toast = document.querySelector('#toast');
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}
document.querySelector('#share-trip').addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  if (navigator.share) {
    try {
      await navigator.share({title: document.title, text: 'Japan Winter Journey · 29 ธ.ค. 2026 – 6 ม.ค. 2027', url});
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    notify('คัดลอกลิงก์ทริปแล้ว ส่งให้ผู้ร่วมเดินทางได้เลย');
  } catch {
    notify('คัดลอกลิงก์จากแถบที่อยู่เพื่อแชร์ทริปได้ครับ');
  }
});
document.querySelector('#print-trip').addEventListener('click', () => window.print());
const dayLinks = [...document.querySelectorAll('.day-rail a')];
const sections = [...document.querySelectorAll('article.day')];
let scheduled = false;
let activeDayId;
function updateDay() {
  scheduled = false;
  if (!sections.length) return;
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= 210) current = section;
    else break;
  }
  dayLinks.forEach(link => {
    const active = link.hash === '#' + current.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (current.id !== activeDayId) {
    activeDayId = current.id;
    const selected = dayLinks.find(link => link.hash === '#' + current.id);
    if (selected) {
      const rail = selected.parentElement;
      const target = selected.getBoundingClientRect();
      const bounds = rail.getBoundingClientRect();
      rail.scrollTo({left: rail.scrollLeft + target.left - bounds.left - (rail.clientWidth - target.width) / 2, behavior: 'auto'});
    }
  }
}
window.addEventListener('scroll', () => {
  if (!scheduled) {scheduled = true; requestAnimationFrame(updateDay);}
}, {passive: true});
updateDay();

const photoDialog = document.querySelector('#photo-dialog');
const photoImage = document.querySelector('#photo-dialog-image');
const photoTitle = document.querySelector('#photo-dialog-title');
const photoCaption = document.querySelector('#photo-dialog-caption');
const photoCount = document.querySelector('#photo-dialog-count');
const photoSource = document.querySelector('#photo-dialog-source');
let photoGroup = [];
let photoIndex = 0;
function showPhoto(index) {
  photoIndex = (index + photoGroup.length) % photoGroup.length;
  const button = photoGroup[photoIndex];
  photoImage.src = button.dataset.photoSrc;
  photoImage.alt = button.dataset.photoTitle;
  photoTitle.textContent = button.dataset.photoTitle;
  photoCaption.textContent = button.dataset.photoCaption;
  photoCount.textContent = `${photoIndex + 1} / ${photoGroup.length}`;
  photoDialog.querySelectorAll(".photo-prev, .photo-next").forEach(b => { b.disabled = photoGroup.length < 2; });
  photoSource.textContent = `ภาพ · ${button.dataset.photoCredit || ''}`;
  const sourceUrl = button.dataset.photoSource || '';
  photoSource.hidden = !sourceUrl;
  if (sourceUrl) photoSource.href = sourceUrl;
  else photoSource.removeAttribute('href');
}
document.querySelectorAll('[data-photo-src]').forEach(button => {
  button.addEventListener('click', () => {
    photoGroup = [...button.closest('.destination-card').querySelectorAll('[data-photo-src]')];
    showPhoto(photoGroup.indexOf(button));
    photoDialog.showModal();
    document.body.classList.add('photo-viewing');
  });
});
photoDialog.querySelector('.photo-close').addEventListener('click', () => photoDialog.close());
photoDialog.querySelector('.photo-prev').addEventListener('click', () => showPhoto(photoIndex - 1));
photoDialog.querySelector('.photo-next').addEventListener('click', () => showPhoto(photoIndex + 1));
photoDialog.addEventListener('click', event => {
  if (event.target === photoDialog) photoDialog.close();
});
photoDialog.addEventListener('close', () => document.body.classList.remove('photo-viewing'));
photoDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') {event.preventDefault(); showPhoto(photoIndex - 1);}
  if (event.key === 'ArrowRight') {event.preventDefault(); showPhoto(photoIndex + 1);}
});

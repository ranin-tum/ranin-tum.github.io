const area = document.querySelector('#catalog-area');
const groups = document.querySelectorAll('.catalog-group');

area.closest('.catalog-filter').hidden = false;
area.addEventListener('change', () => {
  for (const group of groups) {
    group.hidden = area.value !== '' && group.id !== `group-${area.value}`;
  }
});

document.querySelector('#print-trip').addEventListener('click', () => window.print());

const toast = document.querySelector('#toast');
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

document.querySelector('#share-trip').addEventListener('click', async () => {
  const url = new URL(location.pathname, location.origin).href;
  if (navigator.share) {
    try {
      await navigator.share({title: document.title, url});
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    notify('คัดลอกลิงก์หน้านี้แล้ว');
  } catch {
    notify('แชร์ได้โดยคัดลอกลิงก์จากแถบที่อยู่');
  }
});

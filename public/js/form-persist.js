/**
 * form-persist.js
 * Auto-save semua input form ke localStorage saat diketik.
 * Pulihkan otomatis saat halaman dibuka kembali.
 *
 * Cara pakai:
 *   persistForm('createInvitationForm')
 *   persistForm('editInvitationForm', invitationId) // per undangan
 *   clearPersistedForm('createInvitationForm')
 */

const PERSIST_PREFIX = 'fp_';

/**
 * Simpan semua field form ke localStorage.
 * @param {string} formId - ID elemen form
 * @param {string|null} key - suffix tambahan (misal ID undangan)
 */
function persistForm(formId, key) {
  const form = document.getElementById(formId);
  if (!form) return;

  const storageKey = PERSIST_PREFIX + formId + (key ? '_' + key : '');

  // Pulihkan data saat pertama dipanggil
  restoreForm(form, storageKey);

  // Simpan setiap kali ada perubahan
  form.addEventListener('input', () => saveForm(form, storageKey));
  form.addEventListener('change', () => saveForm(form, storageKey));
}

function saveForm(form, storageKey) {
  const data = {};
  const elements = form.querySelectorAll('input, select, textarea');
  elements.forEach(el => {
    // Skip file input dan password
    if (!el.name || el.type === 'file' || el.type === 'password') return;
    data[el.name] = el.value;
  });
  localStorage.setItem(storageKey, JSON.stringify(data));
}

function restoreForm(form, storageKey) {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return;

  try {
    const data = JSON.parse(raw);
    const elements = form.querySelectorAll('input, select, textarea');
    elements.forEach(el => {
      if (!el.name || el.type === 'file' || el.type === 'password') return;
      if (data[el.name] !== undefined && data[el.name] !== '') {
        el.value = data[el.name];
        // Trigger change event untuk select agar UI ikut update
        if (el.tagName === 'SELECT') {
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
    // Tampilkan indikator draft
    showDraftBadge(form);
  } catch (e) {
    console.warn('form-persist: gagal restore', e);
  }
}

/**
 * Hapus data tersimpan setelah form berhasil disubmit.
 * @param {string} formId
 * @param {string|null} key
 */
function clearPersistedForm(formId, key) {
  const storageKey = PERSIST_PREFIX + formId + (key ? '_' + key : '');
  localStorage.removeItem(storageKey);
  // Hapus badge draft jika ada
  const form = document.getElementById(formId);
  if (form) {
    const badge = form.querySelector('.draft-badge');
    if (badge) badge.remove();
  }
}

/**
 * Tampilkan badge kecil "Draft tersimpan" di dalam form.
 */
function showDraftBadge(form) {
  if (form.querySelector('.draft-badge')) return; // sudah ada
  const badge = document.createElement('div');
  badge.className = 'draft-badge text-xs text-amber-500 flex items-center gap-1 mb-2';
  badge.innerHTML = `
    <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
      <path d="M10 2a8 8 0 100 16A8 8 0 0010 2zm1 11H9v-2h2v2zm0-4H9V7h2v2z"/>
    </svg>
    Draft tersimpan — belum dikirim
  `;
  form.prepend(badge);
}

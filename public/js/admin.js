let token = null
let myInvitations = []

const loginSection      = document.getElementById('loginSection')
const dashboard         = document.getElementById('dashboard')
const loginBtn          = document.getElementById('loginBtn')
const registerBtn       = document.getElementById('registerBtn')
const logoutBtn         = document.getElementById('logoutBtn')
const emailInput        = document.getElementById('emailInput')
const passwordInput     = document.getElementById('passwordInput')
const regNameInput      = document.getElementById('regNameInput')
const regEmailInput     = document.getElementById('regEmailInput')
const regPasswordInput  = document.getElementById('regPasswordInput')
const regPasswordConfirm = document.getElementById('regPasswordConfirm')
const authAlert         = document.getElementById('authAlert')
const userNameDisplay   = document.getElementById('userNameDisplay')

const refreshInvitationsBtn  = document.getElementById('refreshInvitations')
const invitationList         = document.getElementById('invitationList')
const createInvitationForm   = document.getElementById('createInvitationForm')
const editInvitationForm     = document.getElementById('editInvitationForm')
const editInvitationSelect   = document.getElementById('editInvitationSelect')
const galleryInvitationSelect = document.getElementById('galleryInvitationSelect')
const rsvpInvitationSelect   = document.getElementById('rsvpInvitationSelect')
const uploadForm             = document.getElementById('uploadForm')
const imageInput             = document.getElementById('imageInput')
const galleryList            = document.getElementById('galleryList')
const loadRsvpBtn            = document.getElementById('loadRsvpBtn')
const rsvpTableBody          = document.getElementById('rsvpTableBody')
const guestInvitationSelect  = document.getElementById('guestInvitationSelect')
const guestNameInput         = document.getElementById('guestNameInput')
const addGuestBtn            = document.getElementById('addGuestBtn')
const guestList              = document.getElementById('guestList')
const uploadBulkGuestBtn     = document.getElementById('uploadBulkGuestBtn')
const bulkGuestInput         = document.getElementById('bulkGuestInput')
const uploadGroomPhotoBtn    = document.getElementById('uploadGroomPhotoBtn')
const groomPhotoInput        = document.getElementById('groomPhotoInput')
const uploadBridePhotoBtn    = document.getElementById('uploadBridePhotoBtn')
const bridePhotoInput        = document.getElementById('bridePhotoInput')
const uploadMusicBtn         = document.getElementById('uploadMusicBtn')
const musicInput             = document.getElementById('musicInput')
const exportGuestBtn         = document.getElementById('exportGuestBtn')

// ── Tab switcher ──────────────────────────────────────────────
function showTab(tab) {
  const loginForm    = document.getElementById('loginForm')
  const registerForm = document.getElementById('registerForm')
  const tabLoginBtn  = document.getElementById('tabLoginBtn')
  const tabRegBtn    = document.getElementById('tabRegisterBtn')
  authAlert.classList.add('hidden')

  if (tab === 'login') {
    loginForm.classList.remove('hidden')
    registerForm.classList.add('hidden')
    tabLoginBtn.classList.add('text-primary', 'border-primary')
    tabLoginBtn.classList.remove('text-gray-400', 'border-transparent')
    tabRegBtn.classList.add('text-gray-400', 'border-transparent')
    tabRegBtn.classList.remove('text-primary', 'border-primary')
  } else {
    loginForm.classList.add('hidden')
    registerForm.classList.remove('hidden')
    tabRegBtn.classList.add('text-primary', 'border-primary')
    tabRegBtn.classList.remove('text-gray-400', 'border-transparent')
    tabLoginBtn.classList.add('text-gray-400', 'border-transparent')
    tabLoginBtn.classList.remove('text-primary', 'border-primary')
  }
}

function showAlert(message, type = 'error') {
  authAlert.textContent = message
  authAlert.className = `mb-4 p-3 rounded-lg text-sm text-center ${
    type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
  }`
  authAlert.classList.remove('hidden')
}

// ── Auth ──────────────────────────────────────────────────────
function setToken(t, userName) {
  token = t
  localStorage.setItem('token', t)
  if (userName) {
    localStorage.setItem('userName', userName)
    userNameDisplay.textContent = `Halo, ${userName} 👋`
  } else {
    const saved = localStorage.getItem('userName')
    if (saved) userNameDisplay.textContent = `Halo, ${saved} 👋`
  }
  loginSection.classList.add('hidden')
  dashboard.classList.remove('hidden')
  loadMyInvitations()
}

function clearToken() {
  token = null
  localStorage.removeItem('token')
  localStorage.removeItem('userName')
  loginSection.classList.remove('hidden')
  dashboard.classList.add('hidden')
}

function init() {
  // Cek token dari Google OAuth redirect (?google_token=xxx&user_name=xxx)
  const urlParams = new URLSearchParams(window.location.search);
  const googleToken = urlParams.get('google_token');
  const googleUserName = urlParams.get('user_name');
  const authError = urlParams.get('error');

  if (googleToken) {
    // Bersihkan URL dari token
    window.history.replaceState({}, document.title, '/admin');
    setToken(googleToken, decodeURIComponent(googleUserName || ''));
    return;
  }

  if (authError) {
    window.history.replaceState({}, document.title, '/admin');
    const messages = {
      google_denied:       'Login Google dibatalkan.',
      google_token_failed: 'Gagal verifikasi Google. Coba lagi.',
      google_no_email:     'Akun Google tidak memiliki email.',
      google_failed:       'Login Google gagal. Coba lagi.',
    };
    showAlert(messages[authError] || 'Terjadi kesalahan.');
    return;
  }

  // Cek token yang tersimpan di localStorage
  const saved = localStorage.getItem('token');
  if (saved) setToken(saved);
}

loginBtn.addEventListener('click', async () => {
  const email    = emailInput.value.trim()
  const password = passwordInput.value.trim()
  if (!email || !password) return showAlert('Email dan password wajib diisi.')

  loginBtn.textContent = 'Memproses...'
  loginBtn.disabled = true

  try {
    const res  = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    const data = await res.json()
    if (res.ok && data.token) {
      setToken(data.token, data.user?.name)
    } else {
      showAlert(data.message || 'Email atau password salah.')
    }
  } catch {
    showAlert('Koneksi bermasalah. Coba lagi.')
  } finally {
    loginBtn.textContent = 'Masuk'
    loginBtn.disabled = false
  }
})

// Enter key untuk login
passwordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loginBtn.click()
})

registerBtn.addEventListener('click', async () => {
  const name     = regNameInput.value.trim()
  const email    = regEmailInput.value.trim()
  const password = regPasswordInput.value.trim()
  const confirm  = regPasswordConfirm.value.trim()

  if (!name || !email || !password || !confirm) return showAlert('Semua kolom wajib diisi.')
  if (password.length < 6) return showAlert('Password minimal 6 karakter.')
  if (password !== confirm) return showAlert('Konfirmasi password tidak cocok.')

  registerBtn.textContent = 'Memproses...'
  registerBtn.disabled = true

  try {
    const res  = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    })
    const data = await res.json()
    if (res.ok) {
      showAlert('Akun berhasil dibuat! Silakan masuk.', 'success')
      regNameInput.value = ''
      regEmailInput.value = ''
      regPasswordInput.value = ''
      regPasswordConfirm.value = ''
      setTimeout(() => showTab('login'), 1500)
    } else {
      showAlert(data.message || 'Gagal membuat akun.')
    }
  } catch {
    showAlert('Koneksi bermasalah. Coba lagi.')
  } finally {
    registerBtn.textContent = 'Buat Akun'
    registerBtn.disabled = false
  }
})

logoutBtn.addEventListener('click', () => clearToken())

refreshInvitationsBtn.addEventListener('click', () => loadMyInvitations())

async function loadMyInvitations() {
  try {
    const res = await fetch('/api/invitations/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
    myInvitations = await res.json()
    renderInvitationList()
    populateInvitationSelects()
    loadGalleryForSelected()

    // Aktifkan auto-save form buat undangan (sekali saja)
    if (!loadMyInvitations._persistInit) {
      persistForm('createInvitationForm');
      loadMyInvitations._persistInit = true;
    }
  } catch {}
}

function renderInvitationList() {
  invitationList.innerHTML = myInvitations.map(inv => {
    const url = `/${inv.slug}`
    return `<li class="flex items-center justify-between gap-2">
      <span>${inv.groom_name} & ${inv.bride_name} — <a class="text-primary underline" href="${url}" target="_blank">Buka</a></span>
      <div class="flex items-center gap-2">
        <button data-id="${inv.id}" class="px-2 py-1 text-xs bg-soft rounded hover:bg-accent hover:text-white transition">Edit</button>
        <button data-id="${inv.id}" data-del="1" class="px-2 py-1 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200">Hapus</button>
      </div>
    </li>`
  }).join('')
  invitationList.querySelectorAll('button').forEach(btn => {
    const id = btn.getAttribute('data-id')
    if (btn.getAttribute('data-del') === '1') {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus undangan ini?')) return
        try {
          const res = await fetch(`/api/invitations/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
          if (res.ok) {
            loadMyInvitations()
          } else {
            alert('Gagal menghapus undangan')
          }
        } catch {
          alert('Koneksi bermasalah')
        }
      })
    } else {
      btn.addEventListener('click', () => {
        const inv = myInvitations.find(i => String(i.id) === String(id))
        if (inv) fillEditForm(inv)
      })
    }
  })
}

function populateInvitationSelects() {
  const options = myInvitations.map(inv => `<option value="${inv.id}">${inv.slug} — ${inv.groom_name} & ${inv.bride_name}</option>`).join('')
  editInvitationSelect.innerHTML = `<option value="">Pilih undangan</option>` + options
  galleryInvitationSelect.innerHTML = options
  rsvpInvitationSelect.innerHTML = options
  guestInvitationSelect.innerHTML = options
}

function formToObject(form) {
  const fd = new FormData(form)
  const obj = {}
  fd.forEach((v, k) => { if (v) obj[k] = v })
  return obj
}

createInvitationForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  const payload = formToObject(createInvitationForm)

  // Validasi sisi client
  if (!payload.groom_name || !payload.bride_name || !payload.wedding_date) {
    return alert('Nama pria, nama wanita, dan tanggal wajib diisi.')
  }

  try {
    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    })
    const data = await res.json()
    if (res.ok) {
      createInvitationForm.reset()
      clearPersistedForm('createInvitationForm')
      loadMyInvitations()
      alert('Undangan berhasil dibuat! Slug: ' + data.slug)
    } else {
      alert(data.message || 'Gagal membuat undangan')
    }
  } catch {
    alert('Koneksi bermasalah')
  }
})

editInvitationSelect.addEventListener('change', () => {
  const id = editInvitationSelect.value
  const inv = myInvitations.find(i => String(i.id) === String(id))
  if (inv) fillEditForm(inv)
})

function fillEditForm(inv) {
  editInvitationSelect.value = inv.id
  editInvitationForm.querySelector('input[name="groom_name"]').value = inv.groom_name || ''
  editInvitationForm.querySelector('input[name="bride_name"]').value = inv.bride_name || ''
  editInvitationForm.querySelector('input[name="groom_parents_text"]').value = inv.groom_parents_text || 'Putra dari Bpk. Fulan & Ibu Fulanah'
  editInvitationForm.querySelector('input[name="bride_parents_text"]').value = inv.bride_parents_text || 'Putri dari Bpk. Fulan & Ibu Fulanah'
  editInvitationForm.querySelector('input[name="wedding_date"]').value = inv.wedding_date || ''
  editInvitationForm.querySelector('input[name="akad_time"]').value = inv.akad_time || ''
  editInvitationForm.querySelector('input[name="resepsi_time"]').value = inv.resepsi_time || ''
  editInvitationForm.querySelector('input[name="venue_name"]').value = inv.venue_name || ''
  editInvitationForm.querySelector('input[name="venue_address"]').value = inv.venue_address || ''
  editInvitationForm.querySelector('input[name="primary_color"]').value = inv.primary_color || ''
  editInvitationForm.querySelector('input[name="gift_bank"]').value = inv.gift_bank || ''
  editInvitationForm.querySelector('input[name="gift_account_number"]').value = inv.gift_account_number || ''
  editInvitationForm.querySelector('input[name="gift_account_name"]').value = inv.gift_account_name || ''
  editInvitationForm.querySelector('input[name="maps_url"]').value = inv.maps_url || ''
  
  // Set Template
  const templateSelect = editInvitationForm.querySelector('select[name="template"]');
  if (templateSelect) {
      templateSelect.value = inv.template || 'simple-1';
  }

  // Current Files
  const groomEl = document.getElementById('currentGroomPhoto');
  const brideEl = document.getElementById('currentBridePhoto');
  const musicEl = document.getElementById('currentMusic');

  if (inv.groom_image) {
    groomEl.classList.remove('hidden');
    groomEl.querySelector('a').href = inv.groom_image;
  } else {
    groomEl.classList.add('hidden');
  }

  if (inv.bride_image) {
    brideEl.classList.remove('hidden');
    brideEl.querySelector('a').href = inv.bride_image;
  } else {
    brideEl.classList.add('hidden');
  }

  if (inv.music_url) {
    musicEl.classList.remove('hidden');
    musicEl.querySelector('a').href = inv.music_url;
  } else {
    musicEl.classList.add('hidden');
  }

  // Aktifkan auto-save untuk form edit, per invitation ID
  persistForm('editInvitationForm', inv.id);
}

uploadBulkGuestBtn.addEventListener('click', async () => {
  const invId = guestInvitationSelect.value
  const file = bulkGuestInput.files[0]
  
  if (!invId) return alert('Pilih undangan terlebih dahulu')
  if (!file) return alert('Pilih file Excel terlebih dahulu')

  const fd = new FormData()
  fd.append('invitation_id', invId)
  fd.append('file', file)

  try {
    const res = await fetch('/api/guests/bulk', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd
    })
    const data = await res.json()
    if (res.ok) {
      alert(data.message)
      bulkGuestInput.value = ''
      loadGuestList()
    } else {
      alert(data.message || 'Gagal upload')
    }
  } catch (e) {
    alert('Error upload file')
  }
})

async function uploadCouplePhoto(role, inputId) {
  const invId = editInvitationSelect.value
  const input = document.getElementById(inputId)
  const file = input.files[0]

  if (!invId) return alert('Pilih undangan untuk diedit')
  if (!file) return alert('Pilih foto terlebih dahulu')

  const fd = new FormData()
  fd.append('photo', file)
  fd.append('role', role) // groom or bride

  try {
    const res = await fetch(`/api/invitations/${invId}/couple-photo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd
    })
    const data = await res.json()
    if (res.ok) {
      alert(`Foto ${role === 'groom' ? 'Pria' : 'Wanita'} berhasil diupload`)
      input.value = ''
    } else {
      alert(data.message || 'Gagal upload foto')
    }
  } catch (e) {
    alert('Error upload foto')
  }
}

uploadGroomPhotoBtn.addEventListener('click', () => uploadCouplePhoto('groom', 'groomPhotoInput'))
uploadBridePhotoBtn.addEventListener('click', () => uploadCouplePhoto('bride', 'bridePhotoInput'))

uploadMusicBtn.addEventListener('click', async () => {
  const invId = editInvitationSelect.value
  const file = musicInput.files[0]
  if (!invId) return alert('Pilih undangan terlebih dahulu')
  if (!file) return alert('Pilih file musik terlebih dahulu')
  const fd = new FormData()
  fd.append('music', file)
  try {
    const res = await fetch(`/api/invitations/${invId}/music`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd
    })
    const data = await res.json()
    if (res.ok) {
      alert('Musik berhasil diupload')
      musicInput.value = ''
    } else {
      alert(data.message || 'Gagal upload musik')
    }
  } catch (e) {
    alert('Error upload musik')
  }
})

editInvitationForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  const id = editInvitationSelect.value
  if (!id) return
  const payload = formToObject(editInvitationForm)
  try {
    const res = await fetch(`/api/invitations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    })
    if (res.ok) {
      clearPersistedForm('editInvitationForm', id)
      loadMyInvitations()
      alert('Undangan diperbarui')
    } else {
      alert('Gagal memperbarui undangan')
    }
  } catch {
    alert('Koneksi bermasalah')
  }
})

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault()
  const invId = galleryInvitationSelect.value
  if (!invId || !imageInput.files[0]) return
  const fd = new FormData()
  fd.append('image', imageInput.files[0])
  fd.append('invitation_id', invId)
  try {
    const res = await fetch('/api/gallery/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd
    })
    if (res.ok) {
      imageInput.value = ''
      loadGalleryForSelected()
      alert('Foto diunggah')
    } else {
      alert('Gagal unggah foto')
    }
  } catch {
    alert('Koneksi bermasalah')
  }
})

async function loadGalleryForSelected() {
  const invId = galleryInvitationSelect.value || (myInvitations[0] && myInvitations[0].id)
  if (!invId) return
  try {
    const res = await fetch(`/api/gallery/${invId}`)
    const images = await res.json()
    galleryList.innerHTML = images.map(img => `
      <li class="flex items-center justify-between">
        <a href="${img.image_path}" target="_blank" class="text-primary underline">${img.image_path}</a>
        <button data-id="${img.id}" class="px-2 py-1 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200">Hapus</button>
      </li>
    `).join('')
    galleryList.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id')
        const del = await fetch(`/api/gallery/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
        if (del.ok) loadGalleryForSelected()
      })
    })
  } catch {}
}

addGuestBtn.addEventListener('click', async () => {
  const invId = guestInvitationSelect.value
  const name = (guestNameInput.value || '').trim()
  if (!invId || !name) return
  try {
    const res = await fetch('/api/guests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ invitation_id: invId, guest_name: name })
    })
    if (res.ok) {
      guestNameInput.value = ''
      loadGuestList()
    } else {
      alert('Gagal menambahkan tamu')
    }
  } catch {
    alert('Koneksi bermasalah')
  }
})

guestInvitationSelect.addEventListener('change', () => loadGuestList())

async function loadGuestList() {
  const invId = guestInvitationSelect.value || (myInvitations[0] && myInvitations[0].id)
  if (!invId) return
  try {
    const res = await fetch(`/api/guests/${invId}`, { headers: { Authorization: `Bearer ${token}` } })
    const data = await res.json()
    const baseSlug = data.invitation_slug
    guestList.innerHTML = data.guests.map(g => {
      const link = `/${baseSlug}?to=${encodeURIComponent(g.guest_name)}`
      return `<li class="flex items-center justify-between">
        <span>${g.guest_name} — <a class="text-primary underline" href="${link}" target="_blank">${link}</a></span>
        <button data-id="${g.id}" class="px-2 py-1 text-xs bg-red-100 text-red-600 rounded hover:bg-red-200">Hapus</button>
      </li>`
    }).join('')
    guestList.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id')
        const del = await fetch(`/api/guests/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
        if (del.ok) loadGuestList()
      })
    })
  } catch {}
}
loadRsvpBtn.addEventListener('click', async () => {
  const invId = rsvpInvitationSelect.value
  if (!invId) return
  try {
    const res = await fetch(`/api/rsvp/${invId}`, { headers: { Authorization: `Bearer ${token}` } })
    const rsvps = await res.json()
    rsvpTableBody.innerHTML = rsvps.map(r => `
      <tr class="border-b">
        <td class="py-2">${r.guest_name}</td>
        <td class="py-2 capitalize">${r.attendance}</td>
        <td class="py-2">${r.total_guest}</td>
        <td class="py-2">${r.message || ''}</td>
      </tr>
    `).join('')
  } catch {}
})

exportGuestBtn.addEventListener('click', async () => {
    const invId = guestInvitationSelect.value
    if (!invId) return alert('Pilih undangan dulu')
    
    try {
        const res = await fetch(`/api/guests/${invId}/export`, {
            headers: { Authorization: `Bearer ${token}` }
        })
        
        if (res.ok) {
            const blob = await res.blob()
            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            
            // Try to get filename from header
            const disposition = res.headers.get('Content-Disposition')
            let filename = `guests_${invId}.xlsx`
            if (disposition && disposition.indexOf('attachment') !== -1) {
                const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                const matches = filenameRegex.exec(disposition);
                if (matches != null && matches[1]) { 
                    filename = matches[1].replace(/['"]/g, '');
                }
            }
            a.download = filename
            document.body.appendChild(a)
            a.click()
            a.remove()
            window.URL.revokeObjectURL(url)
        } else {
            const data = await res.json()
            alert(data.message || 'Gagal export tamu')
        }
    } catch (e) {
        console.error(e)
        alert('Error download')
    }
})

init()

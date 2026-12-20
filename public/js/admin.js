let token = null
let myInvitations = []
let currentInvId = null

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast')
    if (!t) return
    t.textContent = msg
    t.className = `fixed top-5 right-5 z-[999] px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium max-w-xs transition-opacity`
    t.classList.add(type === 'error' ? 'bg-red-500' : type === 'info' ? 'bg-gray-700' : 'bg-green-600')
    t.style.opacity = '1'
    clearTimeout(t._t)
    t._t = setTimeout(() => { t.style.opacity = '0' }, 3000)
}

// ─────────────────────────────────────────────
// CONFIRM MODAL
// ─────────────────────────────────────────────
function showConfirm(title, desc, onOk) {
    const modal   = document.getElementById('confirmModal')
    document.getElementById('confirmTitle').textContent = title
    document.getElementById('confirmDesc').textContent  = desc
    modal.classList.remove('hidden')

    const ok     = document.getElementById('confirmOk')
    const cancel = document.getElementById('confirmCancel')

    const close = () => modal.classList.add('hidden')
    const handleOk = () => { close(); onOk() }

    ok.onclick     = handleOk
    cancel.onclick = close
    modal.onclick  = (e) => { if (e.target === modal) close() }
}

// ─────────────────────────────────────────────
// LOADING STATE HELPER
// ─────────────────────────────────────────────
const SPIN = `<svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>`

function setLoading(btn, loading, label = '') {
    if (loading) {
        btn.dataset.orig = btn.innerHTML
        btn.innerHTML = `${SPIN} ${label || 'Memproses...'}`
        btn.disabled = true
    } else {
        btn.innerHTML = btn.dataset.orig || label
        btn.disabled = false
    }
}

// ─────────────────────────────────────────────
// AUTH UI
// ─────────────────────────────────────────────
function showTab(tab) {
    const loginForm  = document.getElementById('loginForm')
    const regForm    = document.getElementById('registerForm')
    const tabLogin   = document.getElementById('tabLoginBtn')
    const tabReg     = document.getElementById('tabRegisterBtn')
    document.getElementById('authAlert').classList.add('hidden')

    if (tab === 'login') {
        loginForm.classList.remove('hidden')
        regForm.classList.add('hidden')
        tabLogin.className = 'flex-1 py-3 text-sm tab-active'
        tabReg.className   = 'flex-1 py-3 text-sm tab-inactive'
    } else {
        loginForm.classList.add('hidden')
        regForm.classList.remove('hidden')
        tabReg.className   = 'flex-1 py-3 text-sm tab-active'
        tabLogin.className = 'flex-1 py-3 text-sm tab-inactive'
    }
}

function showAuthAlert(msg, type = 'error') {
    const el = document.getElementById('authAlert')
    el.textContent = msg
    el.className = `mb-4 p-3 rounded-lg text-sm text-center ${type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`
    el.classList.remove('hidden')
}

// ─────────────────────────────────────────────
// EDIT SECTION TABS
// ─────────────────────────────────────────────
function showEditTab(tab) {
    ['info','media','guests','gallery','rsvp'].forEach(t => {
        document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tab)
    })
    document.querySelectorAll('.edit-tab').forEach(btn => {
        const active = btn.dataset.tab === tab
        btn.className = `edit-tab flex-1 py-2 text-xs font-medium rounded-lg transition ${active ? 'section-tab-active' : 'section-tab-inactive'}`
    })
    // Load data saat tab dipilih
    if (tab === 'gallery' && currentInvId) loadGallery()
    if (tab === 'rsvp'    && currentInvId) loadRsvp()
    if (tab === 'guests'  && currentInvId) loadGuests()
}

// ─────────────────────────────────────────────
// TOKEN & SESSION
// ─────────────────────────────────────────────
function setToken(t, userName) {
    token = t
    localStorage.setItem('token', t)
    if (userName) localStorage.setItem('userName', userName)
    const name = userName || localStorage.getItem('userName') || ''
    document.getElementById('userNameDisplay').textContent = name ? `Halo, ${name} 👋` : ''
    document.getElementById('loginSection').classList.add('hidden')
    document.getElementById('dashboard').classList.remove('hidden')
    loadMyInvitations()
}

function clearToken() {
    token = null
    localStorage.removeItem('token')
    localStorage.removeItem('userName')
    document.getElementById('loginSection').classList.remove('hidden')
    document.getElementById('dashboard').classList.add('hidden')
}

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
function init() {
    const params     = new URLSearchParams(window.location.search)
    const googleToken = params.get('google_token')
    const googleName  = params.get('user_name')
    const authError   = params.get('error')

    if (googleToken) {
        setToken(googleToken, decodeURIComponent(googleName || ''))
        window.history.replaceState({}, '', '/admin')
        return
    }
    if (authError) {
        window.history.replaceState({}, '', '/admin')
        const msgs = { google_denied: 'Login Google dibatalkan.', google_failed: 'Login Google gagal.' }
        showAuthAlert(msgs[authError] || 'Terjadi kesalahan.')
        return
    }
    const saved = localStorage.getItem('token')
    if (saved) setToken(saved)
}

// ─────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────
document.getElementById('loginBtn')?.addEventListener('click', async () => {
    const email = document.getElementById('emailInput').value.trim()
    const pass  = document.getElementById('passwordInput').value.trim()
    if (!email || !pass) return showAuthAlert('Email dan password wajib diisi.')

    const btn = document.getElementById('loginBtn')
    setLoading(btn, true, 'Masuk')
    try {
        const res  = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })
        const data = await res.json()
        if (res.ok && data.token) setToken(data.token, data.user?.name)
        else showAuthAlert(data.message || 'Email atau password salah.')
    } catch { showAuthAlert('Koneksi bermasalah.') }
    finally  { setLoading(btn, false, 'Masuk') }
})

document.getElementById('passwordInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('loginBtn').click() })

document.getElementById('registerBtn')?.addEventListener('click', async () => {
    const name   = document.getElementById('regNameInput').value.trim()
    const email  = document.getElementById('regEmailInput').value.trim()
    const pass   = document.getElementById('regPasswordInput').value.trim()
    const conf   = document.getElementById('regPasswordConfirm').value.trim()
    if (!name || !email || !pass || !conf) return showAuthAlert('Semua kolom wajib diisi.')
    if (pass.length < 6) return showAuthAlert('Password minimal 6 karakter.')
    if (pass !== conf)   return showAuthAlert('Konfirmasi password tidak cocok.')

    const btn = document.getElementById('registerBtn')
    setLoading(btn, true, 'Buat Akun')
    try {
        const res  = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password: pass }) })
        const data = await res.json()
        if (res.ok) { showAuthAlert('Akun berhasil dibuat! Silakan masuk.', 'success'); setTimeout(() => showTab('login'), 1500) }
        else showAuthAlert(data.message || 'Gagal membuat akun.')
    } catch { showAuthAlert('Koneksi bermasalah.') }
    finally  { setLoading(btn, false, 'Buat Akun') }
})

document.getElementById('logoutBtn')?.addEventListener('click', () => clearToken())
document.getElementById('refreshInvitations')?.addEventListener('click', () => loadMyInvitations())

// ─────────────────────────────────────────────
// CREATE PANEL TOGGLE
// ─────────────────────────────────────────────
function toggleCreatePanel(show) {
    document.getElementById('createPanel').classList.toggle('hidden', !show)
}
document.getElementById('showCreateBtn')?.addEventListener('click', () => toggleCreatePanel(true))
document.getElementById('showCreateBtnMobile')?.addEventListener('click', () => toggleCreatePanel(true))
document.getElementById('closeCreateBtn')?.addEventListener('click', () => toggleCreatePanel(false))

// ─────────────────────────────────────────────
// LOAD INVITATIONS
// ─────────────────────────────────────────────
async function loadMyInvitations() {
    try {
        const res = await fetch('/api/invitations/my', { headers: { Authorization: `Bearer ${token}` } })
        myInvitations = await res.json()
        renderSidebar()
        populateEditSelect()
    } catch {}
}

function renderSidebar() {
    const html = myInvitations.length === 0
        ? `<li class="text-xs text-gray-400 text-center py-4">Belum ada undangan</li>`
        : myInvitations.map(inv => `
            <li class="group flex items-center justify-between gap-2 p-3 rounded-xl hover:bg-gray-50 transition cursor-pointer ${currentInvId == inv.id ? 'bg-blue-50 border border-blue-100' : ''}">
                <div class="flex-1 min-w-0" onclick="selectInvitation(${inv.id})">
                    <p class="text-sm font-medium text-gray-700 truncate">${inv.groom_name} & ${inv.bride_name}</p>
                    <p class="text-xs text-gray-400 truncate">/${inv.slug}</p>
                </div>
                <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition flex-shrink-0">
                    <a href="/${inv.slug}" target="_blank" title="Buka" class="p-1.5 rounded-lg hover:bg-gray-200 text-gray-400 hover:text-primary transition">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                    </a>
                    <button onclick="deleteInvitation(${inv.id}, '${inv.groom_name} & ${inv.bride_name}')" title="Hapus" class="p-1.5 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-500 transition">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                    </button>
                </div>
            </li>`).join('')

    document.getElementById('invitationList').innerHTML = html
    const mobile = document.getElementById('invitationListMobile')
    if (mobile) mobile.innerHTML = html
}

function populateEditSelect() {
    const sel = document.getElementById('editInvitationSelect')
    sel.innerHTML = `<option value="">Pilih undangan...</option>` +
        myInvitations.map(inv => `<option value="${inv.id}">${inv.groom_name} & ${inv.bride_name} — /${inv.slug}</option>`).join('')
    if (currentInvId) sel.value = currentInvId
}

function selectInvitation(id) {
    currentInvId = id
    document.getElementById('editInvitationSelect').value = id
    const inv = myInvitations.find(i => i.id == id)
    if (inv) fillEditForm(inv)
    renderSidebar()
    // Scroll ke edit panel
    document.getElementById('editPanel').scrollIntoView({ behavior: 'smooth' })
}

document.getElementById('editInvitationSelect')?.addEventListener('change', function () {
    const inv = myInvitations.find(i => i.id == this.value)
    if (inv) { currentInvId = inv.id; fillEditForm(inv); renderSidebar() }
})

// ─────────────────────────────────────────────
// CREATE INVITATION
// ─────────────────────────────────────────────
document.getElementById('createInvitationForm')?.addEventListener('submit', async (e) => {
    e.preventDefault()
    const fd      = new FormData(e.target)
    const payload = {}
    fd.forEach((v, k) => { if (v) payload[k] = v })

    const btn = document.getElementById('createSubmitBtn')
    setLoading(btn, true, 'Buat Undangan')
    try {
        const res  = await fetch('/api/invitations', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) })
        const data = await res.json()
        if (res.ok) {
            showToast(`Undangan berhasil dibuat! Link: /${data.slug}`, 'success')
            e.target.reset()
            toggleCreatePanel(false)
            await loadMyInvitations()
            selectInvitation(data.invitationId)
        } else {
            showToast(data.message || 'Gagal membuat undangan', 'error')
        }
    } catch { showToast('Koneksi bermasalah', 'error') }
    finally  { setLoading(btn, false, 'Buat Undangan') }
})

// ─────────────────────────────────────────────
// FILL EDIT FORM
// ─────────────────────────────────────────────
function fillEditForm(inv) {
    const f = document.getElementById('editInvitationForm')
    const fields = ['groom_name','bride_name','groom_parents_text','bride_parents_text',
                    'wedding_date','akad_time','resepsi_time','venue_name','venue_address',
                    'maps_url','gift_bank','gift_account_number','gift_account_name']
    fields.forEach(k => { const el = f.querySelector(`[name="${k}"]`); if (el && inv[k]) el.value = inv[k] })
    const tpl = f.querySelector('[name="template"]')
    if (tpl) tpl.value = inv.template || 'simple-1'

    // Preview foto
    const previewGroom = document.getElementById('previewGroom')
    const previewBride = document.getElementById('previewBride')
    if (inv.groom_image) { previewGroom.src = inv.groom_image; previewGroom.classList.remove('hidden') }
    else previewGroom.classList.add('hidden')
    if (inv.bride_image) { previewBride.src = inv.bride_image; previewBride.classList.remove('hidden') }
    else previewBride.classList.add('hidden')

    // Musik
    const musicInfo = document.getElementById('currentMusicInfo')
    const musicName = document.getElementById('currentMusicName')
    if (inv.music_url) {
        musicInfo.classList.remove('hidden')
        musicName.textContent = inv.music_url.split('/').pop() || 'Musik aktif'
    } else musicInfo.classList.add('hidden')
}

// ─────────────────────────────────────────────
// EDIT FORM SUBMIT
// ─────────────────────────────────────────────
document.getElementById('editInvitationForm')?.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    const fd      = new FormData(e.target)
    const payload = {}
    fd.forEach((v, k) => { if (v !== '') payload[k] = v })

    const btn = document.getElementById('editSubmitBtn')
    setLoading(btn, true, 'Simpan Perubahan')
    try {
        const res = await fetch(`/api/invitations/${currentInvId}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload)
        })
        if (res.ok) { showToast('Perubahan tersimpan ✓', 'success'); loadMyInvitations() }
        else { const d = await res.json(); showToast(d.message || 'Gagal menyimpan', 'error') }
    } catch { showToast('Koneksi bermasalah', 'error') }
    finally  { setLoading(btn, false, 'Simpan Perubahan') }
})

// ─────────────────────────────────────────────
// DELETE INVITATION
// ─────────────────────────────────────────────
function deleteInvitation(id, name) {
    showConfirm(
        'Hapus Undangan?',
        `"${name}" akan dihapus permanen beserta semua data tamu, galeri, dan RSVP.`,
        async () => {
            try {
                const res = await fetch(`/api/invitations/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
                if (res.ok) {
                    showToast('Undangan berhasil dihapus', 'success')
                    if (currentInvId == id) currentInvId = null
                    loadMyInvitations()
                } else {
                    showToast('Gagal menghapus undangan', 'error')
                }
            } catch { showToast('Koneksi bermasalah', 'error') }
        }
    )
}

// ─────────────────────────────────────────────
// UPLOAD FOTO PREVIEW
// ─────────────────────────────────────────────
document.getElementById('groomPhotoInput')?.addEventListener('change', function () {
    if (!this.files[0]) return
    const preview = document.getElementById('previewGroom')
    preview.src = URL.createObjectURL(this.files[0])
    preview.classList.remove('hidden')
})
document.getElementById('bridePhotoInput')?.addEventListener('change', function () {
    if (!this.files[0]) return
    const preview = document.getElementById('previewBride')
    preview.src = URL.createObjectURL(this.files[0])
    preview.classList.remove('hidden')
})
document.getElementById('bulkGuestInput')?.addEventListener('change', function () {
    document.getElementById('bulkFileName').textContent = this.files[0]?.name || 'Pilih file .xlsx'
})

// ─────────────────────────────────────────────
// UPLOAD FOTO PASANGAN
// ─────────────────────────────────────────────
async function uploadPhoto(role, inputId, btnId) {
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById(inputId).files[0]
    if (!file) return showToast('Pilih foto terlebih dahulu', 'info')

    const btn = document.getElementById(btnId)
    setLoading(btn, true)
    const fd = new FormData()
    fd.append('photo', file)
    fd.append('role', role)
    try {
        const res  = await fetch(`/api/invitations/${currentInvId}/couple-photo`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        const data = await res.json()
        if (res.ok) {
            showToast(`Foto ${role === 'groom' ? 'pria' : 'wanita'} berhasil diupload ✓`, 'success')
            document.getElementById(inputId).value = ''
        } else showToast(data.message || 'Gagal upload', 'error')
    } catch { showToast('Gagal upload foto', 'error') }
    finally  { setLoading(btn, false) }
}

document.getElementById('uploadGroomPhotoBtn')?.addEventListener('click', () => uploadPhoto('groom', 'groomPhotoInput', 'uploadGroomPhotoBtn'))
document.getElementById('uploadBridePhotoBtn')?.addEventListener('click', () => uploadPhoto('bride', 'bridePhotoInput', 'uploadBridePhotoBtn'))

// ─────────────────────────────────────────────
// UPLOAD MUSIK
// ─────────────────────────────────────────────
document.getElementById('uploadMusicBtn')?.addEventListener('click', async () => {
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById('musicInput').files[0]
    if (!file) return showToast('Pilih file musik terlebih dahulu', 'info')

    const btn = document.getElementById('uploadMusicBtn')
    setLoading(btn, true)
    const fd = new FormData()
    fd.append('music', file)
    try {
        const res  = await fetch(`/api/invitations/${currentInvId}/music`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        const data = await res.json()
        if (res.ok) {
            showToast('Musik berhasil diupload ✓', 'success')
            document.getElementById('musicInput').value = ''
            document.getElementById('currentMusicInfo').classList.remove('hidden')
            document.getElementById('currentMusicName').textContent = file.name
        } else showToast(data.message || 'Gagal upload musik', 'error')
    } catch { showToast('Gagal upload musik', 'error') }
    finally  { setLoading(btn, false) }
})

// ─────────────────────────────────────────────
// GALLERY
// ─────────────────────────────────────────────
document.getElementById('uploadForm')?.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById('imageInput').files[0]
    if (!file) return showToast('Pilih foto terlebih dahulu', 'info')

    const btn = document.getElementById('uploadGalleryBtn')
    setLoading(btn, true, 'Upload Foto')
    const fd = new FormData()
    fd.append('image', file)
    fd.append('invitation_id', currentInvId)
    try {
        const res = await fetch('/api/gallery/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        if (res.ok) {
            showToast('Foto diunggah ✓', 'success')
            document.getElementById('imageInput').value = ''
            loadGallery()
        } else showToast('Gagal upload foto', 'error')
    } catch { showToast('Gagal upload foto', 'error') }
    finally  { setLoading(btn, false, 'Upload Foto') }
})

async function loadGallery() {
    if (!currentInvId) return
    try {
        const res    = await fetch(`/api/gallery/${currentInvId}`)
        const images = await res.json()
        const grid   = document.getElementById('galleryGrid')
        grid.innerHTML = images.length === 0
            ? `<p class="col-span-3 text-xs text-gray-400 text-center py-4">Belum ada foto</p>`
            : images.map(img => `
                <div class="relative group aspect-square rounded-xl overflow-hidden bg-gray-100">
                    <img src="${img.image_path}" class="w-full h-full object-cover">
                    <button data-id="${img.id}" onclick="deleteGallery(${img.id}, this)"
                        class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-medium">
                        Hapus
                    </button>
                </div>`).join('')
    } catch {}
}

async function deleteGallery(id, btn) {
    showConfirm('Hapus Foto?', 'Foto akan dihapus permanen.', async () => {
        try {
            const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
            if (res.ok) { showToast('Foto dihapus', 'success'); loadGallery() }
            else showToast('Gagal menghapus foto', 'error')
        } catch { showToast('Koneksi bermasalah', 'error') }
    })
}

// ─────────────────────────────────────────────
// TAMU
// ─────────────────────────────────────────────
document.getElementById('addGuestBtn')?.addEventListener('click', async () => {
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    const name = document.getElementById('guestNameInput').value.trim()
    if (!name) return showToast('Masukkan nama tamu', 'info')
    try {
        const res = await fetch('/api/guests', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ invitation_id: currentInvId, guest_name: name })
        })
        if (res.ok) { document.getElementById('guestNameInput').value = ''; loadGuests(); showToast('Tamu ditambahkan ✓', 'success') }
        else showToast('Gagal menambah tamu', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
})

document.getElementById('guestNameInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('addGuestBtn').click() })

document.getElementById('uploadBulkGuestBtn')?.addEventListener('click', async () => {
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById('bulkGuestInput').files[0]
    if (!file) return showToast('Pilih file Excel terlebih dahulu', 'info')

    const btn = document.getElementById('uploadBulkGuestBtn')
    setLoading(btn, true, 'Upload')
    const fd = new FormData()
    fd.append('invitation_id', currentInvId)
    fd.append('file', file)
    try {
        const res  = await fetch('/api/guests/bulk', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        const data = await res.json()
        if (res.ok) { showToast(data.message || 'Tamu berhasil diimport ✓', 'success'); document.getElementById('bulkGuestInput').value = ''; document.getElementById('bulkFileName').textContent = 'Pilih file .xlsx'; loadGuests() }
        else showToast(data.message || 'Gagal import', 'error')
    } catch { showToast('Gagal upload file', 'error') }
    finally  { setLoading(btn, false, 'Upload') }
})

async function loadGuests() {
    if (!currentInvId) return
    try {
        const res  = await fetch(`/api/guests/${currentInvId}`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json()
        const slug = data.invitation_slug
        document.getElementById('guestList').innerHTML = data.guests.length === 0
            ? `<li class="text-xs text-gray-400 text-center py-3">Belum ada tamu</li>`
            : data.guests.map(g => {
                const link = `/${slug}?to=${encodeURIComponent(g.guest_name)}`
                return `<li class="flex items-center justify-between gap-2 py-1.5">
                    <div class="min-w-0 flex-1">
                        <p class="text-sm text-gray-700 truncate">${g.guest_name}</p>
                        <a href="${link}" target="_blank" class="text-xs text-primary hover:underline truncate block">${link}</a>
                    </div>
                    <button onclick="deleteGuest(${g.id}, this)" class="flex-shrink-0 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </li>`
            }).join('')
    } catch {}
}

async function deleteGuest(id, btn) {
    try {
        const res = await fetch(`/api/guests/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) { showToast('Tamu dihapus', 'success'); loadGuests() }
        else showToast('Gagal menghapus tamu', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
}

document.getElementById('exportGuestBtn')?.addEventListener('click', async () => {
    if (!currentInvId) return showToast('Pilih undangan terlebih dahulu', 'info')
    try {
        const res = await fetch(`/api/guests/${currentInvId}/export`, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) { showToast('Gagal export', 'error'); return }
        const blob = await res.blob()
        const url  = URL.createObjectURL(blob)
        const a    = document.createElement('a')
        a.href = url; a.download = `tamu_${currentInvId}.xlsx`
        document.body.appendChild(a); a.click(); a.remove()
        URL.revokeObjectURL(url)
    } catch { showToast('Gagal download', 'error') }
})

// ─────────────────────────────────────────────
// RSVP
// ─────────────────────────────────────────────
document.getElementById('loadRsvpBtn')?.addEventListener('click', loadRsvp)

async function loadRsvp() {
    if (!currentInvId) return
    try {
        const res  = await fetch(`/api/rsvp/${currentInvId}`, { headers: { Authorization: `Bearer ${token}` } })
        const rsvps = await res.json()
        document.getElementById('rsvpCount').textContent = `${rsvps.length} konfirmasi`
        document.getElementById('rsvpTableBody').innerHTML = rsvps.length === 0
            ? `<tr><td colspan="4" class="px-4 py-6 text-center text-xs text-gray-400">Belum ada konfirmasi</td></tr>`
            : rsvps.map(r => `
                <tr class="hover:bg-gray-50">
                    <td class="px-4 py-3 text-sm">${r.guest_name}</td>
                    <td class="px-4 py-3">
                        <span class="px-2 py-0.5 rounded-full text-xs font-medium ${r.attendance === 'hadir' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}">
                            ${r.attendance === 'hadir' ? 'Hadir' : 'Tidak'}
                        </span>
                    </td>
                    <td class="px-4 py-3 text-sm">${r.total_guest}</td>
                    <td class="px-4 py-3 text-sm text-gray-500">${r.message || '—'}</td>
                </tr>`).join('')
    } catch {}
}

// ─────────────────────────────────────────────
// START
// ─────────────────────────────────────────────
init()

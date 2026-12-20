let token = null
let myInvitations = []
let currentInv = null

// ─── TOAST ───────────────────────────────────
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast')
    if (!t) return
    t.textContent = msg
    t.className = `fixed top-5 right-5 z-[999] px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium max-w-xs`
    t.classList.add(type === 'error' ? 'bg-red-500' : type === 'info' ? 'bg-gray-700' : 'bg-green-600')
    t.style.opacity = '1'
    clearTimeout(t._t)
    t._t = setTimeout(() => { t.style.opacity = '0' }, 3000)
}

// ─── CONFIRM MODAL ───────────────────────────
function showConfirm(title, desc, onOk) {
    const modal = document.getElementById('confirmModal')
    document.getElementById('confirmTitle').textContent = title
    document.getElementById('confirmDesc').textContent  = desc
    modal.classList.remove('hidden')
    document.getElementById('confirmOk').onclick     = () => { modal.classList.add('hidden'); onOk() }
    document.getElementById('confirmCancel').onclick = () => modal.classList.add('hidden')
    modal.onclick = e => { if (e.target === modal) modal.classList.add('hidden') }
}

// ─── LOADING BTN ─────────────────────────────
const SPIN = `<svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>`
function setLoading(btn, on, label = '') {
    if (!btn) return
    if (on) { btn.dataset.orig = btn.innerHTML; btn.innerHTML = `${SPIN} ${label || ''}`; btn.disabled = true }
    else    { btn.innerHTML = btn.dataset.orig || label; btn.disabled = false }
}

// ─── AUTH UI ─────────────────────────────────
function showTab(tab) {
    const isLogin = tab === 'login'
    document.getElementById('loginForm').classList.toggle('hidden', !isLogin)
    document.getElementById('registerForm').classList.toggle('hidden', isLogin)
    document.getElementById('tabLoginBtn').className    = `flex-1 py-3 text-sm ${isLogin ? 'tab-active' : 'tab-inactive'}`
    document.getElementById('tabRegisterBtn').className = `flex-1 py-3 text-sm ${isLogin ? 'tab-inactive' : 'tab-active'}`
    document.getElementById('authAlert').classList.add('hidden')
}

function showAuthAlert(msg, type = 'error') {
    const el = document.getElementById('authAlert')
    el.textContent = msg
    el.className = `mb-4 p-3 rounded-lg text-sm text-center ${type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`
    el.classList.remove('hidden')
}

// ─── TOOL TABS ───────────────────────────────
function showToolTab(tab) {
    ['edit','media','guests','more'].forEach(t => {
        document.getElementById(`tool-${t}`)?.classList.toggle('hidden', t !== tab)
    })
    document.querySelectorAll('.tool-tab').forEach(btn => {
        const active = btn.dataset.tab === tab
        btn.className = `tool-tab flex-1 py-1.5 text-xs font-medium rounded-lg transition ${active ? 'tool-tab-active' : 'tool-tab-inactive'}`
    })
    if (tab === 'guests') loadGuests()
    if (tab === 'more')   loadRsvp()
    if (tab === 'media')  loadGallery()
}

// ─── PANEL STATES ────────────────────────────
function showState(state) {
    const empty  = document.getElementById('emptyState')
    const create = document.getElementById('createPanel')
    const editor = document.getElementById('editorPanel')

    empty.style.display  = state === 'empty'  ? 'flex' : 'none'
    create.style.display = state === 'create' ? 'flex' : 'none'
    editor.style.display = state === 'editor' ? 'flex' : 'none'
}

// ─── TOKEN ───────────────────────────────────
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
    token = null; currentInv = null
    localStorage.removeItem('token')
    localStorage.removeItem('userName')
    localStorage.removeItem('lastInvId')
    document.getElementById('loginSection').classList.remove('hidden')
    document.getElementById('dashboard').classList.add('hidden')
}

// ─── INIT ────────────────────────────────────
function init() {
    const params      = new URLSearchParams(window.location.search)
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

// ─── LOGIN ───────────────────────────────────
document.getElementById('loginBtn')?.addEventListener('click', async () => {
    const email = document.getElementById('emailInput').value.trim()
    const pass  = document.getElementById('passwordInput').value.trim()
    if (!email || !pass) return showAuthAlert('Email dan password wajib diisi.')
    const btn = document.getElementById('loginBtn')
    setLoading(btn, true)
    try {
        const res  = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass }) })
        const data = await res.json()
        if (res.ok && data.token) setToken(data.token, data.user?.name)
        else showAuthAlert(data.message || 'Email atau password salah.')
    } catch { showAuthAlert('Koneksi bermasalah.') }
    finally  { setLoading(btn, false, 'Masuk') }
})

document.getElementById('passwordInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('loginBtn')?.click() })

document.getElementById('registerBtn')?.addEventListener('click', async () => {
    const name  = document.getElementById('regNameInput').value.trim()
    const email = document.getElementById('regEmailInput').value.trim()
    const pass  = document.getElementById('regPasswordInput').value.trim()
    const conf  = document.getElementById('regPasswordConfirm').value.trim()
    if (!name || !email || !pass || !conf) return showAuthAlert('Semua kolom wajib diisi.')
    if (pass.length < 6) return showAuthAlert('Password minimal 6 karakter.')
    if (pass !== conf)   return showAuthAlert('Konfirmasi password tidak cocok.')
    const btn = document.getElementById('registerBtn')
    setLoading(btn, true)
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

// Mobile select: pick invitation
document.getElementById('mobileInvSelect')?.addEventListener('change', function () {
    const id  = parseInt(this.value)
    const inv = myInvitations.find(i => i.id === id)
    if (inv) selectInvitation(inv)
    else     showState('empty')
})

// ─── CREATE PANEL ────────────────────────────
document.getElementById('showCreateBtn')?.addEventListener('click', () => showState('create'))
document.getElementById('closeCreateBtn')?.addEventListener('click', () => showState(currentInv ? 'editor' : 'empty'))

document.getElementById('createInvitationForm')?.addEventListener('submit', async e => {
    e.preventDefault()
    const fd = new FormData(e.target), payload = {}
    fd.forEach((v, k) => { if (v) payload[k] = v })
    const btn = document.getElementById('createSubmitBtn')
    setLoading(btn, true)
    try {
        const res  = await fetch('/api/invitations', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) })
        const data = await res.json()
        if (res.ok) {
            showToast('Undangan berhasil dibuat!', 'success')
            e.target.reset()
            await loadMyInvitations()
            const created = myInvitations.find(i => i.id === data.invitationId)
            if (created) selectInvitation(created)
        } else showToast(data.message || 'Gagal membuat undangan', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
    finally  { setLoading(btn, false, 'Buat & Edit Undangan') }
})

// ─── LOAD INVITATIONS ────────────────────────
async function loadMyInvitations() {
    try {
        const res = await fetch('/api/invitations/my', { headers: { Authorization: `Bearer ${token}` } })
        myInvitations = await res.json()

        // Restore undangan terakhir yang dipilih dari localStorage
        if (!currentInv) {
            const lastId = localStorage.getItem('lastInvId')
            if (lastId) currentInv = myInvitations.find(i => i.id == lastId) || null
        }

        renderSidebar()

        if (currentInv) {
            const updated = myInvitations.find(i => i.id === currentInv.id)
            if (updated) {
                currentInv = updated
                refreshEditor()
                showState('editor')
            } else {
                showState('empty')
            }
        } else {
            showState('empty')
        }
    } catch {}
}

function renderSidebar() {
    const list = document.getElementById('invitationList')
    if (!list) return
    list.innerHTML = myInvitations.length === 0
        ? `<li class="text-xs text-gray-400 text-center py-6">Belum ada undangan</li>`
        : myInvitations.map(inv => `
            <li onclick="selectInvitation(${JSON.stringify(inv).replace(/"/g,'&quot;')})"
                class="group flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition ${currentInv?.id === inv.id ? 'bg-blue-50 border border-blue-100' : 'hover:bg-gray-50'}">
                <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-gray-700 truncate">${inv.groom_name} & ${inv.bride_name}</p>
                    <p class="text-xs text-gray-400 truncate">/${inv.slug}</p>
                </div>
                <span class="text-xs px-1.5 py-0.5 rounded-full ${inv.template === 'luxury-1' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-600'} flex-shrink-0">${inv.template === 'luxury-1' ? 'L' : 'S'}</span>
            </li>`).join('')

    // Also populate mobile select
    const sel = document.getElementById('mobileInvSelect')
    if (sel) {
        const prev = sel.value
        sel.innerHTML = `<option value="">— Pilih undangan —</option>` +
            myInvitations.map(inv =>
                `<option value="${inv.id}" ${currentInv?.id === inv.id ? 'selected' : ''}>${inv.groom_name} & ${inv.bride_name}</option>`
            ).join('')
        if (prev && !currentInv) sel.value = ''
    }
}

// ─── SELECT INVITATION ───────────────────────
function selectInvitation(inv) {
    if (typeof inv === 'string') {
        try { inv = JSON.parse(inv) } catch { return }
    }
    currentInv = inv
    localStorage.setItem('lastInvId', inv.id)
    renderSidebar()
    refreshEditor()
    showState('editor')
    showToolTab('edit')
}

function refreshEditor() {
    if (!currentInv) return
    const inv = currentInv
    document.getElementById('editorTitle').textContent = `${inv.groom_name} & ${inv.bride_name}`
    document.getElementById('editorLink').textContent  = `/${inv.slug}`
    document.getElementById('editorLink').href         = `/${inv.slug}`
    document.getElementById('editorOpenBtn').href      = `/${inv.slug}`

    // Load iframe preview
    const iframe = document.getElementById('previewIframe')
    if (iframe) {
        // Reload dengan timestamp agar tidak cache
        iframe.src = `/${inv.slug}?preview=1&t=${Date.now()}`
    }

    // Foto preview
    const pg = document.getElementById('previewGroom')
    const pb = document.getElementById('previewBride')
    if (pg) { if (inv.groom_image) { pg.src = inv.groom_image; pg.classList.remove('hidden') } else pg.classList.add('hidden') }
    if (pb) { if (inv.bride_image) { pb.src = inv.bride_image; pb.classList.remove('hidden') } else pb.classList.add('hidden') }

    // Musik
    const mi = document.getElementById('currentMusicInfo')
    const mn = document.getElementById('currentMusicName')
    if (mi) mi.classList.toggle('hidden', !inv.music_url)
    if (mn && inv.music_url) mn.textContent = inv.music_url.split('/').pop()

    // Render text fields
    renderTextFields(inv)
}

// ─── TEXT FIELDS (panel edit) ────────────────
const TEXT_FIELDS = [
    { key: 'groom_name',         label: 'Nama Pria' },
    { key: 'bride_name',         label: 'Nama Wanita' },
    { key: 'groom_parents_text', label: 'Orang Tua Pria' },
    { key: 'bride_parents_text', label: 'Orang Tua Wanita' },
    { key: 'wedding_date',       label: 'Tanggal', type: 'date' },
    { key: 'akad_time',          label: 'Waktu Akad' },
    { key: 'resepsi_time',       label: 'Waktu Resepsi' },
    { key: 'venue_name',         label: 'Nama Venue' },
    { key: 'venue_address',      label: 'Alamat Venue' },
    { key: 'maps_url',           label: 'Link Maps' },
    { key: 'gift_bank',          label: 'Bank' },
    { key: 'gift_account_number',label: 'No. Rekening' },
    { key: 'gift_account_name',  label: 'Nama Rekening' },
]

function renderTextFields(inv) {
    const container = document.getElementById('textFieldsList')
    if (!container) return

    // Cek apakah ada draft yang belum disimpan
    const draft = JSON.parse(localStorage.getItem('invDraft_' + inv.id) || '{}')

    container.innerHTML = TEXT_FIELDS.map(f => {
        const savedVal = draft[f.key] !== undefined ? draft[f.key] : (inv[f.key] || '')
        return `
        <div class="space-y-0.5">
            <label class="block text-xs text-gray-400">${f.label}</label>
            <input type="${f.type || 'text'}" data-key="${f.key}"
                value="${savedVal.toString().replace(/"/g,'&quot;')}"
                class="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none bg-white">
        </div>`
    }).join('')

    // Auto-save draft ke localStorage saat user mengetik
    container.querySelectorAll('[data-key]').forEach(el => {
        el.addEventListener('input', () => {
            const current = JSON.parse(localStorage.getItem('invDraft_' + inv.id) || '{}')
            current[el.dataset.key] = el.value
            localStorage.setItem('invDraft_' + inv.id, JSON.stringify(current))
        })
    })

    // Tampilkan indikator jika ada draft
    const hasDraft = Object.keys(draft).length > 0
    const saveBtn = document.getElementById('saveInfoBtn')
    if (saveBtn && hasDraft) {
        saveBtn.innerHTML = '💾 Simpan Semua (ada perubahan belum tersimpan)'
    }
}

document.getElementById('saveInfoBtn')?.addEventListener('click', async () => {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    const payload = {}
    document.querySelectorAll('#textFieldsList [data-key]').forEach(el => {
        if (el.value.trim()) payload[el.dataset.key] = el.value.trim()
    })
    const btn = document.getElementById('saveInfoBtn')
    setLoading(btn, true)
    try {
        const res = await fetch(`/api/invitations/${currentInv.id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(payload)
        })
        if (res.ok) {
            showToast('Tersimpan ✓', 'success')
            // Hapus draft setelah tersimpan
            localStorage.removeItem('invDraft_' + currentInv.id)
            await loadMyInvitations()
            reloadPreview()
        } else showToast('Gagal menyimpan', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
    finally  { setLoading(btn, false, 'Simpan Semua') }
})

function reloadPreview() {
    const iframe = document.getElementById('previewIframe')
    if (iframe && currentInv) iframe.src = `/${currentInv.slug}?preview=1&t=${Date.now()}`
}

// ─── GANTI TEMPLATE ──────────────────────────
async function changeTemplate(tpl) {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    try {
        const res = await fetch(`/api/invitations/${currentInv.id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ template: tpl })
        })
        if (res.ok) { showToast('Template diperbarui ✓', 'success'); await loadMyInvitations(); reloadPreview() }
        else showToast('Gagal ganti template', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
}

// ─── UPLOAD FOTO ─────────────────────────────
document.getElementById('groomPhotoInput')?.addEventListener('change', function () {
    if (!this.files[0]) return
    const p = document.getElementById('previewGroom')
    if (p) { p.src = URL.createObjectURL(this.files[0]); p.classList.remove('hidden') }
})
document.getElementById('bridePhotoInput')?.addEventListener('change', function () {
    if (!this.files[0]) return
    const p = document.getElementById('previewBride')
    if (p) { p.src = URL.createObjectURL(this.files[0]); p.classList.remove('hidden') }
})

async function uploadPhoto(role, inputId, btnId) {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById(inputId)?.files[0]
    if (!file) return showToast('Pilih foto terlebih dahulu', 'info')
    const btn = document.getElementById(btnId)
    setLoading(btn, true)
    const fd = new FormData(); fd.append('photo', file); fd.append('role', role)
    try {
        const res  = await fetch(`/api/invitations/${currentInv.id}/couple-photo`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        const data = await res.json()
        if (res.ok) { showToast('Foto diupload ✓', 'success'); reloadPreview() }
        else showToast(data.message || 'Gagal upload', 'error')
    } catch { showToast('Gagal upload foto', 'error') }
    finally  { setLoading(btn, false, 'Upload') }
}
document.getElementById('uploadGroomPhotoBtn')?.addEventListener('click', () => uploadPhoto('groom', 'groomPhotoInput', 'uploadGroomPhotoBtn'))
document.getElementById('uploadBridePhotoBtn')?.addEventListener('click', () => uploadPhoto('bride', 'bridePhotoInput', 'uploadBridePhotoBtn'))

// ─── GALERI ──────────────────────────────────
document.getElementById('uploadGalleryBtn')?.addEventListener('click', async () => {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById('galleryInput')?.files[0]
    if (!file) return showToast('Pilih foto terlebih dahulu', 'info')
    const btn = document.getElementById('uploadGalleryBtn')
    setLoading(btn, true)
    const fd = new FormData(); fd.append('image', file); fd.append('invitation_id', currentInv.id)
    try {
        const res = await fetch('/api/gallery/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        if (res.ok) { showToast('Foto diunggah ✓', 'success'); document.getElementById('galleryInput').value = ''; loadGallery(); reloadPreview() }
        else showToast('Gagal upload', 'error')
    } catch { showToast('Gagal upload foto', 'error') }
    finally  { setLoading(btn, false, 'Upload Galeri') }
})

async function loadGallery() {
    if (!currentInv) return
    try {
        const res    = await fetch(`/api/gallery/${currentInv.id}`)
        const images = await res.json()
        const grid   = document.getElementById('galleryGrid')
        if (!grid) return
        grid.innerHTML = images.length === 0
            ? `<p class="col-span-3 text-xs text-gray-400 text-center py-2">Belum ada foto</p>`
            : images.map(img => `
                <div class="relative group aspect-square rounded-lg overflow-hidden bg-gray-100">
                    <img src="${img.image_path}" class="w-full h-full object-cover">
                    <button onclick="deleteGalleryItem(${img.id})"
                        class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition text-white text-xs font-medium flex items-center justify-center">Hapus</button>
                </div>`).join('')
    } catch {}
}

async function deleteGalleryItem(id) {
    showConfirm('Hapus Foto?', 'Foto ini akan dihapus permanen.', async () => {
        try {
            const res = await fetch(`/api/gallery/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
            if (res.ok) { showToast('Foto dihapus', 'success'); loadGallery(); reloadPreview() }
            else showToast('Gagal hapus foto', 'error')
        } catch { showToast('Koneksi bermasalah', 'error') }
    })
}

// ─── MUSIK ───────────────────────────────────
document.getElementById('uploadMusicBtn')?.addEventListener('click', async () => {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById('musicInput')?.files[0]
    if (!file) return showToast('Pilih file musik', 'info')
    const btn = document.getElementById('uploadMusicBtn')
    setLoading(btn, true)
    const fd = new FormData(); fd.append('music', file)
    try {
        const res  = await fetch(`/api/invitations/${currentInv.id}/music`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        const data = await res.json()
        if (res.ok) {
            showToast('Musik diupload ✓', 'success')
            document.getElementById('currentMusicInfo')?.classList.remove('hidden')
            if (document.getElementById('currentMusicName')) document.getElementById('currentMusicName').textContent = file.name
            document.getElementById('musicInput').value = ''
        } else showToast(data.message || 'Gagal upload musik', 'error')
    } catch { showToast('Gagal upload musik', 'error') }
    finally  { setLoading(btn, false, 'Upload Musik') }
})

// ─── TAMU ────────────────────────────────────
document.getElementById('addGuestBtn')?.addEventListener('click', async () => {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    const name = document.getElementById('guestNameInput')?.value.trim()
    if (!name) return showToast('Masukkan nama tamu', 'info')
    try {
        const res = await fetch('/api/guests', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ invitation_id: currentInv.id, guest_name: name }) })
        if (res.ok) { document.getElementById('guestNameInput').value = ''; loadGuests(); showToast('Tamu ditambahkan ✓', 'success') }
        else showToast('Gagal tambah tamu', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
})

document.getElementById('guestNameInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('addGuestBtn')?.click() })

document.getElementById('bulkGuestInput')?.addEventListener('change', function () {
    if (document.getElementById('bulkFileName')) document.getElementById('bulkFileName').textContent = this.files[0]?.name || 'Pilih .xlsx'
})

document.getElementById('uploadBulkGuestBtn')?.addEventListener('click', async () => {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    const file = document.getElementById('bulkGuestInput')?.files[0]
    if (!file) return showToast('Pilih file Excel', 'info')
    const btn = document.getElementById('uploadBulkGuestBtn')
    setLoading(btn, true)
    const fd = new FormData(); fd.append('invitation_id', currentInv.id); fd.append('file', file)
    try {
        const res  = await fetch('/api/guests/bulk', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd })
        const data = await res.json()
        if (res.ok) { showToast(data.message || 'Tamu diimport ✓', 'success'); document.getElementById('bulkGuestInput').value = ''; document.getElementById('bulkFileName').textContent = 'Pilih .xlsx'; loadGuests() }
        else showToast(data.message || 'Gagal import', 'error')
    } catch { showToast('Gagal upload', 'error') }
    finally  { setLoading(btn, false, 'Upload') }
})

async function loadGuests() {
    if (!currentInv) return
    try {
        const res  = await fetch(`/api/guests/${currentInv.id}`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json()
        const list = document.getElementById('guestList')
        if (!list) return
        list.innerHTML = data.guests?.length === 0
            ? `<li class="text-xs text-gray-400 text-center py-3">Belum ada tamu</li>`
            : (data.guests || []).map(g => {
                const link = `/${data.invitation_slug}?to=${encodeURIComponent(g.guest_name)}`
                return `<li class="flex items-center justify-between gap-2 py-1">
                    <div class="min-w-0 flex-1">
                        <p class="text-xs text-gray-700 truncate">${g.guest_name}</p>
                        <a href="${link}" target="_blank" class="text-xs text-primary hover:underline truncate block">${link}</a>
                    </div>
                    <button onclick="deleteGuest(${g.id})" class="p-1 text-gray-400 hover:text-red-500 transition flex-shrink-0">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </li>`
            }).join('')
    } catch {}
}

async function deleteGuest(id) {
    try {
        const res = await fetch(`/api/guests/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) { showToast('Tamu dihapus', 'success'); loadGuests() }
        else showToast('Gagal hapus', 'error')
    } catch { showToast('Koneksi bermasalah', 'error') }
}

document.getElementById('exportGuestBtn')?.addEventListener('click', async () => {
    if (!currentInv) return showToast('Pilih undangan terlebih dahulu', 'info')
    try {
        const res = await fetch(`/api/guests/${currentInv.id}/export`, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) { showToast('Gagal export', 'error'); return }
        const blob = await res.blob()
        const url  = URL.createObjectURL(blob)
        const a    = Object.assign(document.createElement('a'), { href: url, download: `tamu_${currentInv.slug}.xlsx` })
        document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
    } catch { showToast('Gagal download', 'error') }
})

// ─── RSVP ────────────────────────────────────
document.getElementById('loadRsvpBtn')?.addEventListener('click', loadRsvp)

async function loadRsvp() {
    if (!currentInv) return
    try {
        const res   = await fetch(`/api/rsvp/${currentInv.id}`, { headers: { Authorization: `Bearer ${token}` } })
        const rsvps = await res.json()
        const count = document.getElementById('rsvpCount')
        const tbody = document.getElementById('rsvpTableBody')
        if (count) count.textContent = `${rsvps.length} konfirmasi`
        if (tbody) tbody.innerHTML = rsvps.length === 0
            ? `<tr><td colspan="3" class="py-3 text-center text-xs text-gray-400">Belum ada konfirmasi</td></tr>`
            : rsvps.map(r => `
                <tr class="hover:bg-gray-50">
                    <td class="py-1.5 text-xs">${r.guest_name}</td>
                    <td class="py-1.5 text-center">
                        <span class="px-1.5 py-0.5 rounded-full text-xs ${r.attendance === 'hadir' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-500'}">${r.attendance === 'hadir' ? '✓' : '✗'}</span>
                    </td>
                    <td class="py-1.5 text-xs text-center">${r.total_guest}</td>
                </tr>`).join('')
    } catch {}
}

// ─── HAPUS UNDANGAN ──────────────────────────
document.getElementById('deleteInvBtn')?.addEventListener('click', () => {
    if (!currentInv) return
    showConfirm(
        'Hapus Undangan?',
        `"${currentInv.groom_name} & ${currentInv.bride_name}" akan dihapus permanen beserta semua data.`,
        async () => {
            try {
                const res = await fetch(`/api/invitations/${currentInv.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
                if (res.ok) { showToast('Undangan dihapus', 'success'); currentInv = null; await loadMyInvitations(); showState('empty') }
                else showToast('Gagal hapus undangan', 'error')
            } catch { showToast('Koneksi bermasalah', 'error') }
        }
    )
})

// ─── START ───────────────────────────────────
init()

// ─── BOTTOM SHEET (mobile) ───────────────────
function openToolsPanel() {
    document.getElementById('toolsPanel')?.classList.add('open')
    document.getElementById('toolsOverlay')?.classList.add('open')
    document.body.style.overflow = 'hidden'
}
function closeToolsPanel() {
    document.getElementById('toolsPanel')?.classList.remove('open')
    document.getElementById('toolsOverlay')?.classList.remove('open')
    document.body.style.overflow = ''
}

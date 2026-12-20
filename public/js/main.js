// ─────────────────────────────────────────────
// MAIN LOGIC
// ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const slug = getSlugFromUrl();

    // Fix refresh: cek localStorage SEBELUM fetch agar cover langsung hilang
    // tanpa menunggu API response
    if (isAlreadyOpened(slug) || isDemo(slug)) {
        skipCover();
    }

    fetchInvitationData(slug);
    setupEventListeners();
});

function getSlugFromUrl() {
    return window.location.pathname.substring(1) || 'romeo-juliet';
}

function isDemo(slug) {
    return slug === 'demo-simple' || slug === 'demo-luxury';
}

function isAlreadyOpened(slug) {
    return localStorage.getItem('inv_opened_' + slug) === '1';
}

function showBottomNav() {
    const nav = document.getElementById('bottom-nav');
    if (nav) nav.style.display = 'flex';
}

function skipCover() {
    const cover = document.getElementById('cover');
    const main  = document.getElementById('main-content');
    if (cover) cover.style.display = 'none';
    if (main)  main.classList.remove('opacity-0');
    showBottomNav();
}

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = toast.className.replace(/bg-\S+/g, '');
    const color = type === 'error' ? 'bg-red-700' : 'bg-gray-800';
    toast.classList.add(color, 'text-white');
    toast.style.opacity = '1';
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => { toast.style.opacity = '0'; }, 2500);
}

// ─────────────────────────────────────────────
// DEMO DATA
// ─────────────────────────────────────────────
const DEMO_DATA = {
    id: 0,
    slug: '',
    groom_name: 'Raka',
    bride_name: 'Nadia',
    wedding_date: '2025-09-20',
    akad_time: '08:00',
    resepsi_time: '11:00 - 14:00',
    venue_name: 'Gedung Serbaguna Mulia',
    venue_address: 'Jl. Merdeka No. 1, Jakarta Pusat',
    primary_color: '#4A6FA5',
    groom_parents_text: 'Putra dari Bpk. Santoso & Ibu Rahayu',
    bride_parents_text: 'Putri dari Bpk. Hendra & Ibu Sari',
    gift_bank: 'BCA',
    gift_account_name: 'Raka & Nadia',
    gift_account_number: '1234567890',
    maps_url: 'https://maps.google.com',
    groom_image: null,
    bride_image: null,
    music_url: null,
    gallery: [],
};

// ─────────────────────────────────────────────
// FETCH DATA
// ─────────────────────────────────────────────
async function fetchInvitationData(slug) {
    if (isDemo(slug)) {
        populateUI({ ...DEMO_DATA, slug });
        return;
    }
    try {
        const response = await fetch(`/api/invitations/${slug}`, {
            headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
        });
        if (!response.ok) throw new Error('Not found');
        const data = await response.json();
        populateUI(data);
    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

// ─────────────────────────────────────────────
// POPULATE UI
// ─────────────────────────────────────────────
function populateUI(data) {
    const formatDate = (d) => {
        const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(d).toLocaleDateString('id-ID', opts);
    };

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const setQ = (q, val) => { const el = document.querySelector(q); if (el) el.textContent = val; };
    const setImg = (id, src) => {
        const el = document.getElementById(id);
        if (el && src) {
            el.src = src;
            el.classList.remove('hidden');
            const placeholder = document.getElementById(id + '-placeholder');
            if (placeholder) placeholder.style.display = 'none';
        }
    };
    const setHref = (id, href) => { const el = document.getElementById(id); if (el && href) el.href = href; };

    const coupleNames  = `${data.groom_name} & ${data.bride_name}`;
    const formattedDate = formatDate(data.wedding_date);

    set('cover-names',          coupleNames);
    set('cover-date',           formattedDate);
    set('footer-names',         coupleNames);
    set('groom-name-display',   data.groom_name);
    set('bride-name-display',   data.bride_name);
    set('akad-date-display',    formattedDate);
    set('akad-time-display',    `${data.akad_time} WIB`);
    set('resepsi-date-display', formattedDate);
    set('resepsi-time-display', `${data.resepsi_time} WIB`);
    set('venue-name-display',   data.venue_name);
    set('venue-address-display',data.venue_address);
    setQ('[data-groom-parents]', data.groom_parents_text || 'Putra dari Bpk. Fulan & Ibu Fulanah');
    setQ('[data-bride-parents]', data.bride_parents_text || 'Putri dari Bpk. Fulan & Ibu Fulanah');

    setImg('groom-img', data.groom_image);
    setImg('bride-img', data.bride_image);
    // Luxury cover photos (id berbeda)
    setImg('groom-img-cover', data.groom_image);
    setImg('bride-img-cover', data.bride_image);

    // Nama tamu dari query ?to=
    const guestName = new URLSearchParams(window.location.search).get('to');
    if (guestName) set('guest-display', guestName);

    // Maps
    const mapUrl = data.maps_url || (data.venue_address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.venue_address)}`
        : '#');
    setHref('map-link',      mapUrl);
    setHref('map-link-akad', mapUrl);

    // Gift
    const giftBankEl   = document.querySelector('#gift [data-gift-bank]');
    const giftNumEl    = document.querySelector('#gift [data-gift-account-number]');
    const giftNameEl   = document.querySelector('#gift [data-gift-account-name]');
    const giftBtn      = document.querySelector('#gift button');
    if (giftBankEl)  giftBankEl.textContent  = data.gift_bank || 'BCA';
    if (giftNumEl)   giftNumEl.textContent   = data.gift_account_number || '123 456 7890';
    if (giftNameEl)  giftNameEl.textContent  = data.gift_account_name  || `a.n ${data.groom_name}`;
    if (giftBtn && giftNumEl) {
        giftBtn.onclick = () => copyToClipboard(giftNumEl.textContent.replace(/\s+/g, ''));
    }

    // Gallery
    if (data.gallery && data.gallery.length > 0) {
        const grid = document.getElementById('gallery-grid');
        if (grid) grid.innerHTML = data.gallery.map(img => `
            <div class="aspect-square bg-gray-200 rounded-2xl shadow-md overflow-hidden group cursor-pointer hover:shadow-xl transition-all duration-300">
                <img src="${img.image_path}" alt="Gallery" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500">
            </div>`).join('');
    }

    // Music
    const audio = document.getElementById('bg-music');
    if (audio && data.music_url) { audio.src = data.music_url; audio.load(); }

    // RSVP form ID
    const rsvpForm = document.getElementById('rsvp-form');
    if (rsvpForm) rsvpForm.dataset.invitationId = data.id;

    // Jika demo atau sudah dibuka → skip cover (backup jika DOMContentLoaded belum sempat)
    const slug = getSlugFromUrl();
    if (isDemo(slug) || isAlreadyOpened(slug)) skipCover();

    // Init inline editor jika user login
    initInlineEditor(data);
}

// ─────────────────────────────────────────────
// OPEN INVITATION
// ─────────────────────────────────────────────
function openInvitation() {
    const slug  = getSlugFromUrl();
    const cover = document.getElementById('cover');
    const main  = document.getElementById('main-content');
    const audio = document.getElementById('bg-music');
    const audioControl = document.getElementById('audio-control');
    const musicBtn     = document.getElementById('musicBtn');

    localStorage.setItem('inv_opened_' + slug, '1');

    cover.style.transform = 'translateY(-100%)';

    setTimeout(() => {
        main.classList.remove('opacity-0');
        showBottomNav();

        if (audio && audio.src) {
            audio.play().catch(() => {});
            if (audioControl) audioControl.classList.remove('hidden');
            if (musicBtn) {
                musicBtn.classList.add('animate-spin-slow');
                musicBtn.innerHTML = `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6"/></svg>`;
            }
        }
    }, 500);
}

// ─────────────────────────────────────────────
// INLINE EDITOR
// ─────────────────────────────────────────────
function initInlineEditor(data) {
    const token = localStorage.getItem('token');
    if (!token || !data.id || data.id === 0) return;

    const invId = data.id;

    const ICON_PENCIL = `<svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 012.828 2.828L11.828 15.828A2 2 0 0110 16.414H8v-2a2 2 0 01.586-1.414z"/></svg>`;
    const ICON_SPIN   = `<svg class="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>`;
    const ICON_CAMERA = `<svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`;

    // ── Teks yang bisa diedit ─────────────────
    const textFields = [
        { id: 'groom-name-display',    field: 'groom_name',         label: 'Nama Pria' },
        { id: 'bride-name-display',    field: 'bride_name',         label: 'Nama Wanita' },
        { id: 'akad-time-display',     field: 'akad_time',          label: 'Waktu Akad' },
        { id: 'resepsi-time-display',  field: 'resepsi_time',       label: 'Waktu Resepsi' },
        { id: 'venue-name-display',    field: 'venue_name',         label: 'Nama Venue' },
        { id: 'venue-address-display', field: 'venue_address',      label: 'Alamat Venue' },
    ];

    const queryFields = [
        { selector: '[data-groom-parents]', field: 'groom_parents_text', label: 'Orang Tua Pria' },
        { selector: '[data-bride-parents]', field: 'bride_parents_text', label: 'Orang Tua Wanita' },
    ];

    function addPencilBtn(el, field, label) {
        if (!el) return;
        // Jadikan parent relative jika belum
        const parent = el.parentElement;
        if (parent && getComputedStyle(parent).position === 'static') {
            parent.style.position = 'relative';
        }

        const btn = document.createElement('button');
        btn.title = `Edit ${label}`;
        btn.innerHTML = ICON_PENCIL;
        btn.className = 'inline-editor-btn absolute -top-2 -right-2 z-50 bg-white/90 border border-gray-200 rounded-full p-1 shadow text-gray-500 hover:text-blue-500 hover:border-blue-400 transition-all';
        btn.style.lineHeight = '0';

        btn.addEventListener('click', async () => {
            const current = el.textContent.replace(/ WIB$/, '').trim();
            const newVal  = window.prompt(`Edit ${label}:`, current);
            if (newVal === null || newVal.trim() === '' || newVal.trim() === current) return;

            btn.innerHTML  = ICON_SPIN;
            btn.disabled   = true;

            try {
                const res = await fetch(`/api/invitations/${invId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ [field]: newVal.trim() }),
                });
                if (!res.ok) throw new Error();
                // Update DOM
                el.textContent = (field === 'akad_time' || field === 'resepsi_time')
                    ? `${newVal.trim()} WIB`
                    : newVal.trim();
                showToast('Tersimpan ✓', 'success');
            } catch {
                showToast('Gagal menyimpan', 'error');
            } finally {
                btn.innerHTML = ICON_PENCIL;
                btn.disabled  = false;
            }
        });

        // Bungkus el dalam span relative jika belum ada wrapper
        if (!el.parentElement.classList.contains('inline-editor-wrap')) {
            const wrap = document.createElement('span');
            wrap.className = 'inline-editor-wrap relative inline-block';
            el.parentNode.insertBefore(wrap, el);
            wrap.appendChild(el);
            wrap.appendChild(btn);
        }
    }

    textFields.forEach(({ id, field, label }) => {
        addPencilBtn(document.getElementById(id), field, label);
    });
    queryFields.forEach(({ selector, field, label }) => {
        addPencilBtn(document.querySelector(selector), field, label);
    });

    // ── Foto yang bisa diupload ───────────────
    const photoFields = [
        { id: 'groom-img', role: 'groom', label: 'Foto Pria' },
        { id: 'bride-img', role: 'bride', label: 'Foto Wanita' },
    ];

    photoFields.forEach(({ id, role, label }) => {
        const img = document.getElementById(id);
        if (!img) return;

        const container = img.closest('.relative') || img.parentElement;
        container.style.position = 'relative';
        container.style.overflow = 'hidden';

        // Hidden file input
        const fileInput = document.createElement('input');
        fileInput.type    = 'file';
        fileInput.accept  = 'image/*';
        fileInput.style.display = 'none';
        container.appendChild(fileInput);

        // Overlay kamera
        const overlay = document.createElement('div');
        overlay.className = 'absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1 text-white opacity-0 hover:opacity-100 transition-opacity cursor-pointer z-10';
        overlay.innerHTML = `${ICON_CAMERA}<span class="text-xs font-medium mt-1">${label}</span>`;
        container.appendChild(overlay);

        // Loading overlay (tersembunyi)
        const loadingOverlay = document.createElement('div');
        loadingOverlay.className = 'absolute inset-0 bg-black/60 flex items-center justify-center z-20 hidden';
        loadingOverlay.innerHTML = `<svg class="w-8 h-8 animate-spin text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>`;
        container.appendChild(loadingOverlay);

        overlay.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', async () => {
            const file = fileInput.files[0];
            if (!file) return;

            overlay.style.opacity   = '0';
            loadingOverlay.classList.remove('hidden');

            const formData = new FormData();
            formData.append('file', file);
            formData.append('role', role);

            try {
                const res = await fetch(`/api/invitations/${invId}/photo`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData,
                });
                if (!res.ok) throw new Error();
                const result = await res.json();
                img.src = result.path;
                showToast('Foto berhasil diperbarui ✓', 'success');
            } catch {
                showToast('Gagal upload foto', 'error');
            } finally {
                loadingOverlay.classList.add('hidden');
                fileInput.value = '';
            }
        });
    });
}

// ─────────────────────────────────────────────
// COPY TO CLIPBOARD
// ─────────────────────────────────────────────
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Nomor rekening disalin!', 'success');
    }).catch(() => {
        showToast('Nomor rekening disalin!', 'success');
    });
}

// ─────────────────────────────────────────────
// SETUP LISTENERS
// ─────────────────────────────────────────────
function setupEventListeners() {
    // Music
    const musicBtn  = document.getElementById('musicBtn');
    const audio     = document.getElementById('bg-music');
    const musicIcon = `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/></svg>`;
    const pauseIcon = `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6"/></svg>`;

    if (musicBtn && audio) {
        musicBtn.addEventListener('click', () => {
            if (audio.paused) {
                audio.play();
                musicBtn.classList.add('animate-spin-slow');
                musicBtn.innerHTML = pauseIcon;
            } else {
                audio.pause();
                musicBtn.classList.remove('animate-spin-slow');
                musicBtn.innerHTML = musicIcon;
            }
        });
    }

    // RSVP
    const rsvpForm = document.getElementById('rsvp-form');
    if (!rsvpForm) return;

    rsvpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const invitationId = rsvpForm.dataset.invitationId;
        if (!invitationId) return;

        const formData = new FormData(rsvpForm);
        const payload  = {
            invitation_id: invitationId,
            guest_name:    formData.get('guest_name'),
            attendance:    formData.get('attendance'),
            total_guest:   parseInt(formData.get('total_guest')),
            message:       formData.get('message'),
        };

        const btn          = rsvpForm.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.innerHTML = `<span class="flex items-center justify-center gap-2"><svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> Mengirim...</span>`;
        btn.disabled = true;

        try {
            const res = await fetch('/api/rsvp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (res.ok) {
                rsvpForm.classList.add('hidden');
                document.getElementById('rsvp-success').classList.remove('hidden');
            } else {
                showToast('Gagal mengirim RSVP. Coba lagi.', 'error');
                btn.textContent = originalText;
                btn.disabled    = false;
            }
        } catch {
            showToast('Terjadi kesalahan koneksi.', 'error');
            btn.textContent = originalText;
            btn.disabled    = false;
        }
    });
}

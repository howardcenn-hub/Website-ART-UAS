// ============================================================
//  ART HARIAN — Script
// ============================================================

// 1. DATABASE ART
const dataART = [
    { id: 1, nama: "Siti",    lokasi: "Medan Baru",    layanan: "Bersih-bersih",  harga: 75000, durasi: "3 jam", rating: "4.9" },
    { id: 2, nama: "Rina",    lokasi: "Medan Petisah", layanan: "Cuci dan Setrika", harga: 80000, durasi: "3 jam", rating: "4.8" },
    { id: 3, nama: "Dewi",    lokasi: "Medan Johor",   layanan: "Memasak",         harga: 85000, durasi: "3 jam", rating: "4.9" },
    { id: 4, nama: "Lestari", lokasi: "Medan Sunggal", layanan: "Bersih-bersih",  harga: 75000, durasi: "3 jam", rating: "4.7" },
    { id: 5, nama: "Wati",    lokasi: "Medan Baru",    layanan: "Memasak",         harga: 90000, durasi: "3 jam", rating: "4.8" }
];

// Warna avatar — siklus berdasarkan index
const avatarColors = [
    "linear-gradient(135deg,#2d6a4f,#52b788)",
    "linear-gradient(135deg,#9d4edd,#c77dff)",
    "linear-gradient(135deg,#e63946,#ff6b6b)",
    "linear-gradient(135deg,#e9820c,#f4a261)",
    "linear-gradient(135deg,#0077b6,#48cae4)"
];

// Icon tiap layanan
const layananIcon = {
    "Bersih-bersih":   "🧹",
    "Cuci dan Setrika":"👕",
    "Memasak":         "🍳"
};

// State
let userAktif       = JSON.parse(localStorage.getItem("userAktif"))       || null;
let databaseUsers   = JSON.parse(localStorage.getItem("databaseUsers"))   || [];
let riwayatPesanan  = JSON.parse(localStorage.getItem("riwayatPesanan"))  || [];
let artTerpilih     = null;

// ============================================================
//  INIT
// ============================================================
window.onload = function () {
    cekStatusLogin();
    tampilkanART(dataART);
    tampilkanRiwayat();
    initNavbarScroll();
    setDateMin();
};

function setDateMin() {
    const today = new Date().toISOString().split("T")[0];
    const dateInput = document.getElementById("inputTanggal");
    if (dateInput) dateInput.min = today;
}

function initNavbarScroll() {
    const navbar = document.getElementById("navbar");
    window.addEventListener("scroll", () => {
        navbar.classList.toggle("scrolled", window.scrollY > 20);
    });
}

// ============================================================
//  MOBILE NAV TOGGLE
// ============================================================
function toggleNav() {
    document.getElementById("mobileNav").classList.toggle("open");
    syncMobileUser();
}

function syncMobileUser() {
    const mobileSlot = document.getElementById("userStatusNavMobile");
    if (!mobileSlot) return;
    if (userAktif) {
        mobileSlot.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;">
                <span class="user-badge">👤 ${userAktif.nama}</span>
                <button onclick="logout()" class="btn-outline" style="font-size:12px;padding:5px 10px;">Keluar</button>
            </div>`;
    } else {
        mobileSlot.innerHTML = `
            <button onclick="bukaModalAuth();toggleNav();" class="btn-outline" 
                style="margin:6px 12px;font-size:13px;padding:8px 14px;">Masuk / Daftar</button>`;
    }
}

// ============================================================
//  LOGIN & REGISTRASI
// ============================================================
function bukaModalAuth() {
    document.getElementById("modalAuth").style.display = "flex";
}

function tutupModal(idModal) {
    document.getElementById(idModal).style.display = "none";
}

function prosesLogin() {
    const noHp    = document.getElementById("inputNoHp").value.trim();
    const namaBaru = document.getElementById("inputNamaUser").value.trim();

    if (!noHp) { alert("Nomor HP wajib diisi!"); return; }

    let userDitemukan = databaseUsers.find(u => u.noHp === noHp);

    if (userDitemukan) {
        userAktif = userDitemukan;
        alert(`Selamat datang kembali, ${userAktif.nama}! 👋`);
    } else {
        if (!namaBaru) {
            alert("Nomor HP belum terdaftar. Silakan isi Nama Lengkap untuk registrasi.");
            return;
        }
        userAktif = { noHp, nama: namaBaru };
        databaseUsers.push(userAktif);
        localStorage.setItem("databaseUsers", JSON.stringify(databaseUsers));
        alert(`Registrasi berhasil! Halo, ${userAktif.nama} 🎉`);
    }

    localStorage.setItem("userAktif", JSON.stringify(userAktif));
    cekStatusLogin();
    tampilkanRiwayat();
    tutupModal("modalAuth");
}

function logout() {
    userAktif = null;
    localStorage.removeItem("userAktif");
    cekStatusLogin();
    tampilkanRiwayat();
}

function cekStatusLogin() {
    const navUser = document.getElementById("userStatusNav");
    if (userAktif) {
        navUser.innerHTML = `
            <span class="user-badge">👤 ${userAktif.nama}</span>
            <button onclick="logout()" class="btn-outline">Keluar</button>`;
    } else {
        navUser.innerHTML = `<button onclick="bukaModalAuth()" class="btn-outline">Masuk / Daftar</button>`;
    }
    syncMobileUser();
}

// ============================================================
//  TAMPIL ART
// ============================================================
function tampilkanART(listART) {
    const container = document.getElementById("daftarART");
    container.innerHTML = "";

    if (listART.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="width:100%">
                <div class="empty-icon">🔍</div>
                <p>Tidak ada ART yang sesuai dengan kriteria pencarian.</p>
            </div>`;
        return;
    }

    listART.forEach((art, index) => {
        const initials  = art.nama.charAt(0).toUpperCase();
        const color     = avatarColors[index % avatarColors.length];
        const icon      = layananIcon[art.layanan] || "🏠";

        container.innerHTML += `
            <div class="art-card">
                <div class="art-card-top">
                    <div class="art-avatar" style="background:${color}">${initials}</div>
                    <div class="art-info-top">
                        <h3>${art.nama}</h3>
                        <div class="art-rating">⭐ ${art.rating}</div>
                    </div>
                </div>
                <div class="art-detail">
                    <span class="art-detail-icon">📍</span>
                    <span>${art.lokasi}</span>
                </div>
                <div class="art-detail">
                    <span class="art-detail-icon">${icon}</span>
                    <span>${art.layanan}</span>
                </div>
                <div class="art-detail">
                    <span class="art-detail-icon">⏱️</span>
                    <span>${art.durasi}</span>
                </div>
                <div class="art-price">Rp${art.harga.toLocaleString("id-ID")}</div>
                <div class="art-price-sub">per sesi (${art.durasi})</div>
                <button onclick="bukaFormPesan(${art.id})">Pesan Sekarang →</button>
            </div>
        `;
    });
}

// ============================================================
//  FILTER
// ============================================================
function filterART() {
    const nama    = document.getElementById("cariNama").value.toLowerCase();
    const layanan = document.getElementById("pilihLayanan").value;
    const lokasi  = document.getElementById("pilihLokasi").value;

    const hasil = dataART.filter(art => {
        return art.nama.toLowerCase().includes(nama)
            && (layanan === "Semua" || art.layanan === layanan)
            && (lokasi  === "Semua" || art.lokasi  === lokasi);
    });

    tampilkanART(hasil);
}

document.getElementById("cariNama").addEventListener("input", filterART);
document.getElementById("pilihLayanan").addEventListener("change", filterART);
document.getElementById("pilihLokasi").addEventListener("change", filterART);

// ============================================================
//  DETEKSI LOKASI TERDEKAT
// ============================================================
function cekLokasiTerdekat() {
    const infoLokasi = document.getElementById("infoLokasi");
    infoLokasi.innerText = "🔄 Mendeteksi lokasi GPS Anda...";

    const daftarKecamatan = ["Medan Baru", "Medan Petisah", "Medan Johor", "Medan Sunggal"];

    const berhasil = () => {
        const terdekat = daftarKecamatan[Math.floor(Math.random() * daftarKecamatan.length)];
        document.getElementById("pilihLokasi").value = terdekat;
        infoLokasi.innerHTML = `📍 Lokasi terdeteksi di sekitar <strong>${terdekat}</strong>. Menampilkan ART terdekat.`;
        filterART();
    };

    const gagal = () => {
        document.getElementById("pilihLokasi").value = "Medan Baru";
        infoLokasi.innerHTML = `📍 Akses GPS dibatasi. Menampilkan area default: <strong>Medan Baru</strong>.`;
        filterART();
    };

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(berhasil, gagal);
    } else {
        alert("Browser tidak mendukung deteksi lokasi.");
    }
}

// ============================================================
//  PEMESANAN
// ============================================================
function bukaFormPesan(idART) {
    if (!userAktif) {
        alert("Silakan Masuk / Daftar terlebih dahulu sebelum memesan.");
        bukaModalAuth();
        return;
    }

    artTerpilih = dataART.find(a => a.id === idART);
    document.getElementById("detailPesanART").innerHTML = `
        <strong>ART:</strong> ${artTerpilih.nama} (${artTerpilih.layanan})<br>
        <strong>Lokasi ART:</strong> ${artTerpilih.lokasi}<br>
        <strong>Total Bayar:</strong> Rp${artTerpilih.harga.toLocaleString("id-ID")} / ${artTerpilih.durasi}
    `;

    document.getElementById("modalPesan").style.display = "flex";
}

function prosesBayar() {
    const tanggal = document.getElementById("inputTanggal").value;
    const alamat  = document.getElementById("inputAlamat").value.trim();
    const metode  = document.getElementById("inputMetodeBayar").value;

    if (!tanggal || !alamat) {
        alert("Harap lengkapi tanggal layanan dan alamat Anda!");
        return;
    }

    const statusAwal = metode.includes("Tunai")
        ? "Menunggu Kedatangan"
        : "Lunas – ART Menuju Lokasi";

    const pesananBaru = {
        idPesanan:  "ORD-" + Date.now().toString().slice(-5),
        noHpUser:   userAktif.noHp,
        namaUser:   userAktif.nama,
        namaART:    artTerpilih.nama,
        layanan:    artTerpilih.layanan,
        harga:      artTerpilih.harga,
        tanggal,
        alamat,
        metodeBayar: metode,
        status:      statusAwal
    };

    riwayatPesanan.unshift(pesananBaru);
    localStorage.setItem("riwayatPesanan", JSON.stringify(riwayatPesanan));

    alert(`✅ Pembayaran via ${metode} dikonfirmasi! Pesanan tercatat di Log Pemesanan.`);
    tutupModal("modalPesan");
    tampilkanRiwayat();
    document.getElementById("riwayat-pesanan").scrollIntoView({ behavior: "smooth" });
}

// ============================================================
//  LOG & STATUS PESANAN
// ============================================================
function tampilkanRiwayat() {
    const container = document.getElementById("containerRiwayat");

    if (!userAktif) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔐</div>
                <p>Silakan <strong>Masuk / Daftar</strong> terlebih dahulu untuk melihat log pemesanan.</p>
            </div>`;
        return;
    }

    const pesananUser = riwayatPesanan.filter(p => p.noHpUser === userAktif.noHp);

    if (pesananUser.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <p>Halo <strong>${userAktif.nama}</strong>, Anda belum memiliki riwayat pemesanan.</p>
            </div>`;
        return;
    }

    container.innerHTML = "";
    pesananUser.forEach(item => {
        let warnaStatus = "status-diproses";
        if (item.status === "Selesai") warnaStatus = "status-selesai";
        if (item.status.includes("Menunggu")) warnaStatus = "status-menunggu";

        container.innerHTML += `
            <div class="riwayat-card">
                <div>
                    <div class="riwayat-id">${item.idPesanan}</div>
                    <div class="riwayat-title">ART ${item.namaART} · ${item.layanan}</div>
                    <div class="riwayat-meta">
                        <span>📅 ${item.tanggal}</span>
                        <span>📍 ${item.alamat}</span>
                        <span>💳 Rp${item.harga.toLocaleString("id-ID")}</span>
                    </div>
                    <div class="riwayat-meta" style="margin-top:2px">
                        <span>${item.metodeBayar}</span>
                    </div>
                </div>
                <div style="text-align:right">
                    <span class="status-badge ${warnaStatus}">${item.status}</span>
                    ${item.status !== "Selesai"
                        ? `<button class="btn-selesai" onclick="selesaikanPesanan('${item.idPesanan}')">✓ Tandai Selesai</button>`
                        : ""}
                </div>
            </div>
        `;
    });
}

function selesaikanPesanan(idPesanan) {
    const index = riwayatPesanan.findIndex(p => p.idPesanan === idPesanan);
    if (index !== -1) {
        riwayatPesanan[index].status = "Selesai";
        localStorage.setItem("riwayatPesanan", JSON.stringify(riwayatPesanan));
        tampilkanRiwayat();
    }
}

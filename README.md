ART Harian

Platform web pemesanan asisten rumah tangga (ART) harian di Kota Medan yang dilengkapi Asisten Virtual AI untuk membantu pengguna mengecek layanan, tarif, rekomendasi ART, dan alur pemesanan secara cepat.

Fitur Utama

Katalog & Penyaringan ART: Pencarian nama, filter jenis layanan (Bersih-bersih, Cuci & Setrika, Memasak), filter wilayah (4 kecamatan awal: Medan Baru, Medan Petisah, Medan Johor, Medan Sunggal), serta deteksi lokasi terdekat.

Informasi Layanan Transparan: Detail cakupan kerja, durasi standar 3 jam per sesi, tarif dalam Rupiah, dan rating terbuka.

Autentikasi & Pemesanan Terpadu: Masuk/daftar ringkas menggunakan nomor HP (tersimpan di localStorage), pengisian jadwal & alamat, pilihan pembayaran (QRIS, Transfer BCA/Mandiri, Tunai), serta pemantauan status di Log Pesanan.

Asisten Virtual AI: Widget chatbot interaktif yang terhubung dengan Langflow melalui serverless proxy untuk menjawab pertanyaan sesuai knowledge base resmi.

Desain Responsif & Aksesibel: Mendukung tampilan desktop, tablet, dan smartphone dengan struktur HTML5 semantik serta sanitasi input.

Teknologi & Arsitektur

Frontend: HTML5 Semantik (index.html), CSS3 Responsif (style.css), Vanilla JavaScript (script.js, chatbot.js)

Backend / Proxy: Vercel Serverless Function (api/chat.js, vercel.json)

AI & Knowledge Base: Langflow (gemini-3.5-flash-lite), Knowledgebase.txt, langflow_system_message.txt

Alur Kerja Chatbot AI

Browser (chatbot.js) --POST--> Vercel (/api/chat) --> Langflow Agent + Knowledge Base


Struktur Proyek

Website-ART-UAS/
├── index.html                    # Struktur halaman utama, panel login & pemesanan
├── style.css                     # Sistem desain, layout responsif & gaya widget chat
├── script.js                     # Data ART, autentikasi, filter, geolokasi & log pesanan
├── chatbot.js                    # Widget chat AI, manajemen sesi & sanitasi teks
├── api/
│   └── chat.js                   # Serverless proxy ke endpoint Langflow
├── Knowledgebase.txt             # Basis pengetahuan resmi layanan, tarif & data ART
├── langflow_system_message.txt   # Instruksi perilaku (system prompt) asisten AI
└── vercel.json                   # Konfigurasi runtime & batas waktu fungsi serverless


Cara Menjalankan & Deploy

Clone repositori ini:

git clone https://github.com/howardcenn-hub/Website-ART-UAS.git
cd Website-ART-UAS


Konfigurasi Environment Variables (pada pengaturan proyek di Vercel):

LANGFLOW_URL — Endpoint API flow Langflow aktif

LANGFLOW_API_KEY — Kunci autentikasi Langflow

Jalankan secara lokal atau deploy ke Vercel:

Buka index.html menggunakan Live Server (untuk pengujian tampilan statis), atau jalankan vercel dev agar fungsi /api/chat dapat diakses secara lokal.

Tim Pengembang (UAS Dasar Teknologi Web — UPH Medan 2026)

Howard Cennatha (03081250003) — The Hacker (Technical Development & AI Integration)

Felicia Evelyn Wongso (03081250019) — The Hustler (Business Strategy, Product Concept & AI Knowledge)

Felice (03081250016) — The Hipster (UI/UX Design, Responsive Frontend & Quality Testing)

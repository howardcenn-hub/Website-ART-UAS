// =============================================================
//  ART HARIAN — Chatbot Widget
//  Frontend memanggil /api/chat (Vercel serverless proxy).
//  Tidak ada endpoint Langflow atau API key di sini.
// =============================================================

// Session ID unik per kunjungan halaman
// Fallback aman untuk browser lama yang belum punya crypto.randomUUID
const CHAT_SESSION_ID =
    (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
        ? crypto.randomUUID()
        : "user-" + Date.now();

// ── State ──────────────────────────────────────────────────
let chatOpen = false;
let isTyping = false;

// ── Init ───────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", initChatbot);

function initChatbot() {
    renderWidget();
    setTimeout(
        () => addBubble("bot",
            "Halo! 👋 Saya Asisten Virtual ART Harian. " +
            "Ada yang bisa saya bantu seputar layanan, ART tersedia, atau cara pemesanan?"
        ),
        700
    );
}

// =============================================================
//  RENDER WIDGET
// =============================================================
function renderWidget() {
    const wrapper = document.createElement("div");
    wrapper.id = "chatbot-wrapper";
    wrapper.innerHTML = `
        <button id="chat-fab" onclick="toggleChat()" aria-label="Buka Chatbot">
            <span id="chat-fab-icon">💬</span>
            <span id="chat-unread-dot" class="unread-dot hidden"></span>
        </button>

        <div id="chat-panel" class="chat-panel chat-hidden"
             role="dialog" aria-label="Chat Asisten ART Harian">

            <div class="chat-header">
                <div class="chat-header-left">
                    <div class="chat-avatar-header">🏠</div>
                    <div>
                        <div class="chat-title">Asisten ART Harian</div>
                        <div class="chat-subtitle" id="chatStatus">🟢 Online</div>
                    </div>
                </div>
                <button class="chat-close" onclick="toggleChat()" aria-label="Tutup chat">✕</button>
            </div>

            <div id="chat-messages" class="chat-messages"></div>

            <div class="chat-input-area">
                <input
                    type="text"
                    id="chat-input"
                    placeholder="Ketik pesan Anda..."
                    autocomplete="off"
                    onkeydown="handleChatKey(event)"
                    maxlength="500"
                />
                <button id="chat-send-btn" onclick="sendMessage()" aria-label="Kirim pesan">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2.5"
                         stroke-linecap="round" stroke-linejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"/>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                    </svg>
                </button>
            </div>
            <div class="chat-footer-note">Powered by ART Harian AI</div>
        </div>
    `;
    document.body.appendChild(wrapper);
}

// =============================================================
//  TOGGLE PANEL
// =============================================================
function toggleChat() {
    chatOpen = !chatOpen;
    const panel   = document.getElementById("chat-panel");
    const fabIcon = document.getElementById("chat-fab-icon");
    const dot     = document.getElementById("chat-unread-dot");

    if (chatOpen) {
        panel.classList.remove("chat-hidden");
        panel.classList.add("chat-visible");
        fabIcon.textContent = "✕";
        dot.classList.add("hidden");
        setTimeout(() => document.getElementById("chat-input")?.focus(), 300);
    } else {
        panel.classList.remove("chat-visible");
        panel.classList.add("chat-hidden");
        fabIcon.textContent = "💬";
    }
}

// =============================================================
//  KIRIM PESAN
// =============================================================
function handleChatKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

async function sendMessage() {
    if (isTyping) return;

    const input = document.getElementById("chat-input");
    const text  = input.value.trim();
    if (!text) return;

    input.value   = "";
    input.disabled = true;
    document.getElementById("chat-send-btn").disabled = true;

    addBubble("user", text);

    const typingId = addTypingIndicator();
    isTyping = true;
    setStatus("⏳ Mengetik...");

    try {
        const reply = await callProxy(text);
        removeTypingIndicator(typingId);
        addBubble("bot", reply);
    } catch (err) {
        removeTypingIndicator(typingId);
        const isNetwork = err.message.includes("Failed to fetch") ||
                          err.message.includes("NetworkError");
        const errMsg = isNetwork
            ? "Maaf, tidak dapat terhubung ke server. Silakan coba beberapa saat lagi."
            : "Maaf, terjadi kesalahan: " + sanitize(err.message);
        addBubble("bot", errMsg, /* isHtml */ false);
        console.error("[Chatbot]", err);
    } finally {
        isTyping = false;
        input.disabled = false;
        document.getElementById("chat-send-btn").disabled = false;
        input.focus();
        setStatus("🟢 Online");
        if (!chatOpen) {
            document.getElementById("chat-unread-dot").classList.remove("hidden");
        }
    }
}

// =============================================================
//  PROXY CALL → /api/chat
//  Tidak ada API key di sini — semua disimpan di env Vercel
// =============================================================
async function callProxy(userMessage) {
    const response = await fetch("/api/chat", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            input_value:  userMessage,
            session_id:   CHAT_SESSION_ID,
            input_type:   "chat",
            output_type:  "chat",
        }),
    });

    if (!response.ok) {
        const errText = await response.text().catch(() => response.statusText);
        throw new Error(`HTTP ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return extractReply(data);
}

// =============================================================
//  EKSTRAK TEKS DARI RESPONS LANGFLOW
//  Mencoba beberapa path karena Langflow bisa kembalikan
//  berbagai struktur tergantung versi dan konfigurasi flow.
// =============================================================
function extractReply(data) {
    // Path 1 — paling umum di Langflow ≥ 1.0
    try {
        const t = data.outputs[0].outputs[0].results.message.text;
        if (t) return t;
    } catch (_) {}

    // Path 2 — artifacts
    try {
        const t = data.outputs[0].outputs[0].artifacts.message;
        if (t) return t;
    } catch (_) {}

    // Path 3 — messages array
    try {
        const t = data.outputs[0].outputs[0].messages[0].message;
        if (t) return t;
    } catch (_) {}

    // Path 4 — simple result string
    if (typeof data.result === "string" && data.result) return data.result;

    return "Maaf, respons dari server tidak dapat dibaca. (Format tidak dikenal)";
}

// =============================================================
//  MARKDOWN PARSER RINGAN
//  Mendukung: **bold**, *italic*, `kode`, baris kosong → paragraf
// =============================================================
function parseMarkdown(text) {
    return sanitize(text)
        // **bold**
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        // *italic*
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        // `inline code`
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        // baris baru → <br>
        .replace(/\n/g, "<br>");
}

// =============================================================
//  DOM HELPERS
// =============================================================
function addBubble(role, text, isHtml = false) {
    const container = document.getElementById("chat-messages");
    const wrap      = document.createElement("div");
    wrap.className  = `chat-bubble-wrap ${
        role === "user" ? "bubble-user-wrap" : "bubble-bot-wrap"
    }`;

    const bubble      = document.createElement("div");
    bubble.className  = `chat-bubble ${
        role === "user" ? "bubble-user" : "bubble-bot"
    }`;

    // User bubble: escape saja. Bot bubble: render Markdown.
    if (isHtml) {
        bubble.innerHTML = text;
    } else if (role === "user") {
        bubble.innerHTML = sanitize(text).replace(/\n/g, "<br>");
    } else {
        bubble.innerHTML = parseMarkdown(text);
    }

    const time      = document.createElement("div");
    time.className  = "bubble-time";
    time.textContent = getTime();

    wrap.appendChild(bubble);
    wrap.appendChild(time);
    container.appendChild(wrap);

    // Animasi fade-in ringan
    wrap.style.opacity = "0";
    wrap.style.transform = "translateY(6px)";
    requestAnimationFrame(() => {
        wrap.style.transition = "opacity .2s ease, transform .2s ease";
        wrap.style.opacity    = "1";
        wrap.style.transform  = "translateY(0)";
    });

    scrollToBottom();
}

function addTypingIndicator() {
    const container = document.getElementById("chat-messages");
    const id        = "typing-" + Date.now();
    const wrap      = document.createElement("div");
    wrap.className  = "chat-bubble-wrap bubble-bot-wrap";
    wrap.id         = id;
    wrap.innerHTML  = `
        <div class="chat-bubble bubble-bot typing-bubble">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
        </div>`;
    container.appendChild(wrap);
    scrollToBottom();
    return id;
}

function removeTypingIndicator(id) {
    document.getElementById(id)?.remove();
}

function scrollToBottom() {
    const el = document.getElementById("chat-messages");
    if (el) el.scrollTop = el.scrollHeight;
}

function setStatus(text) {
    const el = document.getElementById("chatStatus");
    if (el) el.textContent = text;
}

function getTime() {
    return new Date().toLocaleTimeString("id-ID", {
        hour:   "2-digit",
        minute: "2-digit",
    });
}

// XSS prevention — escape HTML entities
function sanitize(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

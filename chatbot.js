// ============================================================
//  ART HARIAN — Chatbot Widget
//  Terhubung ke Langflow via fetch (vanilla JS, tanpa require)
// ============================================================

const LANGFLOW_ENDPOINT =
    "http://127.0.0.1:7860/api/v1/run/2425ba8f-baaf-4402-b76a-66dfa05807ce";
const LANGFLOW_API_KEY  = "sk-pIjQSwsblBughx2WiKjqcW3-zIxutAoA0dkjrt0mod4";

// Session ID unik per kunjungan halaman
const CHAT_SESSION_ID = crypto.randomUUID();

// ============================================================
//  STATE
// ============================================================
let chatOpen      = false;
let isTyping      = false;

// ============================================================
//  INIT — jalankan setelah DOM ready
// ============================================================
document.addEventListener("DOMContentLoaded", initChatbot);

function initChatbot() {
    renderWidget();
    // Sapaan awal setelah widget siap
    setTimeout(() => addBubble("bot",
        "Halo! 👋 Saya Asisten Virtual ART Harian. Ada yang bisa saya bantu seputar layanan, ART tersedia, atau cara pemesanan?"
    ), 600);
}

// ============================================================
//  RENDER HTML WIDGET
// ============================================================
function renderWidget() {
    const wrapper = document.createElement("div");
    wrapper.id = "chatbot-wrapper";
    wrapper.innerHTML = `
        <!-- Tombol buka/tutup -->
        <button id="chat-fab" onclick="toggleChat()" aria-label="Buka Chatbot">
            <span id="chat-fab-icon">💬</span>
            <span id="chat-unread-dot" class="unread-dot hidden"></span>
        </button>

        <!-- Panel chat -->
        <div id="chat-panel" class="chat-panel chat-hidden" role="dialog" aria-label="Chat Asisten ART Harian">
            <!-- Header -->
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

            <!-- Pesan -->
            <div id="chat-messages" class="chat-messages"></div>

            <!-- Input area -->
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

// ============================================================
//  TOGGLE PANEL
// ============================================================
function toggleChat() {
    chatOpen = !chatOpen;
    const panel  = document.getElementById("chat-panel");
    const fabIcon = document.getElementById("chat-fab-icon");
    const dot    = document.getElementById("chat-unread-dot");

    if (chatOpen) {
        panel.classList.remove("chat-hidden");
        panel.classList.add("chat-visible");
        fabIcon.textContent = "✕";
        dot.classList.add("hidden");
        // Fokus ke input
        setTimeout(() => document.getElementById("chat-input")?.focus(), 300);
    } else {
        panel.classList.remove("chat-visible");
        panel.classList.add("chat-hidden");
        fabIcon.textContent = "💬";
    }
}

// ============================================================
//  KIRIM PESAN
// ============================================================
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

    input.value = "";
    input.disabled = true;
    document.getElementById("chat-send-btn").disabled = true;

    // Tampilkan bubble user
    addBubble("user", text);

    // Tampilkan indikator mengetik
    const typingId = addTypingIndicator();
    isTyping = true;
    setStatus("⏳ Mengetik...");

    try {
        const reply = await callLangflow(text);
        removeTypingIndicator(typingId);
        addBubble("bot", reply);
    } catch (err) {
        removeTypingIndicator(typingId);
        const errMsg = err.message.includes("Failed to fetch")
            ? "Maaf, tidak dapat terhubung ke server. Pastikan Langflow sedang berjalan di <code>localhost:7860</code>."
            : "Maaf, terjadi kesalahan: " + sanitize(err.message);
        addBubble("bot", errMsg, true);
        console.error("[Chatbot] Error:", err);
    } finally {
        isTyping = false;
        input.disabled = false;
        document.getElementById("chat-send-btn").disabled = false;
        input.focus();
        setStatus("🟢 Online");

        // Kalau panel tertutup, tampilkan notif dot
        if (!chatOpen) {
            document.getElementById("chat-unread-dot").classList.remove("hidden");
        }
    }
}

// ============================================================
//  CALL LANGFLOW API
// ============================================================
async function callLangflow(userMessage) {
    const body = {
        output_type: "chat",
        input_type:  "chat",
        session_id:  CHAT_SESSION_ID,
        input_value: userMessage
    };

    const response = await fetch(LANGFLOW_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-api-key":    LANGFLOW_API_KEY
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errText = await response.text().catch(() => response.statusText);
        throw new Error(`HTTP ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return extractReply(data);
}

// ============================================================
//  EKSTRAK TEKS DARI RESPONS LANGFLOW
//  Langflow bisa mengembalikan berbagai struktur — coba semua path
// ============================================================
function extractReply(data) {
    // Path 1: outputs[0].outputs[0].results.message.text  (paling umum)
    try {
        const text = data.outputs[0].outputs[0].results.message.text;
        if (text) return text;
    } catch (_) {}

    // Path 2: outputs[0].outputs[0].artifacts.message
    try {
        const text = data.outputs[0].outputs[0].artifacts.message;
        if (text) return text;
    } catch (_) {}

    // Path 3: outputs[0].outputs[0].messages[0].message
    try {
        const text = data.outputs[0].outputs[0].messages[0].message;
        if (text) return text;
    } catch (_) {}

    // Path 4: result (simple string response)
    if (typeof data.result === "string" && data.result) return data.result;

    // Fallback: tampilkan raw JSON kecil
    return "Maaf, respons dari server tidak dapat dibaca. (Format tidak dikenal)";
}

// ============================================================
//  DOM HELPERS
// ============================================================
function addBubble(role, text, isHtml = false) {
    const container = document.getElementById("chat-messages");
    const wrap      = document.createElement("div");
    wrap.className  = `chat-bubble-wrap ${role === "user" ? "bubble-user-wrap" : "bubble-bot-wrap"}`;

    const bubble    = document.createElement("div");
    bubble.className = `chat-bubble ${role === "user" ? "bubble-user" : "bubble-bot"}`;

    if (isHtml) {
        bubble.innerHTML = text;
    } else {
        // Render newline sebagai <br>, tapi escape HTML lainnya
        bubble.innerHTML = sanitize(text).replace(/\n/g, "<br>");
    }

    const time      = document.createElement("div");
    time.className  = "bubble-time";
    time.textContent = getTime();

    wrap.appendChild(bubble);
    wrap.appendChild(time);
    container.appendChild(wrap);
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
            <span class="dot"></span><span class="dot"></span><span class="dot"></span>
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
    return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

// Mencegah XSS — escape karakter HTML berbahaya
function sanitize(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// =============================================================
//  Vercel Serverless Function  —  /api/chat
//
//  PENTING: Gunakan module.exports (CommonJS), BUKAN export default.
//  package.json tidak boleh mengandung "type": "module".
//  Vercel Node.js runtime menjalankan serverless functions sebagai CJS.
// =============================================================

module.exports = async function handler(req, res) {

    // ── CORS headers (diperlukan saat frontend & API berada di origin berbeda) ──
    res.setHeader("Access-Control-Allow-Origin",  "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    // Preflight OPTIONS — browser kirim ini sebelum POST cross-origin
    if (req.method === "OPTIONS") {
        return res.status(204).end();
    }

    // Hanya terima POST
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    // ── Baca env vars ──
    const langflowUrl = process.env.LANGFLOW_URL;
    const apiKey      = process.env.LANGFLOW_API_KEY;

    if (!langflowUrl) {
        console.error("[/api/chat] LANGFLOW_URL is not set");
        return res.status(500).json({
            error: "Server misconfigured: LANGFLOW_URL not set"
        });
    }

    // ── Validasi body ──
    const body = req.body || {};
    const { input_value, session_id, input_type, output_type } = body;

    if (!input_value || typeof input_value !== "string" || !input_value.trim()) {
        return res.status(400).json({ error: "input_value is required" });
    }

    // ── Payload ke Langflow ──
    const payload = {
        input_value:  input_value.trim(),
        session_id:   session_id  || "default-session",
        input_type:   input_type  || "chat",
        output_type:  output_type || "chat",
    };

    // ── Headers ke Langflow ──
    const upstreamHeaders = {
        "Content-Type":               "application/json",
        "ngrok-skip-browser-warning": "true",
    };
    // Hanya tambahkan x-api-key kalau nilainya ada
    if (apiKey) {
        upstreamHeaders["x-api-key"] = apiKey;
    }

    // ── Forward ke Langflow ──
    try {
        const upstream = await fetch(langflowUrl, {
            method:  "POST",
            headers: upstreamHeaders,
            body:    JSON.stringify(payload),
        });

        // Coba parse sebagai JSON; kalau gagal kembalikan sebagai teks
        const contentType = upstream.headers.get("content-type") || "";
        let data;
        if (contentType.includes("application/json")) {
            data = await upstream.json();
        } else {
            const text = await upstream.text();
            // Bungkus teks mentah agar frontend tetap dapat JSON
            data = { raw: text };
        }

        return res.status(upstream.status).json(data);

    } catch (err) {
        console.error("[/api/chat] upstream fetch error:", err.message);
        return res.status(502).json({
            error:   "Failed to reach Langflow upstream",
            message: err.message,
        });
    }
};

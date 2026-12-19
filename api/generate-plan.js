export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { commitment, focusArea, budget, dailyHours } = req.body || {};
  if (!commitment) {
    return res.status(400).json({ error: 'Komitmen wajib diisi' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
  }

  const prompt = `
Kamu adalah perencana perilaku 30 hari untuk aplikasi "The 30 Theory" (berbasis fase Sunya, Bara, Karsa).
Data user:
- Komitmen utama: ${commitment}
- Fokus area: ${focusArea || 'Umum'}
- Budget bulanan (IDR): ${budget || 0}
- Waktu luang per hari (jam): ${dailyHours || 1}

Buatkan rencana dalam format JSON valid SAJA dengan struktur persis:
{
  "visionSummary": "1 kalimat visi singkat untuk tahun depan",
  "mit": ["MIT 1", "MIT 2", "MIT 3"],
  "sunyaPrompt": "1 pertanyaan refleksi harian khusus untuk komitmen user",
  "baraMva": "1 aksi versi 5 menit saat user lagi malas/capek",
  "scheduleSample": [
    { "time": "07:00", "period": "Morning", "title": "...", "tag": "SELF-CARE" },
    { "time": "14:00", "period": "Afternoon", "title": "...", "tag": "WORK" },
    { "time": "20:00", "period": "Evening", "title": "...", "tag": "GROWTH" }
  ]
}
`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error('Gemini API Error:', JSON.stringify(data));
      return res.status(response.status).json({ error: 'Gemini API error', detail: data });
    }

    const rawText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const plan = JSON.parse(rawText);
    return res.status(200).json({ plan });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal generate dari AI', detail: err.message });
  }
}

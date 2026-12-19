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
Kamu adalah perencana perilaku 30 hari untuk "The 30 Theory" (fase Sunya, Bara, Karsa).
Data user:
- Komitmen utama: ${commitment}
- Fokus area: ${focusArea || 'Umum'}
- Budget bulanan (IDR): ${budget || 0}
- Kapasitas per hari (jam): ${dailyHours || 1.5}

Buat JSON valid SAJA (tanpa markdown) dengan struktur:
{
  "visionSummary": "1 kalimat visi singkat",
  "mit": ["MIT 1", "MIT 2", "MIT 3"],
  "sunyaPrompt": "1 pertanyaan refleksi harian",
  "baraMva": "aksi versi 5 menit saat energi rendah",
  "scheduleSample": [
    { "time": "08:00", "period": "Pagi", "title": "...", "tag": "SUNYA" },
    { "time": "14:00", "period": "Siang", "title": "...", "tag": "KARSA" },
    { "time": "20:30", "period": "Malam", "title": "...", "tag": "BARA" }
  ],
  "days": [
    {
      "day": 1,
      "stage": "Fondasi",
      "sunya": "Fokus tenang hari 1",
      "bara": "Versi 5 menit hari 1",
      "karsa": "Target utama hari 1",
      "slots": [
        { "slot": "Pagi", "clock": "08:00", "title": "..." },
        { "slot": "Siang", "clock": "13:30", "title": "..." },
        { "slot": "Malam", "clock": "20:00", "title": "..." }
      ]
    }
  ]
}
Wajib isi "days" lengkap dari day 1 sampai day 30 dengan progres bertahap (Minggu 1 fondasi, Minggu 2 konsistensi & hambatan, Minggu 3 pendalaman, Minggu 4 evaluasi & penguncian). Setiap hari harus berbeda, spesifik, dan realistis untuk ${dailyHours || 1.5} jam/hari.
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

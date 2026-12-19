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

Buat JSON valid SAJA (tanpa markdown) dengan struktur persis:
{
  "visionSummary": "1 kalimat visi singkat",
  "mit": ["MIT 1", "MIT 2", "MIT 3"],
  "sunyaPrompt": "1 pertanyaan refleksi harian",
  "baraMva": "aksi versi 5 menit saat energi rendah",
  "days": [
    {
      "day": 1,
      "stage": "Fondasi",
      "sunya": "Fokus tenang hari 1",
      "bara": "Versi 5 menit hari 1",
      "karsa": "Target utama hari 1",
      "slots": [
        { "period": "Morning", "clock": "07:00", "tag": "SELF-CARE", "title": "Aktivitas mikro konkret 1...", "minText": "Versi 2 menit..." },
        { "period": "Morning", "clock": "08:30", "tag": "STUDY", "title": "Aktivitas mikro konkret 2...", "minText": "Versi 5 menit..." },
        { "period": "Afternoon", "clock": "13:30", "tag": "WORK", "title": "Aktivitas mikro konkret 3...", "minText": "Versi 5 menit..." },
        { "period": "Afternoon", "clock": "16:00", "tag": "WORK", "title": "Aktivitas mikro konkret 4...", "minText": "Versi 5 menit..." },
        { "period": "Evening", "clock": "20:30", "tag": "SELF-CARE", "title": "Aktivitas mikro konkret 5...", "minText": "Versi 2 menit..." }
      ]
    }
  ]
}

ATURAN WAJIB:
1. Isi "days" lengkap dari day 1 sampai day 30 dengan progres bertahap:
   - Day 1-7: Fondasi
   - Day 8-15: Gesekan (Bara)
   - Day 16-23: Pendalaman
   - Day 24-30: Konsolidasi & Penguncian
2. Setiap hari WAJIB punya tepat 5 item di "slots" (2 Morning, 2 Afternoon, 1 Evening).
3. Setiap "title" harus aktivitas terkecil yang langsung bisa dikerjakan (contoh: "Buka 1 PDF silabus & catat 3 kata kunci", BUKAN "Belajar IELTS").
4. Setiap hari harus berbeda dan spesifik sesuai "${commitment}".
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

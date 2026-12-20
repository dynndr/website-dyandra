export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { sentence, pressure } = req.body || {};
  const cleanSentence = String(sentence || '').trim();
  if (!cleanSentence) {
    return res.status(400).json({ error: 'Kalimat wajib diisi' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
  }

  const tone = pressure || 'padat';
  const prompt = `
Kamu adalah pemikir reflektif untuk "The Three Theory" (Sunya, Bara, Karsa).
Kalimat user: "${cleanSentence}"
Kadar tekanan: ${tone}

Uraikan kalimat tersebut ke dalam tiga lensa dalam bahasa Indonesia yang halus, lugas, dewasa, tidak menye-menye, dan TIDAK memakai frasa template seperti "Saat kamu menghadapi...".
Kembalikan JSON valid SAJA (tanpa markdown):
{
  "Sunya": {
    "question": "1 pertanyaan tajam untuk menarik jarak",
    "body": "2-3 kalimat pembacaan tenang & objektif",
    "action": "1 aksi mikro konkret"
  },
  "Bara": {
    "question": "1 pertanyaan tentang gesekan/daya tahan",
    "body": "2-3 kalimat pembacaan realistis saat teruji",
    "action": "1 aksi mikro konkret"
  },
  "Karsa": {
    "question": "1 pertanyaan tentang keputusan sadar",
    "body": "2-3 kalimat pembacaan terarah & terukur",
    "action": "1 aksi mikro konkret"
  }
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
      return res.status(response.status).json({ error: 'Gemini API error', detail: data });
    }

    const rawText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '')
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();

    const lenses = JSON.parse(rawText);
    return res.status(200).json({ lenses });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal memproses tiga lensa', detail: err.message });
  }
}

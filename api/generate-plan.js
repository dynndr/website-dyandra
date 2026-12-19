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

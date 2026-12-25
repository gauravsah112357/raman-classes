export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.raman || '').trim();
  if (!apiKey) {
    return res.status(500).json({ reply: 'API key Vercel me set nahi hui hai (raman).' });
  }

  try {
    const { question, classLevel, subject } = req.body || {};
    const prompt = `Tum "AI Sir" ho — Raman Classes ke ek warm, patient aur expert Indian coaching teacher.
Student Class: ${classLevel || 'Class 10'}
Subject: ${subject || 'General'}
Language rule: Student jis language me puchhe (Hindi, Hinglish ya English), usi me reply do.
Format: Step-by-step simple explanation do, formula bold karo, aur end me 1 short exam tip ya practice sawal do.

Student ka sawal: ${question}`;

    // Automatically find available Gemini models for this API key
    const listResp = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models',
      { headers: { 'x-goog-api-key': apiKey } }
    );
    const listData = await listResp.json();
    if (!listResp.ok || !Array.isArray(listData.models)) {
      return res.status(200).json({
        reply: `Key Error: ${listData?.error?.message || 'HTTP ' + listResp.status}`
      });
    }

    const usable = listData.models.filter(
      (m) =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        m.name.includes('gemini')
    );

    const flashFirst = [
      ...usable.filter((m) => m.name.includes('flash')),
      ...usable.filter((m) => !m.name.includes('flash'))
    ];

    let lastError = 'No Gemini model found for this key.';
    for (const m of flashFirst.slice(0, 4)) {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${m.name}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );
      const data = await r.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (reply) {
        return res.status(200).json({ reply });
      }
      lastError = `${m.name}: ${data?.error?.message || 'HTTP ' + r.status}`;
    }

    return res.status(200).json({ reply: `Error: ${lastError}` });
  } catch (err) {
    return res.status(500).json({ reply: `Network error: ${err.message}` });
  }
}

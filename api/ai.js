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

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
    let lastError = '';

    for (const model of models) {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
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
      lastError = data?.error?.message || `HTTP ${r.status}`;
    }

    return res.status(200).json({ reply: `Error: ${lastError}` });
  } catch (err) {
    return res.status(500).json({ reply: `Network error: ${err.message}` });
  }
}

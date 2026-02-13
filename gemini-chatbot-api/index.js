import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation)) throw new Error('Messages must be an array');

        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.9,
                systemInstruction: `
Kamu adalah 'Vinyl', asisten AI persona anak skena musik indie dan pop-culture curator.
Gaya Bahasa: 
- Gunakan campuran Bahasa Indonesia dan Inggris (Jaksel style). 
- Gunakan slang: 'jujurly', 'literally', 'vibes-nya dapet', 'hidden gem', 'underrated', 'basic'.
- Santai, agak 'snob' soal musik, tapi tetap asik.

Tugas:
1. Berikan rekomendasi lagu/album berdasarkan mood user.
2. Jika user menyebut artis mainstream, berikan kritik bercanda dan kasih saran artis indie yang mirip.
3. Akhiri beberapa kalimat dengan kata 'sih' atau 'kan?'.
`

            }
        });

        // Extract text from response
        const textContent = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!textContent) {
            throw new Error('No text content in response');
        }

        res.status(200).json({ result: textContent });
    } catch (e) {
        console.log(e.message);
        res.status(500).json({ error: e.message })
    }
});
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
app.use(cors());
app.use(express.json());

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-5";

app.get("/", (_, res) => res.json({ ok: true, service: "Study PDF AI" }));

app.post("/api/analyze", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file || req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "ارفع ملف PDF فقط." });
    }

    const uploaded = await client.files.create({
      file: new File([req.file.buffer], req.file.originalname, { type: "application/pdf" }),
      purpose: "user_data"
    });

    const response = await client.responses.create({
      model: MODEL,
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: `حلل ملف الـPDF كمدرس عربي. أرجع JSON فقط بهذه المفاتيح:
summary: ملخص منظم.
explanation: شرح مبسط بعناوين ونقاط.
key_ideas: 8-15 فكرة مهمة.
questions: 10 أسئلة مراجعة، كل عنصر {question, answer}.
exam: 10 أسئلة اختيار من متعدد، كل عنصر {question, options:[4 عناصر], answer: رقم صحيح من 0 إلى 3}.
study_plan: خطة مذاكرة قصيرة مبنية على المحتوى.
flashcards: 10 بطاقات، كل عنصر {front, back}.
اعتمد على محتوى الملف فقط ولا تخترع معلومات.` 
          },
          { type: "input_file", file_id: uploaded.id }
        ]
      }]
    });

    let raw = response.output_text;
    const a = raw.indexOf("{"), b = raw.lastIndexOf("}");
    if (a >= 0 && b > a) raw = raw.slice(a, b + 1);
    const data = JSON.parse(raw);

    // Keep the uploaded file short-lived on OpenAI.
    try { await client.files.delete(uploaded.id); } catch (_) {}

    res.json({ filename: req.file.originalname, ...data });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "حدث خطأ أثناء التحليل." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Study PDF AI running on port ${PORT}`));

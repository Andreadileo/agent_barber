import express from "express";
import { db } from "./db.js";

const app = express();
app.use(express.json());

// porta pronta per cloud
const PORT = process.env.PORT || 3000;

// helper: oggi (YYYY-MM-DD)
function today() {
  return new Date().toISOString().slice(0, 10);
}

app.post("/webhook", (req, res) => {
  const text = (req.body.message || "")
    .toLowerCase()
    .trim()
    .replace(".", ":");

  // 1) parsing orario
  const regex = /\b([01]?\d|2[0-3])(?::([0-5]\d))?\b/;
  const match = text.match(regex);

  if (!match) {
    return res.json({
      reply: "Dimmi l’orario preciso 😊 Es: 18 oppure 18:00",
    });
  }

  const hour = parseInt(match[1], 10);
  const minute = match[2] ? parseInt(match[2], 10) : 0;

  // 2) regole business
  if (minute !== 0) {
    return res.json({
      reply: `Prenotiamo solo a inizio ora 😊 Va bene alle ${hour}:00 o alle ${hour + 1}:00?`,
    });
  }

  if (hour < 10 || hour >= 24) {
    return res.json({
      reply: "Lavoriamo dalle 10:00 alle 00:00 👍 Dimmi un orario in questa fascia",
    });
  }

  const date = today();

  // 3) controllo slot occupato
  const existing = db
    .prepare("SELECT 1 FROM bookings WHERE date = ? AND hour = ?")
    .get(date, hour);

  if (existing) {
    return res.json({
      reply: `A quell’ora no 😕 Posso alle ${hour - 1}:00 oppure alle ${hour + 1}:00. Va bene?`,
    });
  }

  // 4) inserimento (persistente)
  try {
    db.prepare(
      "INSERT INTO bookings (date, hour, created_at) VALUES (?, ?, ?)"
    ).run(date, hour, new Date().toISOString());
  } catch (e) {
    // fallback (indice unico)
    return res.json({
      reply: `A quell’ora no 😕 Posso alle ${hour - 1}:00 oppure alle ${hour + 1}:00. Va bene?`,
    });
  }

  // 5) conferma
  return res.json({
    reply: `Perfetto ✂️ appuntamento confermato alle ${hour}:00`,
  });
});

app.listen(PORT, () => {
  console.log(`✅ Bot barbiere attivo su http://localhost:${PORT}/webhook`);
});
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

function text(v) {
  return typeof v === "string" ? v.trim() : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const query = text(req.body?.query);
  const city = text(req.body?.city);
  if (query.length < 3) return res.status(400).json({ error: "Опишіть потребу детальніше." });

  const url = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!url || !serviceKey) return res.status(500).json({ error: "Supabase ще не підключено." });
  if (!openaiKey) return res.status(500).json({ error: "OpenAI ще не підключено." });

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id,slug,name,city,headline,can_help,can_share,needs")
    .eq("is_public", true)
    .limit(80);

  if (error) return res.status(500).json({ error: error.message });

  const compactProfiles = (profiles || []).map((p, i) => ({
    ref: i + 1,
    slug: p.slug,
    name: p.name,
    city: p.city,
    headline: p.headline,
    can_help: p.can_help,
    can_share: p.can_share,
    needs: p.needs
  }));

  const client = new OpenAI({ apiKey: openaiKey });
  const prompt = `
Ти — Atlas Brain, координатор можливостей. Твоя мета — не видавати список оголошень,
а сформувати практичний шлях до вирішення ситуації користувача.

Запит: ${query}
Місто/локація: ${city || "не вказано"}

Доступні паспорти:
${JSON.stringify(compactProfiles)}

Поверни ТІЛЬКИ валідний JSON без markdown:
{
  "understanding": "коротко, що потрібно користувачу",
  "solution_title": "назва рішення",
  "steps": [
    {"title":"крок","description":"що робити","profile_refs":[1,2]}
  ],
  "matched_profile_refs":[1,2],
  "missing_links":["чого бракує"],
  "next_action":"одна конкретна наступна дія",
  "safety_note":"лише коли ситуація медична/аварійна/небезпечна, інакше порожній рядок"
}

Не вигадуй людей чи ресурси. Посилайся лише на profile_refs із наданого списку.
Якщо паспортів недостатньо — чесно покажи відсутні ланки.
`;

  try {
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: prompt
    });

    const raw = response.output_text || "";
    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("ШІ повернув відповідь у невірному форматі.");
      result = JSON.parse(match[0]);
    }

    const refs = new Set([
      ...(result.matched_profile_refs || []),
      ...((result.steps || []).flatMap(s => s.profile_refs || []))
    ]);
    result.profiles = compactProfiles.filter(p => refs.has(p.ref));

    await supabase.from("requests").insert({
      query,
      city: city || null,
      result
    });

    return res.status(200).json(result);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Atlas Brain не зміг сформувати рішення. " + e.message });
  }
}

type ChatMessage = { role: "user" | "assistant"; content: string };

export default async function handler(req: any, res: any) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  const apiKey = (globalThis as any).process?.env?.GROQ_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "Le moteur IA n'est pas encore configuré. Ajoute GROQ_API_KEY dans les variables d'environnement de Vercel." });
    return;
  }

  const messages = req.body?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) {
    res.status(400).json({ error: "Conversation invalide." });
    return;
  }

  const safeMessages: ChatMessage[] = messages
    .filter((message: any) =>
      (message?.role === "user" || message?.role === "assistant") &&
      typeof message?.content === "string"
    )
    .map((message: any) => ({
      role: message.role,
      content: message.content.slice(0, 12000),
    }));

  if (safeMessages.length === 0 || safeMessages[safeMessages.length - 1].role !== "user") {
    res.status(400).json({ error: "Aucun message utilisateur valide." });
    return;
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [
          {
            role: "system",
            content: "Tu es Prime AI, un assistant intelligent, utile, honnête et chaleureux. Réponds en français par défaut, sauf si l'utilisateur demande une autre langue. Donne des réponses claires, exactes et structurées. Si tu ne sais pas, dis-le. N'invente jamais de faits, de sources ou de capacités.",
          },
          ...safeMessages,
        ],
        temperature: 0.7,
        max_completion_tokens: 2048,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const status = response.status === 429 ? 429 : 502;
      res.status(status).json({
        error: response.status === 429
          ? "La limite gratuite du moteur IA est temporairement atteinte. Réessaie un peu plus tard."
          : "Le moteur IA n'a pas pu répondre. Réessaie dans un instant.",
      });
      return;
    }

    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      res.status(502).json({ error: "Le moteur IA a renvoyé une réponse vide." });
      return;
    }

    res.status(200).json({ answer: answer.trim() });
  } catch {
    res.status(500).json({ error: "Impossible de joindre le moteur IA pour le moment." });
  }
}

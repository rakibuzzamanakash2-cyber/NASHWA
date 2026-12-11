import { NextRequest, NextResponse } from "next/server";
import { getIp, takeRequest } from "@/lib/rateLimit";
import { siteUrl } from "@/lib/siteUrl";

// Has a Bangla match in server-text.ts
const AI_OFF = "Nashwa AI is offline right now. Please try again later.";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!takeRequest(`ai:${getIp(req)}`, 10, 1)) {
      return NextResponse.json(
        { reply: "You're sending messages too quickly. Please wait a minute." },
        { status: 429 },
      );
    }

    // Keep only recent, short chat messages. Anything else is dropped, so
    // nobody can replace our instructions or send very long requests.
    const messages = (Array.isArray(body.messages) ? body.messages : [])
      .filter(
        (m: { role?: unknown; content?: unknown }) =>
          (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string",
      )
      .slice(-10)
      .map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content.slice(0, 1000),
      }));
    if (messages.length === 0) {
      return NextResponse.json({ reply: "Please type a message." }, { status: 400 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL || "liquid/lfm-2.5-1.2b-instruct:free";
    const apiUrl = process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1/chat/completions";

    if (!apiKey) {
      return NextResponse.json({ reply: AI_OFF }, { status: 503 });
    }

    const systemPrompt = {
      role: "system",
      content: `You are Nashwa AI, a helpful assistant for the Nashwa student entrepreneur marketplace in Bangladesh. 
You help users find products, shops, and information about the platform. 
You speak in a friendly, concise manner. 
When asked about products or shops, suggest they use the search bar or explore the homepage.
Keep responses under 100 words.`,
    };

    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": siteUrl("/").toString(),
        "X-Title": "Nashwa Marketplace",
      },
      body: JSON.stringify({
        model,
        messages: [systemPrompt, ...messages],
        max_tokens: 200,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("OpenRouter error:", err);
      return NextResponse.json({ reply: "I'm having trouble right now. Please try again later." });
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || "I couldn't generate a response.";
    return NextResponse.json({ reply });
  } catch (err) {
    console.error("AI chat error:", err);
    return NextResponse.json({ reply: "Something went wrong. Please try again." });
  }
}

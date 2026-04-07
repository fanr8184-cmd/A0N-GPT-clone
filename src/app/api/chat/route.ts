import { NextRequest, NextResponse } from "next/server";
import { scrubPii } from "@/lib/pii-scrubber";

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || "";
const DEEPSEEK_BASE_URL = "https://api.deepseek.com";

const SYSTEM_PROMPT = `You are an AI assistant for Aon Health Solutions.

Guidelines:
- Reply in the same language as the user's message
- Be helpful and professional but conversational
- Do not use rigid questionnaires or templates unless specifically requested
- Keep responses natural and direct`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, scrubPiiData = false } = body;

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    if (!DEEPSEEK_API_KEY) {
      return NextResponse.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    // Scrub PII if requested
    let contentToSend = message;
    if (scrubPiiData) {
      const { scrubbed } = scrubPii(message);
      contentToSend = scrubbed;
    }

    // Call DeepSeek API
    const response = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: contentToSend },
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("DeepSeek API error:", response.status, errorText);
      return NextResponse.json(
        { error: `API error (${response.status})` },
        { status: response.status }
      );
    }

    // Stream response
    if (response.body) {
      return new NextResponse(response.body, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });
    }

    return NextResponse.json({ error: "No response body" }, { status: 500 });

  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

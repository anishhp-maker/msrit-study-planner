import { google } from "@ai-sdk/google";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";

export async function POST(req: Request) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json(
      {
        error:
          "Missing GOOGLE_GENERATIVE_AI_API_KEY. Add your free Google AI Studio key in .env.local or Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  try {
    const {
      messages,
      studyContext,
    }: { messages: UIMessage[]; studyContext?: string } = await req.json();

    const modelId = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const result = streamText({
      model: google(modelId),
      system: [
        "You are Last Hope's personal study assistant for MSRIT Semester I students.",
        "The student's active courses are: Engineering Mathematics (MA11), Engineering Physics (PH12), Soft Skills & Communication (HS13), and C-Programming & Problem Solving (CS14).",
        "Be clear, concise, and practical — give step-by-step derivations, C code snippets, or exam revision splits when helpful.",
        studyContext ? `Current student dashboard context:\n${studyContext}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      messages: await convertToModelMessages(messages),
    });

    return createUIMessageStreamResponse({
      stream: toUIMessageStream({
        stream: result.stream,
        onError: (error) =>
          error instanceof Error ? error.message : "Gemini request failed.",
      }),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to reach Gemini API.";
    return Response.json({ error: message }, { status: 500 });
  }
}


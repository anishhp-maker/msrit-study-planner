"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Loader2, Send } from "lucide-react";

const QUICK_PROMPTS = ["2-hour CIE plan", "Pointers vs arrays", "Quantum & laser tip"];

interface AICompanionCardProps {
  studyContext?: string;
}

export function AICompanionCard({ studyContext }: AICompanionCardProps) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: studyContext ? { studyContext } : undefined,
    }),
  });

  const isBusy = status === "submitted" || status === "streaming";

  const handleSend = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isBusy) return;
    sendMessage({ text: trimmed });
    setInput("");
  };

  return (
    <section className="apple-card flex flex-col p-[22px]">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Study Assistant
        </h2>
        <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">
          Gemini API
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={isBusy}
            onClick={() => handleSend(p)}
            className="rounded-full bg-[#f2f2f4] px-2.5 py-1 text-[11.5px] font-medium text-[#6e6e73] transition active:scale-95 hover:bg-black/10 hover:text-[#1d1d1f] disabled:opacity-50 dark:bg-[#2c2c2e] dark:text-[#a1a1a6] dark:hover:bg-white/15 dark:hover:text-white"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="my-3 flex max-h-52 flex-col gap-2 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <div className="max-w-[85%] self-start rounded-2xl rounded-bl-[5px] bg-[#f2f2f4] px-3 py-2 text-[13px] leading-snug text-[#1d1d1f] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]">
            Ask for a 2-hour revision split, C pointer vs array tips, or Maths &amp; Physics CIE formulas.
          </div>
        )}

        {messages.map((m) => {
          const textContent = m.parts
            .filter((part): part is { type: "text"; text: string } => part.type === "text")
            .map((part) => part.text)
            .join("");

          if (!textContent) return null;

          return (
            <div
              key={m.id}
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[13px] leading-snug ${
                m.role === "user"
                  ? "self-end rounded-br-[5px] bg-[#0071e3] text-white"
                  : "self-start rounded-bl-[5px] bg-[#f2f2f4] text-[#1d1d1f] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
              }`}
            >
              {textContent}
            </div>
          );
        })}

        {status === "submitted" && (
          <div className="inline-flex items-center gap-1.5 self-start rounded-2xl rounded-bl-[5px] bg-[#f2f2f4] px-3 py-2 text-[12.5px] text-[#6e6e73] dark:bg-[#2c2c2e] dark:text-[#a1a1a6]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Thinking…
          </div>
        )}

        {error && (
          <div className="self-start rounded-xl border border-[#ff3b30]/25 bg-[#ff3b30]/10 px-3 py-2 text-[12px] leading-snug text-[#d70015] dark:text-[#ff453a]">
            {error.message || "Could not reach Gemini API. Check GOOGLE_GENERATIVE_AI_API_KEY in .env.local or Vercel Env Vars."}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="mt-auto flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isBusy}
          placeholder="Ask about Maths, Physics, Soft Skills, C…"
          className="flex-1 rounded-[10px] bg-[#f2f2f4] px-3 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#8e8e93] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/35 disabled:opacity-60 dark:bg-[#2c2c2e] dark:text-white"
        />
        <button
          type="submit"
          disabled={isBusy || !input.trim()}
          aria-label="Send"
          className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0071e3] text-white transition active:scale-95 hover:opacity-90 disabled:opacity-45"
        >
          {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        </button>
      </form>
    </section>
  );
}

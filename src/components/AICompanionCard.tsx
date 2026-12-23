"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import type { ChatMessage } from "@/types";

const QUICK_PROMPTS = ["2-hour CIE plan", "Pointers vs arrays", "Quantum & laser tip"];

function generateReply(input: string): string {
  const q = input.toLowerCase();
  if (q.includes("pointer") || q.includes("c ") || q.includes("malloc") || q.includes("array")) {
    return "In C, an array name decays to a constant pointer to its first element, whereas a pointer variable can be reassigned and allocated dynamically on the heap with malloc/calloc.";
  }
  if (q.includes("physics") || q.includes("quantum") || q.includes("laser") || q.includes("schrodinger")) {
    return "For Physics CIE: focus on population inversion conditions for lasers, Numerical Aperture = sqrt(n1^2 - n2^2), and boundary conditions of the 1D infinite potential well.";
  }
  if (q.includes("math") || q.includes("jacobian") || q.includes("eigen") || q.includes("polar")) {
    return "Verify Jacobians using J * J' = 1, check Euler's theorem degree n before differentiating, and remember trace(A) equals the sum of eigenvalues.";
  }
  if (q.includes("soft") || q.includes("presentation") || q.includes("email") || q.includes("communication")) {
    return "Keep technical communication structured: state your main point first, support it with one concrete example, and end with a clear takeaway or next action.";
  }
  if (q.includes("plan") || q.includes("cie") || q.includes("revision")) {
    return "2-hour block: 35 min recall on Maths/Physics derivations, 10 min break, 45 min C-programming pointer drills, 20 min quiz practice, 10 min review.";
  }
  return "Focus on your lowest-completion module in Syllabus (Maths, Physics, Soft Skills, or C-Programming), then test yourself with a short drill in Tests.";
}

export function AICompanionCard() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m0",
      role: "assistant",
      content: "Ask for a 2-hour revision split, C pointer vs array tips, or Maths & Physics CIE formulas.",
      timestamp: "Now",
    },
  ]);
  const [input, setInput] = useState("");

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content: trimmed, timestamp: now },
      { id: `a-${Date.now() + 1}`, role: "assistant", content: generateReply(trimmed), timestamp: now },
    ]);
    setInput("");
  };

  return (
    <section className="apple-card flex flex-col p-[22px]">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold tracking-subhead-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
          Study Assistant
        </h2>
        <span className="text-xs font-medium text-apple-subtle-light dark:text-apple-subtle-dark">Offline guide</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendMessage(p)}
            className="rounded-full bg-[#f2f2f4] px-2.5 py-1 text-[11.5px] font-medium text-[#6e6e73] transition active:scale-95 hover:bg-black/10 hover:text-[#1d1d1f] dark:bg-[#2c2c2e] dark:text-[#a1a1a6] dark:hover:bg-white/15 dark:hover:text-white"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="my-3 flex max-h-52 flex-col gap-2 overflow-y-auto pr-1">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-snug ${
              m.role === "user"
                ? "self-end rounded-br-[5px] bg-[#0071e3] text-white"
                : "self-start rounded-bl-[5px] bg-[#f2f2f4] text-[#1d1d1f] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]"
            }`}
          >
            {m.content}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="mt-auto flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Maths, Physics, Soft Skills, C…"
          className="flex-1 rounded-[10px] bg-[#f2f2f4] px-3 py-2 text-[13px] text-[#1d1d1f] placeholder:text-[#8e8e93] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/35 dark:bg-[#2c2c2e] dark:text-white"
        />
        <button
          type="submit"
          aria-label="Send"
          className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0071e3] text-white transition active:scale-95 hover:opacity-90"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </section>
  );
}

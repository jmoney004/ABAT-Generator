"use client";

import { useState, useRef, useEffect } from "react";
import type { ChatState } from "./DesignWorkspace";

interface ChatPanelProps {
  chat: ChatState;
  onSend: (message: string) => void;
  isApiConfigured: boolean | null;
}

export default function ChatPanel({ chat, onSend, isApiConfigured }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || chat.isLoading) return;
    setInput("");
    onSend(trimmed);
  };

  if (isApiConfigured === false) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <svg className="h-8 w-8 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
        </svg>
        <p className="mt-3 text-xs font-medium text-gray-500">AI Chat unavailable</p>
        <p className="mt-1 text-[11px] text-gray-400">
          Add <code className="rounded bg-gray-100 px-1">GEMINI_API_KEY</code> to{" "}
          <code className="rounded bg-gray-100 px-1">.env.local</code>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Messages */}
      <div className="max-h-80 flex-1 space-y-3 overflow-y-auto">
        {chat.messages.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-xs font-medium text-gray-500">
              Ask the AI to refine your design
            </p>
            <div className="mt-3 space-y-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => onSend(s)}
                  className="block w-full rounded-md bg-gray-50 px-3 py-2 text-left text-xs text-gray-600 transition-colors hover:bg-gray-100"
                >
                  &ldquo;{s}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}

        {chat.messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {chat.isLoading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-2">
              <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: "0ms" }} />
              <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: "150ms" }} />
              <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Make it more blue..."
          disabled={chat.isLoading}
          className="flex-1 rounded-md border border-gray-200 px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || chat.isLoading}
          className="rounded-md bg-gray-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-gray-800 disabled:opacity-40"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
          </svg>
        </button>
      </form>
    </div>
  );
}

const SUGGESTIONS = [
  "Generate a dark gradient background for this article",
  "Make the background more blue and tech-forward",
  "Create a desert landscape background",
  "Switch to the blueprint template style",
];

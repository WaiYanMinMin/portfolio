import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { MessageCircle, Send, X, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "What does Zack specialize in?",
  "Show me his AI projects",
  "What's his work experience?",
  "How can I contact him?",
];

const INVITE_KEY = "zack-chat-invite-dismissed";

export const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hey! I'm Zack's portfolio assistant. Ask me anything about his skills, projects, or experience.",
    },
  ]);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (sessionStorage.getItem(INVITE_KEY) === "1") return;

    const timer = setTimeout(() => {
      setShowInvite(true);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const dismissInvite = () => {
    setShowInvite(false);
    sessionStorage.setItem(INVITE_KEY, "1");
  };

  const openChat = () => {
    dismissInvite();
    setIsOpen(true);
  };

  const toggleChat = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    openChat();
  };

  const sendMessage = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || isTyping) return;

    const nextMessages = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setIsTyping(true);

    try {
      const history = nextMessages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(1);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Request failed");
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error?.message ||
            "Sorry, I couldn't reach the assistant right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Invite popup — Ask me anything */}
      {showInvite && !isOpen && (
        <div
          className="relative max-w-[260px] rounded-2xl border border-border/60 bg-card/95 px-4 py-3 text-left shadow-xl backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-label="Chat invitation"
        >
          <button
            type="button"
            onClick={dismissInvite}
            className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
            aria-label="Dismiss invitation"
          >
            <X size={14} />
          </button>
          <div className="mb-2 flex items-center gap-2 pr-5 text-primary">
            <Sparkles size={16} />
            <span className="text-xs font-semibold uppercase tracking-wide">
              Ask me anything
            </span>
          </div>
          <p className="mb-3 text-sm leading-relaxed text-foreground">
            Curious about Zack&apos;s skills, projects, or experience? Chat with
            his AI assistant.
          </p>
          <button
            type="button"
            onClick={openChat}
            className="cosmic-button w-full text-sm"
          >
            Start chatting
          </button>
          <div className="absolute -bottom-2 right-8 h-4 w-4 rotate-45 border-b border-r border-border/60 bg-card/95" />
        </div>
      )}

      {/* Chat panel */}
      {isOpen && (
        <div className="flex h-[min(560px,70vh)] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-border/60 bg-card/95 text-left shadow-2xl backdrop-blur-md animate-fade-in">
          <header className="flex items-center justify-between border-b border-border/50 bg-primary px-4 py-3">
            <div>
              <p className="font-semibold leading-tight text-black">Ask Zack&apos;s AI</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1.5 text-black hover:bg-black/10"
              aria-label="Close chat"
            >
              <X size={18} />
            </button>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed text-left",
                  message.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground whitespace-pre-wrap"
                    : "mr-auto border border-border/50 bg-secondary/40 text-foreground"
                )}
              >
                {message.role === "assistant" ? (
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => (
                        <p className="mb-2 last:mb-0">{children}</p>
                      ),
                      ul: ({ children }) => (
                        <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => <li className="leading-relaxed">{children}</li>,
                      strong: ({ children }) => (
                        <strong className="font-semibold text-foreground">{children}</strong>
                      ),
                      a: ({ href, children }) => (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2 text-primary"
                        >
                          {children}
                        </a>
                      ),
                      table: ({ children }) => (
                        <div className="mb-2 overflow-x-auto last:mb-0">
                          <table className="w-full border-collapse text-left text-xs">
                            {children}
                          </table>
                        </div>
                      ),
                      th: ({ children }) => (
                        <th className="border-b border-border/60 py-1 pr-2 font-semibold">
                          {children}
                        </th>
                      ),
                      td: ({ children }) => (
                        <td className="border-b border-border/30 py-1 pr-2 align-top">
                          {children}
                        </td>
                      ),
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  message.content
                )}
              </div>
            ))}

            {isTyping && (
              <div className="mr-auto flex gap-1 rounded-2xl border border-border/50 bg-secondary/40 px-3.5 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:0ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
              </div>
            )}

            {messages.length === 1 && !isTyping && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs text-primary transition hover:bg-primary/10"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={onSubmit}
            className="flex items-center gap-2 border-t border-border/50 p-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything..."
              className="min-w-0 flex-1 rounded-full border border-border/60 bg-background px-4 py-2.5 text-sm outline-none ring-primary/30 placeholder:text-muted-foreground focus:ring-2"
              disabled={isTyping}
              maxLength={2000}
            />
            <button
              type="submit"
              disabled={isTyping || !input.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {/* Floating bubble */}
      <button
        type="button"
        onClick={toggleChat}
        className={cn(
          "relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(59,130,246,0.55)]",
          !isOpen && "animate-pulse-subtle"
        )}
        aria-label={isOpen ? "Close chat" : "Open chat"}
      >
        {isOpen ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  );
};

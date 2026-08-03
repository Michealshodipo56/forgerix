"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Send, Copy, Check, Sparkles, Wand2, Loader2, ChevronDown, History, Plus, Search, X, Settings } from "lucide-react";
import React, { useState, useRef, useEffect } from "react";

import styles from "./page.module.css";

// ── Types ────────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const EXAMPLE_PROMPTS = [
  "Write a blog post about AI",
  "Create a product description",
  "Generate email copy for newsletter",
];

const QUICK_ACTIONS = [
  "Make it shorter",
  "Add more detail",
  "More professional tone",
  "Simplify language",
];

// ── Main Component ───────────────────────────────────────────────────────────
export default function PromptsPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [selectedModel] = useState("GPT-4");
  const [historyOpen, setHistoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [inputValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isGenerating) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsGenerating(true);

    // Simulate AI response (replace with actual API call)
    void setTimeout(() => {
      const enhancedPrompt = enhancePrompt(userMessage.content);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: enhancedPrompt,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setIsGenerating(false);
    }, 2000);
  };

  const handleExampleClick = (example: string) => {
    setInputValue(example);
    textareaRef.current?.focus();
  };

  const handleQuickAction = (action: string) => {
    if (messages.length === 0) return;
    
    // Apply the action to the last enhanced prompt
    const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop();
    if (!lastAssistantMessage) return;
    
    setInputValue(action);
    textareaRef.current?.focus();
  };

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className={styles.pageLayout}>
      {/* Secondary Icon Rail */}
      <div className={styles.iconRail}>
        <div className={styles.iconRailTop}>
          <button
            className={styles.iconButton}
            onClick={() => setHistoryOpen(!historyOpen)}
            aria-label="Toggle history"
            aria-expanded={historyOpen}
            style={historyOpen ? { background: '#5b42f3', color: '#ffffff' } : undefined}
          >
            <History size={20} />
          </button>
          <button
            className={styles.iconButton}
            aria-label="New chat"
          >
            <Plus size={20} />
          </button>
          <button
            className={styles.iconButton}
            aria-label="Search"
          >
            <Search size={20} />
          </button>
        </div>
        <div className={styles.iconRailBottom}>
          <button
            className={styles.iconButton}
            aria-label="Settings"
          >
            <Settings size={20} />
          </button>
        </div>
      </div>

      {/* History Panel (Collapsible) */}
      <motion.div
        className={styles.historyPanel}
        initial={false}
        animate={{ width: historyOpen ? 280 : 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      >
        {historyOpen && (
          <div className={styles.historyContent}>
            <div className={styles.historyHeader}>
              <h3 className={styles.historyTitle}>History</h3>
              <button
                onClick={() => setHistoryOpen(false)}
                className={styles.historyClose}
                aria-label="Close history"
              >
                <X size={16} />
              </button>
            </div>
            <div className={styles.historyList}>
              <div className={styles.historyItem}>
                <span className={styles.historyItemTitle}>Previous conversation 1</span>
                <span className={styles.historyItemDate}>2 hours ago</span>
              </div>
              <div className={styles.historyItem}>
                <span className={styles.historyItemTitle}>Previous conversation 2</span>
                <span className={styles.historyItemDate}>Yesterday</span>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Main Chat Content - Full Height, No Container */}
      <div className={styles.chatContent}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.titleBadge}>
            <Sparkles size={12} className={styles.sparkleIcon} />
            Prompt Enhancement
          </div>
          <h1 className={styles.mainTitle}>Enhance Your Prompts</h1>
          <p className={styles.mainSubtitle}>
            Paste your rough prompt below and get an optimized, enhanced version instantly
          </p>
        </div>

        {/* Messages Area - Grows to Fill Space */}
        <div className={styles.messagesArea}>
          {messages.length === 0 ? (
            <EmptyState onExampleClick={handleExampleClick} />
          ) : (
            <div className={styles.messagesList}>
              <AnimatePresence mode="popLayout">
                {messages.map((message, index) => {
                  const showDateDivider = index === 0 || 
                    (index > 0 && !isSameDay(messages[index - 1].timestamp, message.timestamp));
                  
                  return (
                    <React.Fragment key={message.id}>
                      {showDateDivider && <DateDivider date={message.timestamp} />}
                      <ChatMessage
                        message={message}
                        onCopy={handleCopy}
                        isCopied={copiedId === message.id}
                        isHovered={hoveredMessageId === message.id}
                        onHover={setHoveredMessageId}
                      />
                    </React.Fragment>
                  );
                })}
              </AnimatePresence>
              
              {isGenerating && <TypingIndicator />}
              
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Bar - Pinned to Bottom */}
        <div className={styles.inputContainer}>
          {messages.length > 0 && (
            <div className={styles.quickActionsRow}>
              {QUICK_ACTIONS.map((action, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickAction(action)}
                  className={styles.quickActionChip}
                  disabled={isGenerating}
                >
                  {action}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.inputForm}>
            <div className={styles.inputWrapper}>
              <button
                type="button"
                className={styles.modelSelector}
                onClick={() => {/* Toggle model dropdown */}}
                aria-label="Select AI model"
              >
                <Sparkles size={16} />
                <span className={styles.modelName}>{selectedModel}</span>
                <ChevronDown size={14} />
              </button>

              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your prompt..."
                className={styles.textarea}
                rows={1}
                disabled={isGenerating}
              />

              <button
                type="submit"
                className={styles.sendButton}
                disabled={!inputValue.trim() || isGenerating}
                aria-label="Send message"
              >
                {isGenerating ? (
                  <Loader2 size={18} className={styles.spinIcon} />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
            <p className={styles.inputHint}>
              Press <kbd>Enter</kbd> to send, <kbd>Shift + Enter</kbd> for new line
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

// ── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ onExampleClick }: { onExampleClick: (text: string) => void }) {
  return (
    <motion.div
      className={styles.emptyState}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className={styles.emptyIconCircle}>
        <Wand2 size={32} />
      </div>
      <h2 className={styles.emptyTitle}>Ready to Enhance Your Prompts</h2>
      <p className={styles.emptyDescription}>
        Paste your rough prompt below and I&apos;ll transform it into a clear, effective version
      </p>
      
      <div className={styles.examplesSection}>
        <p className={styles.examplesLabel}>Try an example:</p>
        <div className={styles.exampleChips}>
          {EXAMPLE_PROMPTS.map((example, index) => (
            <button
              key={index}
              onClick={() => onExampleClick(example)}
              className={styles.exampleChip}
            >
              <Sparkles size={14} />
              {example}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── Date Divider ─────────────────────────────────────────────────────────────
function DateDivider({ date }: { date: Date }) {
  const today = new Date();
  const isToday = isSameDay(date, today);
  
  const label = isToday 
    ? `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
    : date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className={styles.dateDivider}>
      <span className={styles.dateDividerText}>{label}</span>
    </div>
  );
}

function isSameDay(date1: Date, date2: Date): boolean {
  return date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear();
}

// ── Chat Message ─────────────────────────────────────────────────────────────
function ChatMessage({
  message,
  onCopy,
  isCopied,
  isHovered,
  onHover,
}: {
  message: Message;
  onCopy: (text: string, id: string) => void;
  isCopied: boolean;
  isHovered: boolean;
  onHover: (id: string | null) => void;
}) {
  const isUser = message.role === "user";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={`${styles.messageRow} ${isUser ? styles.messageRowUser : styles.messageRowAssistant}`}
      onMouseEnter={() => onHover(message.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className={`${styles.messageBubble} ${isUser ? styles.userBubble : styles.assistantBubble}`}>
        {/* Agent Identity Header */}
        {!isUser && (
          <div className={styles.messageHeader}>
            <div className={styles.assistantIcon}>
              <Sparkles size={12} />
            </div>
            <span className={styles.assistantLabel}>PromptForge AI</span>
          </div>
        )}
        
        {/* Message Content */}
        <div className={styles.messageContent}>
          {isUser ? (
            <p className={styles.messageText}>{message.content}</p>
          ) : (
            <div className={styles.enhancedPromptBlock}>
              <p className={styles.enhancedPromptText}>{message.content}</p>
            </div>
          )}
        </div>
        
        {/* Subtle Timestamp */}
        <div className={styles.messageTime}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        
        {/* Hover Actions */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className={styles.messageActions}
            >
              <button
                onClick={() => onCopy(message.content, message.id)}
                className={styles.actionButton}
                aria-label="Copy message"
              >
                {isCopied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ── Typing Indicator ─────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={styles.messageRow}
    >
      <div className={`${styles.messageBubble} ${styles.assistantBubble} ${styles.typingBubble}`}>
        <div className={styles.typingDots}>
          <span className={styles.typingDot} />
          <span className={styles.typingDot} />
          <span className={styles.typingDot} />
        </div>
      </div>
    </motion.div>
  );
}

// ── Mock Enhance Function ────────────────────────────────────────────────────
function enhancePrompt(input: string): string {
  // This is a mock enhancement - replace with actual API call
  const enhancements = [
    `Enhanced version of: "${input}"\n\nYou are an expert content writer with 10+ years of experience. Your task is to ${input.toLowerCase()}.\n\nRequirements:\n- Clear and engaging tone\n- Target audience: professionals aged 25-45\n- Length: 800-1000 words\n- Include relevant examples and data points\n- SEO-optimized with natural keyword integration\n\nFormat:\n1. Compelling headline\n2. Strong introduction hook\n3. Well-structured body with subheadings\n4. Clear conclusion with call-to-action\n\nPlease ensure the content is original, valuable, and aligned with current industry best practices.`,
  ];
  
  return enhancements[0];
}

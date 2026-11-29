import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../../types/chat';
import { Activity } from '../../types/activity';
import { RecoveryCheckIn } from '../../types/recovery';
import { CoachingRecommendation } from '../../services/coachEngine';
import { WeeklyPlan } from '../../types/planner';
import { HalfMarathonGoal } from '../../types/goal';
import { RunningShoe } from '../../types/gear';
import { generateCoachResponse } from '../../services/coachChatEngine';
import { storage } from '../../services/storage';
import { Send, Bot, User, Sparkles, Trash2, ArrowRight, CornerDownLeft } from 'lucide-react';
import { NavTab } from '../common/Navigation';

interface CoachChatBoxProps {
  activities: Activity[];
  latestRecovery: RecoveryCheckIn | null;
  coachRecommendation: CoachingRecommendation;
  weeklyPlan: WeeklyPlan | null;
  hmGoal: HalfMarathonGoal;
  shoes: RunningShoe[];
  onNavigateTab: (tab: NavTab) => void;
  isFloating?: boolean;
  onClose?: () => void;
}

const STORAGE_CHAT_KEY = 'zenku_coach_chat_history';

const INITIAL_MESSAGE: ChatMessage = {
  id: 'msg_welcome',
  sender: 'coach',
  timestamp: new Date().toISOString(),
  text: `👋 Hey! I'm **Coach Zenku**, your AI endurance and sports physiology coach.\n\nI monitor your daily recovery, ACWR workload ratio, and Sub-1:50 Half-Marathon progression.\n\nAsk me anything or tap one of the suggested prompts below!`,
  suggestedQuestions: [
    "What is today's training prescription?",
    "How do I pace for a Sub-1:50 Half-Marathon?",
    "What heart rate should my easy run be in?",
    "My legs are sore, should I run today?"
  ]
};

export const CoachChatBox: React.FC<CoachChatBoxProps> = ({
  activities,
  latestRecovery,
  coachRecommendation,
  weeklyPlan,
  hmGoal,
  shoes,
  onNavigateTab,
  isFloating = false,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = storage.get<ChatMessage[]>(STORAGE_CHAT_KEY, []);
    return saved.length > 0 ? saved : [INITIAL_MESSAGE];
  });
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    storage.set(STORAGE_CHAT_KEY, messages);
  }, [messages]);

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setIsTyping(true);

    // Simulate smart thinking delay
    setTimeout(() => {
      const coachReply = generateCoachResponse(text, {
        activities,
        latestRecovery,
        coachRecommendation,
        weeklyPlan,
        hmGoal,
        shoes,
      });

      setMessages((prev) => [...prev, coachReply]);
      setIsTyping(false);
    }, 450);
  };

  const handleClearChat = () => {
    if (window.confirm('Reset conversation with Coach Zenku?')) {
      setMessages([INITIAL_MESSAGE]);
      storage.set(STORAGE_CHAT_KEY, [INITIAL_MESSAGE]);
    }
  };

  const renderFormattedText = (text: string) => {
    return text.split('\n').map((line, idx) => {
      if (!line) return <div key={idx} className="h-2" />;

      // Bullet points
      if (line.startsWith('• ') || line.startsWith('* ')) {
        return (
          <div key={idx} className="flex items-start gap-1.5 pl-1 my-0.5">
            <span className="text-[#CCFF00] font-bold">•</span>
            <span dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(line.slice(2)) }} />
          </div>
        );
      }

      return (
        <p
          key={idx}
          className="my-0.5 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(line) }}
        />
      );
    });
  };

  const formatInlineMarkdown = (str: string) => {
    return str
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-zinc-200">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 bg-black/50 text-[#CCFF00] rounded text-[11px] font-mono">$1</code>');
  };

  return (
    <div
      className={`bg-[#12151B] border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl transition ${
        isFloating ? 'h-[520px] max-w-sm w-full' : 'h-[620px] w-full'
      }`}
    >
      {/* Chat Header */}
      <div className="bg-[#181D26] px-4 py-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-[#CCFF00]/15 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
              <Bot className="w-4 h-4" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#181D26]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs sm:text-sm font-black text-white tracking-tight">Coach Zenku AI</h3>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30">
                Online
              </span>
            </div>
            <p className="text-[10px] text-zinc-400">Adaptive Running & Recovery Coach</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleClearChat}
            className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/80 rounded-lg transition"
            title="Clear Chat History"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {isFloating && onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800/80 rounded-lg transition text-xs font-bold px-2"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div key={msg.id} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="w-6 h-6 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div className={`max-w-[85%] space-y-2`}>
                <div
                  className={`p-3 rounded-2xl text-xs ${
                    isUser
                      ? 'bg-[#CCFF00] text-black font-medium rounded-tr-sm shadow-md'
                      : 'bg-[#181D26] text-zinc-300 border border-zinc-800 rounded-tl-sm shadow-lg'
                  }`}
                >
                  {isUser ? msg.text : renderFormattedText(msg.text)}
                </div>

                {/* Optional Action Navigation Link */}
                {msg.actionLink && (
                  <button
                    onClick={() => {
                      onNavigateTab(msg.actionLink!.tab);
                      if (isFloating && onClose) onClose();
                    }}
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#CCFF00] bg-[#CCFF00]/10 hover:bg-[#CCFF00]/20 border border-[#CCFF00]/30 px-3 py-1 rounded-xl transition"
                  >
                    <span>{msg.actionLink.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}

                {/* Suggested Follow-up Questions */}
                {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.suggestedQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(q)}
                        className="text-[10px] text-zinc-300 hover:text-white bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 px-2.5 py-1 rounded-lg transition text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {isTyping && (
          <div className="flex gap-2.5 items-center">
            <div className="w-6 h-6 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-[#181D26] border border-zinc-800 rounded-2xl rounded-tl-sm px-3.5 py-2 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse delay-150" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00] animate-pulse delay-300" />
              <span className="text-[10px] text-zinc-400 font-mono ml-1">Analyzing workout science...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="p-3 bg-[#181D26] border-t border-zinc-800 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask Coach Zenku about pacing, soreness, HR zones..."
            className="flex-1 bg-[#090B0E] border border-zinc-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#CCFF00] transition"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            className="bg-[#CCFF00] hover:bg-[#d4ff33] disabled:opacity-40 disabled:cursor-not-allowed text-black p-2 rounded-xl transition flex items-center justify-center shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

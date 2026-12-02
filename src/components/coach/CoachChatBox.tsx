import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../../types/chat';
import { Activity } from '../../types/activity';
import { RecoveryCheckIn } from '../../types/recovery';
import { CoachingRecommendation } from '../../services/coachEngine';
import { PlannedWorkout, WeeklyPlan } from '../../types/planner';
import { HalfMarathonGoal } from '../../types/goal';
import { RunningShoe } from '../../types/gear';
import { generateCoachResponse } from '../../services/coachChatEngine';
import { geminiCoachService } from '../../services/geminiCoachService';
import { storage } from '../../services/storage';
import { Send, Bot, User, Sparkles, Trash2, ArrowRight, Key, Check, ExternalLink, Cpu, GripHorizontal, Square, Volume2 } from 'lucide-react';
import { previewTodayChange, type TodayWorkoutChange } from '../../services/coachWorkoutChange';
import { NavTab } from '../common/Navigation';

export interface CoachChatBoxProps {
  activities: Activity[];
  latestRecovery: RecoveryCheckIn | null;
  coachRecommendation: CoachingRecommendation;
  weeklyPlan: WeeklyPlan | null;
  onApplyTodayChange: (planId: string, original: PlannedWorkout, updates: Partial<PlannedWorkout>) => Promise<WeeklyPlan>;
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
  text: `👋 Hey! I'm **Coach Zenku**, your AI running coach and sports physiologist.\n\nI monitor your recovery, ACWR workload ratio, and Sub-1:50 Half-Marathon progression.\n\nAsk me anything or tap one of the suggested prompts below!`,
  suggestedQuestions: [
    "What is today's training prescription?",
    "Can I change today's workout to an easy run?",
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
  onApplyTodayChange,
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
  const [proposal, setProposal] = useState<(TodayWorkoutChange & { messageId: string }) | null>(null);
  const [applying, setApplying] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => geminiCoachService.getApiKey());
  const [isGeminiActive, setIsGeminiActive] = useState(() => geminiCoachService.hasApiKey());
  const [height, setHeight] = useState(isFloating ? 520 : 620);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const resizeOrigin = useRef<{ y: number; height: number } | null>(null);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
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

  const stopSpeaking = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!utteranceRef.current) return;
    utteranceRef.current = null;
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => stopSpeaking, []);

  const toggleSpeech = (message: ChatMessage) => {
    if (!canSpeak) return;
    stopSpeaking();
    setSpeakingId(null);
    setSpeechError(false);
    if (speakingId === message.id) return;

    const cleaned = message.text
      .replace(/^\s*(?:#{1,6}|[-*•])\s+/gm, '')
      .replace(/[*_`]/g, '')
      .trim();
    const chunks = cleaned.split(/\n+/u)
      .flatMap((sentence) => sentence.trim().match(/.{1,160}(?:\s+|$)|.{1,160}/gu) ?? []);
    const pending = chunks[Symbol.iterator]();

    const playNext = () => {
      const next = pending.next();
      if (next.done) {
        utteranceRef.current = null;
        setSpeakingId(null);
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(next.value.trim());
        utterance.lang = 'en';
        utteranceRef.current = utterance;
        utterance.onend = () => {
          if (utteranceRef.current === utterance) playNext();
        };
        utterance.onerror = () => {
          if (utteranceRef.current !== utterance) return;
          utteranceRef.current = null;
          setSpeakingId(null);
          setSpeechError(true);
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        utteranceRef.current = null;
        setSpeechError(true);
        setSpeakingId(null);
      }
    };

    setSpeakingId(message.id);
    playNext();
  };

  const resizeChat = (nextHeight: number) => {
    setHeight(Math.max(200, Math.min(window.innerHeight, nextHeight)));
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    geminiCoachService.setApiKey(apiKeyInput);
    setIsGeminiActive(geminiCoachService.hasApiKey());
    setShowKeyModal(false);

    if (geminiCoachService.hasApiKey()) {
      const activeModel = geminiCoachService.getActiveModelName();
      const confirmMsg: ChatMessage = {
        id: `msg_${Date.now()}_gemini_active`,
        sender: 'coach',
        timestamp: new Date().toISOString(),
        text: `✨ **Google Gemini (${activeModel}) Connected!**\n\nI am now running with Google Gemini intelligence, synchronized directly with your live training stats, ACWR workload, and recovery scores. Ask me any running or physiology questions!`,
        suggestedQuestions: [
          'Analyze my recent workouts and suggest improvements',
          'Create a 3-week progressive long run buildup',
          'What should I eat before my long run tomorrow?'
        ]
      };
      setMessages((prev) => [...prev, confirmMsg]);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping || applying) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setProposal(null);
    const preview = previewTodayChange(text, weeklyPlan, coachRecommendation);
    if (preview) {
      const messageId = `${userMsg.id}_preview`;
      setMessages((prev) => [...prev, {
        id: messageId,
        sender: 'coach',
        text: preview.text,
        timestamp: new Date().toISOString(),
        suggestedQuestions: preview.suggestedQuestions,
      }]);
      if (preview.change) setProposal({ ...preview.change, messageId });
      return;
    }
    setIsTyping(true);

    const contextData = {
      activities,
      latestRecovery,
      coachRecommendation,
      weeklyPlan,
      hmGoal,
      shoes,
    };

    // If Gemini API Key is configured, use Google Gemini
    if (geminiCoachService.hasApiKey()) {
      try {
        const geminiReplyText = await geminiCoachService.generateResponse(
          text,
          messages.map((m) => ({ sender: m.sender, text: m.text })),
          contextData
        );

        const geminiMsg: ChatMessage = {
          id: `msg_${Date.now()}_gemini`,
          sender: 'coach',
          timestamp: new Date().toISOString(),
          text: geminiReplyText,
        };

        setMessages((prev) => [...prev, geminiMsg]);
        setIsTyping(false);
        return;
      } catch (err: any) {
        console.warn('Gemini API call failed, displaying error:', err);
        const errMsg: ChatMessage = {
          id: `msg_${Date.now()}_error`,
          sender: 'coach',
          timestamp: new Date().toISOString(),
          text: `⚠️ **Gemini API Error:** ${err.message || 'Could not connect to Gemini.'}\n\n*Please verify your API key in the 🔑 settings or check your internet connection.*`,
        };
        setMessages((prev) => [...prev, errMsg]);
        setIsTyping(false);
        return;
      }
    }

    // Default fast on-device engine
    setTimeout(() => {
      const coachReply = generateCoachResponse(text, contextData);
      setMessages((prev) => [...prev, coachReply]);
      setIsTyping(false);
    }, 450);
  };

  const applyProposal = async () => {
    if (!proposal || applying) return;
    setApplying(true);
    try {
      await onApplyTodayChange(proposal.planId, proposal.original, proposal.updates);
      appendChangeResult(`Today’s workout is now **${proposal.updates.title}** in your Weekly Planner.`, true);
    } catch (error) {
      appendChangeResult(error instanceof Error ? error.message : 'Couldn’t save the workout change. Please try again.');
    } finally {
      setProposal(null);
      setApplying(false);
    }
  };

  const appendChangeResult = (text: string, saved = false) => {
    setMessages((prev) => [...prev, {
      id: `msg_${Date.now()}_workout_change`,
      sender: 'coach',
      text,
      timestamp: new Date().toISOString(),
      actionLink: saved ? { tab: 'planner', label: 'Open Weekly Planner' } : undefined,
    }]);
  };

  const handleClearChat = () => {
    if (!applying && window.confirm('Reset conversation with Coach Zenku?')) {
      stopSpeaking();
      setSpeakingId(null);
      setSpeechError(false);
      setProposal(null);
      setMessages([INITIAL_MESSAGE]);
      storage.set(STORAGE_CHAT_KEY, [INITIAL_MESSAGE]);
    }
  };

  const renderFormattedText = (text: string) => {
    return text.split('\n').map((line, idx) => {
      if (!line) return <div key={idx} className="h-2" />;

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
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-zinc-200">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 bg-black/50 text-[#CCFF00] rounded text-[11px] font-mono">$1</code>');
  };

  return (
    <div
      style={{ height }}
      className={`bg-[#12151B] border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl ${
        isFloating
          ? 'w-[calc(100dvw-2rem)] max-w-sm max-h-[calc(100dvh-9rem)] sm:max-h-[calc(100dvh-6rem)]'
          : 'w-full max-h-[90dvh]'
      }`}
    >
      <button
        type="button"
        aria-label="Resize chat height. Use the up and down arrow keys."
        title="Drag to resize chat"
        className={`touch-none cursor-ns-resize shrink-0 flex h-6 items-center justify-center bg-[#181D26] text-zinc-400 hover:text-white ${isFloating ? '-order-1' : 'order-last'}`}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          const panel = event.currentTarget.parentElement!;
          resizeOrigin.current = { y: event.clientY, height: panel.getBoundingClientRect().height };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const start = resizeOrigin.current;
          if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          resizeChat(start.height + (event.clientY - start.y) * (isFloating ? -1 : 1));
        }}
        onLostPointerCapture={() => { resizeOrigin.current = null; }}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          const currentHeight = event.currentTarget.parentElement!.getBoundingClientRect().height;
          resizeChat(currentHeight + (event.key === 'ArrowUp' ? 32 : -32));
        }}
      >
        <GripHorizontal aria-hidden="true" className="h-4 w-4" />
      </button>
      {/* Chat Header */}
      <div className="bg-[#181D26] px-4 py-3 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-[#CCFF00]/15 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
              {isGeminiActive ? <Sparkles className="w-4 h-4 text-[#CCFF00]" /> : <Bot className="w-4 h-4" />}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#181D26]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs sm:text-sm font-black text-white tracking-tight">Coach Zenku AI</h3>
              {isGeminiActive ? (
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" />
                  {geminiCoachService.getActiveModelName()}
                </span>
              ) : (
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#CCFF00]/10 text-[#CCFF00] border border-[#CCFF00]/30 flex items-center gap-1">
                  <Cpu className="w-2.5 h-2.5" />
                  On-Device
                </span>
              )}
            </div>
            <p className="text-[10px] text-zinc-400">
              {isGeminiActive ? `Powered by Google ${geminiCoachService.getActiveModelName()}` : 'Offline Sports Science Engine'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Gemini API Key Config Button */}
          <button
            onClick={() => setShowKeyModal(true)}
            className={`p-1.5 rounded-lg border transition ${
              isGeminiActive
                ? 'bg-purple-500/10 border-purple-500/30 text-purple-300 hover:text-white'
                : 'bg-zinc-800/80 border-zinc-700 text-zinc-400 hover:text-[#CCFF00]'
            }`}
            title="Configure Google Gemini API Key"
          >
            <Key className="w-4 h-4" />
          </button>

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

      <div className="shrink-0 border-b border-zinc-800 px-4 py-2">
        <button
          type="button"
          disabled={isTyping || applying}
          onClick={() => handleSendMessage("Change today's workout")}
          className="rounded-lg border border-[#CCFF00]/30 px-3 py-1.5 text-xs font-semibold text-[#CCFF00] hover:bg-[#CCFF00]/10 disabled:opacity-50"
        >
          Change today’s workout
        </button>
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

                {!isUser && canSpeak && (
                  <button
                    type="button"
                    onClick={() => toggleSpeech(msg)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white"
                  >
                    {speakingId === msg.id ? <Square className="h-3 w-3" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {speakingId === msg.id ? 'Stop voice' : 'Play voice'}
                  </button>
                )}

                {proposal?.messageId === msg.id && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={applying}
                      onClick={applyProposal}
                      className="rounded-lg bg-[#CCFF00] px-3 py-1.5 text-xs font-bold text-black disabled:opacity-50"
                    >
                      {applying ? 'Updating…' : 'Apply workout change'}
                    </button>
                    <button
                      type="button"
                      disabled={applying}
                      onClick={() => setProposal(null)}
                      className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300 disabled:opacity-50"
                    >
                      Keep original
                    </button>
                  </div>
                )}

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
              <span className="text-[10px] text-zinc-400 font-mono ml-1">
                {isGeminiActive ? `${geminiCoachService.getActiveModelName()} formulating advice...` : 'Analyzing workout science...'}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {speechError && (
        <p role="status" className="shrink-0 px-4 py-2 text-xs text-amber-300">
          Voice playback is unavailable. Try again or check your device’s speech settings.
        </p>
      )}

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
            placeholder={
              isGeminiActive
                ? 'Ask Gemini Coach Zenku anything...'
                : 'Ask Coach Zenku about pacing, soreness, HR zones...'
            }
            className="flex-1 bg-[#090B0E] border border-zinc-700/80 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#CCFF00] transition"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping || applying}
            className="bg-[#CCFF00] hover:bg-[#d4ff33] disabled:opacity-40 disabled:cursor-not-allowed text-black p-2 rounded-xl transition flex items-center justify-center shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Gemini API Key Configuration Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#12151B] border border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Google Gemini API Setup</h3>
                  <p className="text-[11px] text-zinc-400">Connect Google Gemini to Coach Zenku</p>
                </div>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="text-zinc-400 hover:text-white text-xs font-bold p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Enter your Google AI Studio API key to unlock natural conversational advice from Google Gemini.
              Your key is stored securely in your browser's private storage only.
            </p>

            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Gemini API Key</label>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="w-full bg-[#181D26] border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                />
              </div>

              <div className="bg-[#090B0E] p-3 rounded-xl border border-zinc-800 text-[11px] text-zinc-400 flex items-center justify-between">
                <span>Don't have a key? Google Gemini has a free tier:</span>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#CCFF00] font-semibold hover:underline flex items-center gap-1 shrink-0 ml-2"
                >
                  <span>Get Free Key</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                {isGeminiActive && (
                  <button
                    type="button"
                    onClick={() => {
                      geminiCoachService.setApiKey('');
                      setApiKeyInput('');
                      setIsGeminiActive(false);
                      setShowKeyModal(false);
                    }}
                    className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition mr-auto"
                  >
                    Disconnect Key
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#CCFF00] hover:bg-[#d4ff33] flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Save & Activate</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

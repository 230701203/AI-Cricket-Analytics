import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import {
  MessageSquare,
  Send,
  Sparkles,
  Bot,
  User,
  Trash2,
  Lightbulb,
  Clock,
  Key,
  Volume2,
  CheckCircle2,
  Activity,
  Settings,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/views/components/layout/AppShell";
import { Button } from "@/views/components/ui/button";
import { Badge } from "@/views/components/ui/badge";
import { Input } from "@/views/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/views/components/ui/dialog";
import { Label } from "@/views/components/ui/label";
import { Switch } from "@/views/components/ui/switch";

import { playersQuery, teamsQuery, venuesQuery, matchesQuery } from "@/models/data";
import type { Player, Team } from "@/services/cricket";
import type { Venue, Match } from "@/models/mock-data";
import {
  generateComprehensiveAnswer,
  queryGeminiAPI,
  type AssistantResponse,
} from "@/services/assistant-engine";
import {
  CountdownTimerWidget,
  StopwatchWidget,
  IccOverClockWidget,
  WorldClocksWidget,
  MatchCountdownWidget,
  playChimeSound,
} from "@/views/components/cricket/ChatTimeWidgets";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "Real-Time AI Coach & Time Assistant — CrickIQ" },
      {
        name: "description",
        content:
          "Real-time AI cricket coach and interactive tactical timekeeper. Live countdown timers, stopwatches, ICC over clocks, match predictions, and squad analysis.",
      },
    ],
  }),
  component: AssistantPage,
});

interface ChatMsg {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  widget?: AssistantResponse["widget"];
}

const QUICK_ACTIONS = [
  { label: "👋 Hi", query: "Hi" },
  { label: "🏏 Why Dube vs SL?", query: "Why is Shivam Dube chosen vs Sri Lanka?" },
  { label: "⚡ Why Gill vs AUS?", query: "Why is Shubman Gill chosen vs Australia?" },
  { label: "🌪️ Playing Spin", query: "How to bat against spin bowling?" },
  { label: "🎯 Death Bowling", query: "How to bowl in death overs?" },
  { label: "🛡️ Defending 140", query: "How to defend a low total in T20?" },
  { label: "🪙 Toss Decision", query: "Toss decision on green pitch" },
  { label: "🌧️ DLS Rule", query: "Explain Duckworth-Lewis-Stern (DLS) method" },
  { label: "⏱️ 5m Timer", query: "Set a timer for 5 minutes" },
  { label: "🚨 ICC 60s Clock", query: "Start ICC 60s over clock" },
  { label: "📋 India XI", query: "Recommend Playing XI for India" },
  { label: "🏟️ Pitch: Wankhede", query: "What is the pitch report for Wankhede Stadium with dew?" },
  { label: "⚔️ Bumrah vs Shaheen", query: "Compare Jasprit Bumrah and Shaheen Afridi" },
];

function AssistantPage() {
  const { data: players = [] } = useQuery(playersQuery);
  const { data: teams = [] } = useQuery(teamsQuery);
  const { data: venues = [] } = useQuery(venuesQuery);
  const { data: matches = [] } = useQuery(matchesQuery);

  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  // Settings & Gemini API key
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("crickiq_gemini_api_key") || "";
    }
    return "";
  });
  const [useCloudLLM, setUseCloudLLM] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("crickiq_use_cloud_llm") === "true";
    }
    return false;
  });

  // Real-time ticking header clock
  useEffect(() => {
    const updateTime = () => {
      setCurrentTimeStr(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const [messages, setMessages] = useState<ChatMsg[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("crickiq_ai_messages");
        if (saved) return JSON.parse(saved);
      } catch {
        // Ignore unavailable browser storage or audio.
      }
    }
    return [
      {
        id: "msg-init",
        sender: "assistant",
        text: `👋 **Hello Coach! Welcome to the CrickIQ Real-Time Assistant.**\n\nI am connected in real time to your squad databases, match fixtures, and analytics engines. I can also execute **live time commands** for coaching and match management!\n\n**Try asking:**\n- ⏱️ *"Set a timer for 3 minutes"* or *"Start a stopwatch"*\n- 🚨 *"Start ICC 60-second over clock"*\n- 🕒 *"What time is it right now?"* or *"When is the next match?"*\n- ⚔️ *"Compare Virat Kohli and Rohit Sharma"*\n- 📋 *"Recommend Playing XI for India"* or *"Pitch report for Lord's"*`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ];
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("crickiq_ai_messages", JSON.stringify(messages));
    }
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(textToSend?: string) {
    const text = (textToSend || input).trim();
    if (!text || isGenerating) return;

    const userMsg: ChatMsg = {
      id: `msg-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsGenerating(true);
    setStatusMessage("Analyzing request in real time...");

    const aiMsgId = `msg-ai-${Date.now()}`;
    const placeholderMsg: ChatMsg = {
      id: aiMsgId,
      sender: "assistant",
      text: "",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, placeholderMsg]);

    try {
      let finalResponse: AssistantResponse;

      // Check if user has enabled Cloud Gemini LLM and provided key
      if (useCloudLLM && geminiApiKey.trim()) {
        setStatusMessage("Connecting to Gemini 1.5 Flash streaming...");
        try {
          // Check if it's a timer first
          const localAnswer = generateComprehensiveAnswer(
            text,
            players as Player[],
            teams as Team[],
            venues as Venue[],
            matches as Match[],
          );

          if (localAnswer.widget) {
            finalResponse = localAnswer;
          } else {
            const llmText = await queryGeminiAPI(geminiApiKey, text, {
              players: players as Player[],
              teams: teams as Team[],
              venues: venues as Venue[],
              matches: matches as Match[],
            });
            finalResponse = { text: llmText };
          }
        } catch (err: unknown) {
          console.warn("Gemini API fallback to local engine:", err);
          toast.error("Gemini API error, falling back to local engine");
          finalResponse = generateComprehensiveAnswer(
            text,
            players as Player[],
            teams as Team[],
            venues as Venue[],
            matches as Match[],
          );
        }
      } else {
        // Built-in Real-Time CrickIQ Engine
        setStatusMessage(
          text.toLowerCase().includes("timer") ||
            text.toLowerCase().includes("clock") ||
            text.toLowerCase().includes("time")
            ? "Configuring real-time timekeeper..."
            : "Processing queries against 3-year T20I dataset...",
        );
        finalResponse = generateComprehensiveAnswer(
          text,
          players as Player[],
          teams as Team[],
          venues as Venue[],
          matches as Match[],
        );
      }

      // Real-time streaming typewriter effect
      const fullText = finalResponse.text;
      const totalChars = fullText.length;
      let currentLength = 0;
      const chunkSize = Math.max(3, Math.floor(totalChars / 35));

      const streamTimer = setInterval(() => {
        currentLength = Math.min(totalChars, currentLength + chunkSize);
        const streamedSlice = fullText.slice(0, currentLength);

        setMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, text: streamedSlice } : m)),
        );

        if (currentLength >= totalChars) {
          clearInterval(streamTimer);
          setIsGenerating(false);
          setStatusMessage("");

          // Attach widget after streaming
          if (finalResponse.widget) {
            setMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, widget: finalResponse.widget } : m)),
            );
          }
        }
      }, 25);
    } catch (err: unknown) {
      console.error(err);
      setIsGenerating(false);
      setStatusMessage("");
      const errorMsg = err instanceof Error ? err.message : "Failed to process question";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId
            ? {
                ...m,
                text: `⚠️ **Processing Error**: ${errorMsg}. Please try asking again.`,
              }
            : m,
        ),
      );
    }
  }

  function handleClear() {
    setMessages([
      {
        id: "msg-init",
        sender: "assistant",
        text: "Chat cleared! I am ready for your tactical questions, timers, or squad queries.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    toast.info("Chat history cleared");
  }

  function saveSettings() {
    if (typeof window !== "undefined") {
      localStorage.setItem("crickiq_gemini_api_key", geminiApiKey);
      localStorage.setItem("crickiq_use_cloud_llm", useCloudLLM ? "true" : "false");
    }
    setSettingsOpen(false);
    toast.success("AI Assistant settings updated");
  }

  return (
    <AppShell
      title="AI Coach & Time Assistant"
      subtitle="Real-time conversational cricket intelligence and interactive tactical timekeeper."
      actions={
        <div className="flex items-center gap-2">
          {currentTimeStr && (
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-border/60 bg-secondary/50 px-3 py-1 font-mono text-xs text-muted-foreground">
              <Clock className="size-3 text-primary animate-pulse" />
              <span>{currentTimeStr}</span>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSettingsOpen(true)}
            className="gap-1.5 text-xs"
          >
            <Settings className="size-3.5" /> Model Setup
          </Button>
          <Button variant="outline" size="sm" onClick={handleClear} className="text-xs">
            <Trash2 className="size-3.5 mr-1" /> Clear
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-12 max-w-6xl mx-auto">
        {/* Main Chat Area (8 Cols) */}
        <div className="panel flex flex-col h-[700px] lg:col-span-8 overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b border-border/60 bg-secondary/30 px-4 py-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex size-2 rounded-full bg-primary"></span>
              </span>
              <span className="font-medium text-foreground">
                {useCloudLLM && geminiApiKey
                  ? "Gemini 1.5 Cloud Active"
                  : "CrickIQ Real-Time Engine Active"}
              </span>
            </div>

            <div className="flex items-center gap-2 text-muted-foreground">
              <button
                onClick={() => {
                  playChimeSound();
                  toast.success("Timer chime tested!");
                }}
                className="hover:text-primary transition-colors flex items-center gap-1"
                title="Test notification sound"
              >
                <Volume2 className="size-3.5" />{" "}
                <span className="hidden sm:inline">Test Sound</span>
              </button>
            </div>
          </div>

          {/* Chat Messages Container */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.sender === "assistant" && (
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                    <Bot className="size-4" />
                  </div>
                )}

                <div
                  className={`rounded-2xl p-4 max-w-[88%] text-sm ${
                    m.sender === "user"
                      ? "bg-primary text-primary-foreground rounded-tr-none shadow-md"
                      : "bg-secondary text-secondary-foreground rounded-tl-none border border-border/60 shadow-sm"
                  }`}
                >
                  <div className="whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">
                    {m.text ||
                      (isGenerating && m.sender === "assistant" ? "Analyzing data..." : "")}
                  </div>

                  {/* Render Interactive Widgets */}
                  {m.widget?.type === "timer" && (
                    <CountdownTimerWidget
                      initialSeconds={m.widget.initialSeconds || 300}
                      label={m.widget.label ?? "Timer"}
                      autoStart={true}
                    />
                  )}

                  {m.widget?.type === "stopwatch" && (
                    <StopwatchWidget label={m.widget.label ?? "Stopwatch"} />
                  )}

                  {m.widget?.type === "icc_clock" && <IccOverClockWidget />}

                  {m.widget?.type === "world_clocks" && <WorldClocksWidget />}

                  {m.widget?.type === "match_countdown" && m.widget.match && (
                    <MatchCountdownWidget match={m.widget.match} />
                  )}

                  <div
                    className={`mt-2 text-[10px] text-right ${
                      m.sender === "user" ? "text-primary-foreground/70" : "text-muted-foreground"
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>

                {m.sender === "user" && (
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground border">
                    <User className="size-4" />
                  </div>
                )}
              </div>
            ))}

            {isGenerating && statusMessage && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse pl-11">
                <Sparkles className="size-3.5 text-primary" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-4 border-t border-border/60 bg-background/60">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <Input
                placeholder="Ask about players, XI recommendations, or say 'Set a timer for 5 minutes'…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isGenerating}
                className="flex-1 text-xs sm:text-sm"
              />
              <Button type="submit" size="sm" disabled={!input.trim() || isGenerating}>
                <Send className="size-4" />
              </Button>
            </form>
          </div>
        </div>

        {/* Sidebar (4 Cols) */}
        <div className="space-y-4 lg:col-span-4">
          {/* Quick Action Chips */}
          <div className="panel p-4 space-y-3">
            <h3 className="font-display text-sm font-semibold flex items-center gap-2 text-primary">
              <Lightbulb className="size-4" /> Real-Time Quick Prompts
            </h3>
            <p className="text-xs text-muted-foreground">
              Click any quick action to test real-time timers, clocks, or analytics:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 pt-1">
              {QUICK_ACTIONS.map((action, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(action.query)}
                  disabled={isGenerating}
                  className="w-full text-left rounded-lg border border-border/50 bg-card p-2.5 text-xs text-muted-foreground hover:text-foreground hover:border-primary/50 hover:bg-secondary/40 transition-all flex items-center justify-between group disabled:opacity-50"
                >
                  <span className="font-medium text-foreground">{action.label}</span>
                  <span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    Ask ➔
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Time & Engine Capabilities Card */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs space-y-2.5">
            <span className="font-bold text-primary flex items-center gap-1.5">
              <Sparkles className="size-3.5" /> What can you say?
            </span>
            <ul className="space-y-1 text-muted-foreground leading-relaxed list-disc list-inside">
              <li>
                <strong>Timers:</strong> <em>"Set a timer for 10 minutes"</em>
              </li>
              <li>
                <strong>Stopwatch:</strong> <em>"Start stopwatch"</em>
              </li>
              <li>
                <strong>ICC Rules:</strong> <em>"Start ICC 60s over clock"</em>
              </li>
              <li>
                <strong>Live Times:</strong> <em>"What time is it in Sydney?"</em>
              </li>
              <li>
                <strong>Player Stats:</strong> <em>"Tell me about Virat Kohli"</em>
              </li>
              <li>
                <strong>Compare:</strong> <em>"Compare Rohit and Babar"</em>
              </li>
              <li>
                <strong>Strategy:</strong> <em>"Recommend Playing XI for India"</em>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Model & API Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="size-4 text-primary" /> AI Assistant Configuration
            </DialogTitle>
            <DialogDescription>
              Choose between the instant built-in CrickIQ offline engine or your own Google Gemini
              API key.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 bg-secondary/30">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold">Use Google Gemini Cloud AI</Label>
                <div className="text-[11px] text-muted-foreground">
                  Stream frontier Gemini 1.5/2.0 Flash intelligence for any question.
                </div>
              </div>
              <Switch checked={useCloudLLM} onCheckedChange={setUseCloudLLM} />
            </div>

            {useCloudLLM && (
              <div className="space-y-2">
                <Label htmlFor="gemini-key" className="text-xs">
                  Google Gemini API Key
                </Label>
                <Input
                  id="gemini-key"
                  type="password"
                  placeholder="AIzaSy..."
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  Get a free Gemini API key at{" "}
                  <a
                    href="https://aistudio.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline"
                  >
                    aistudio.google.com
                  </a>
                  . Your key is stored securely only in your browser.
                </p>
              </div>
            )}

            {!useCloudLLM && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
                <div className="font-semibold text-primary mb-1">CrickIQ Native Engine Active</div>
                Full access to 200 international players across 8 teams, matches, venues, timers,
                stopwatches, and tournament algorithms with zero latency and no external API
                required.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveSettings}>Save Configuration</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

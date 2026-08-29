"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Copy, Sparkles, X, Check } from "lucide-react";
import { toast } from "sonner";

interface VoicePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToAdd: (text: string) => void;
}

type RecordingState = "idle" | "recording" | "done";

export function VoicePanel({ isOpen, onClose, onSendToAdd }: VoicePanelProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [transcript, setTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(true);
  const [copied, setCopied] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setIsSupported(false);
    }
  }, []);

  // Reset when panel closes
  useEffect(() => {
    if (!isOpen) {
      stopRecording();
      setTranscript("");
      setRecordingState("idle");
      setCopied(false);
    }
  }, [isOpen]);

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  }, []);

  const startRecording = useCallback(() => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-IN";

    let finalTranscript = "";

    recognition.onresult = (event: any) => {
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + " ";
        } else {
          interimTranscript += result[0].transcript;
        }
      }
      setTranscript((finalTranscript + interimTranscript).trim());
    };

    recognition.onerror = () => {
      setRecordingState("done");
      stopRecording();
    };

    recognition.onend = () => {
      setRecordingState((prev) => (prev === "recording" ? "done" : prev));
    };

    recognitionRef.current = recognition;
    recognition.start();
    setRecordingState("recording");
    setTranscript("");
  }, [stopRecording]);

  const handleMicClick = () => {
    if (recordingState === "recording") {
      stopRecording();
      setRecordingState("done");
    } else {
      startRecording();
    }
  };

  const handleCopy = async () => {
    if (!transcript) return;
    await navigator.clipboard.writeText(transcript);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendToAdd = () => {
    if (!transcript) return;
    onSendToAdd(transcript.trim());
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[210] bg-background/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Bottom sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-[220] bg-card border-t border-border rounded-t-3xl shadow-zenith animate-in slide-in-from-bottom duration-300 sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl sm:mx-auto">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-4 pt-2">
          <div>
            <h2 className="text-base font-black tracking-tight">Voice to Text</h2>
            <p className="text-xs text-muted-foreground font-medium mt-0.5">
              Tap the mic and speak
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 pb-8 space-y-5">
          {!isSupported ? (
            <div className="text-center py-8 space-y-2">
              <MicOff size={32} className="mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground font-medium">
                Voice recognition isn't supported in this browser.
              </p>
              <p className="text-xs text-muted-foreground">
                Try Chrome or Safari.
              </p>
            </div>
          ) : (
            <>
              {/* Mic button */}
              <div className="flex justify-center">
                <button
                  onClick={handleMicClick}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 active:scale-95 ${
                    recordingState === "recording"
                      ? "bg-destructive text-destructive-foreground shadow-[0_0_0_0_rgba(239,68,68,0.4)]"
                      : "bg-primary text-primary-foreground shadow-lg"
                  }`}
                  style={
                    recordingState === "recording"
                      ? { animation: "mic-pulse 1.5s ease-in-out infinite" }
                      : {}
                  }
                >
                  {recordingState === "recording" ? (
                    <MicOff size={28} />
                  ) : (
                    <Mic size={28} />
                  )}
                </button>
              </div>

              {/* Status */}
              <p className="text-center text-xs font-bold text-muted-foreground uppercase tracking-widest">
                {recordingState === "idle" && "Tap to start recording"}
                {recordingState === "recording" && "Recording… tap to stop"}
                {recordingState === "done" && "Done! Review your transcript"}
              </p>

              {/* Transcript box */}
              {(transcript || recordingState !== "idle") && (
                <div className="bg-muted rounded-2xl p-4 min-h-[80px]">
                  {transcript ? (
                    <p className="text-sm font-medium text-foreground leading-relaxed">
                      {transcript}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground/60 italic">
                      Listening…
                    </p>
                  )}
                </div>
              )}

              {/* Action buttons — only shown when there's a transcript */}
              {transcript && recordingState === "done" && (
                <div className="flex gap-3">
                  <button
                    onClick={handleCopy}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-border text-sm font-bold text-muted-foreground hover:bg-muted transition-all cursor-pointer"
                  >
                    {copied ? (
                      <><Check size={15} /> Copied</>
                    ) : (
                      <><Copy size={15} /> Copy</>
                    )}
                  </button>
                  <button
                    onClick={handleSendToAdd}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-all cursor-pointer"
                  >
                    <Sparkles size={15} />
                    Use in Add →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style jsx global>{`
        @keyframes mic-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
          50% { box-shadow: 0 0 0 16px rgba(239, 68, 68, 0); }
        }
      `}</style>
    </>
  );
}

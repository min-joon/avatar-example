/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles, Download, RefreshCw, User, Image as ImageIcon, Loader2, KeyRound, X } from "lucide-react";
import {
  getApiKey as getStoredApiKey,
  setApiKey as saveStoredApiKey,
  clearApiKey,
  isValidKeyFormat,
} from "./lib/apiKey";

function ApiKeyModal({
  hasExistingKey,
  onSave,
  onCancel,
}: {
  hasExistingKey: boolean;
  onSave: (key: string) => void;
  onCancel?: () => void;
}) {
  const [tempKey, setTempKey] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);

  const handleSave = () => {
    if (!isValidKeyFormat(tempKey)) {
      setKeyError("Key should start with 'AIza'. Please check and try again.");
      return;
    }
    onSave(tempKey.trim());
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', damping: 22, stiffness: 300 }}
        className="bg-[#111111] border border-white/10 rounded-3xl p-8 w-full max-w-md space-y-6 relative"
      >
        {/* Cancel button — only shown when modifying an existing key */}
        {hasExistingKey && onCancel && (
          <button
            onClick={onCancel}
            className="absolute top-5 right-5 p-1.5 rounded-full text-white/30 hover:text-white/70 hover:bg-white/5 transition-colors"
            aria-label="Cancel"
          >
            <X size={16} />
          </button>
        )}

        {/* Icon */}
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
            <KeyRound size={28} className="text-purple-400" />
          </div>
        </div>

        {/* Title + body */}
        <div className="text-center space-y-3">
          <h2 className="text-2xl font-bold tracking-widest text-white">WELCOME CREATOR</h2>
          <p className="text-white/60 text-sm leading-relaxed">
            Please enter your{' '}
            <span className="text-white font-semibold">GOOGLE_API_KEY</span>{' '}
            to initialize the application. This key will be stored locally.
          </p>
        </div>

        {/* Input + helper */}
        <div className="space-y-3">
          <input
            type="password"
            value={tempKey}
            onChange={(e) => {
              setTempKey(e.target.value);
              setKeyError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            placeholder="Enter GOOGLE_API_KEY..."
            autoFocus
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
          />
          {keyError && (
            <p className="text-red-400 text-xs bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
              {keyError}
            </p>
          )}
          <a
            href="https://aistudio.google.com/api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs text-white/40 hover:text-purple-400 transition-colors"
          >
            Don't have an API key? Get one here →
          </a>
        </div>

        {/* Primary button */}
        <button
          onClick={handleSave}
          disabled={!isValidKeyFormat(tempKey)}
          className="w-full py-4 px-6 bg-white text-black font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
        >
          {hasExistingKey ? 'SAVE CHANGES' : 'START CREATING'}
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function App() {
  const [apiKey, setApiKey] = useState<string>(() => getStoredApiKey() ?? '');
  const [showKeyModal, setShowKeyModal] = useState<boolean>(() => !getStoredApiKey());

  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const maskedKey = apiKey ? `AIza••••${apiKey.slice(-4)}` : null;

  const handleSaveKey = (key: string) => {
    saveStoredApiKey(key);
    setApiKey(key);
    setShowKeyModal(false);
  };

  const generateAvatar = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey });

      // Enhance the prompt for better avatar results
      const enhancedPrompt = `A high-quality, detailed avatar portrait based on: ${prompt}. Professional lighting, clean background, artistic style, 4k resolution.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              text: enhancedPrompt,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1",
          },
        },
      });

      let imageUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          imageUrl = `data:image/png;base64,${base64EncodeString}`;
          break;
        }
      }

      if (imageUrl) {
        setGeneratedImage(imageUrl);
      } else {
        throw new Error("이미지를 생성하지 못했습니다. 다시 시도해주세요.");
      }
    } catch (err) {
      console.error("Generation error:", err);
      const apiErr = err as { status?: number; message?: string };
      if (
        apiErr.status === 401 ||
        apiErr.status === 403 ||
        apiErr.message?.includes('API key')
      ) {
        clearApiKey();
        setApiKey('');
        setShowKeyModal(true);
      } else {
        setError("아바타 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement("a");
    link.href = generatedImage;
    link.download = `avatar-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-purple-500/30">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full" />
      </div>

      {/* API Key badge — top-right, only when a key is stored */}
      {maskedKey && (
        <button
          onClick={() => setShowKeyModal(true)}
          className="fixed top-4 right-4 z-40 flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-white/40 hover:bg-white/10 hover:text-white/70 transition-colors"
        >
          <KeyRound size={11} />
          <span>{maskedKey}</span>
        </button>
      )}

      {/* API Key Modal */}
      <AnimatePresence>
        {showKeyModal && (
          <ApiKeyModal
            hasExistingKey={!!apiKey}
            onSave={handleSaveKey}
            onCancel={apiKey ? () => setShowKeyModal(false) : undefined}
          />
        )}
      </AnimatePresence>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-12 md:py-24 flex flex-col items-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-purple-400 text-xs font-medium mb-4">
            <Sparkles size={14} />
            <span>AI Powered Avatar Creator</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent">
            나만의 AI 아바타 만들기
          </h1>
          <p className="text-white/60 text-lg max-w-xl mx-auto">
            원하는 스타일을 텍스트로 설명해보세요. 인공지능이 당신만을 위한 특별한 아바타를 생성해 드립니다.
          </p>
        </motion.div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          {/* Left Side: Input */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            <div className="space-y-2">
              <label htmlFor="prompt" className="text-sm font-medium text-white/80 flex items-center gap-2">
                <ImageIcon size={16} />
                아바타 스타일 설명
              </label>
              <textarea
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="예: 사이버펑크 스타일의 고양이 전사, 파란색 네온 조명, 3D 렌더링"
                className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all resize-none"
              />
            </div>

            <button
              onClick={generateAvatar}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-4 px-6 bg-white text-black font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  생성 중...
                </>
              ) : (
                <>
                  <RefreshCw size={20} />
                  아바타 생성하기
                </>
              )}
            </button>

            {error && (
              <p className="text-red-400 text-sm text-center bg-red-400/10 py-2 rounded-lg border border-red-400/20">
                {error}
              </p>
            )}

            <div className="pt-4">
              <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">추천 프롬프트</h3>
              <div className="flex flex-wrap gap-2">
                {["픽사 스타일 캐릭터", "사이버펑크 전사", "수채화풍 초상화", "미니멀리스트 로고 스타일"].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setPrompt(suggestion)}
                    className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/60 hover:bg-white/10 hover:text-white transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Side: Preview */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="relative aspect-square w-full max-w-md mx-auto"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-3xl blur-2xl opacity-50" />
            <div className="relative h-full w-full bg-white/5 border border-white/10 rounded-3xl overflow-hidden flex items-center justify-center group">
              <AnimatePresence mode="wait">
                {generatedImage ? (
                  <motion.div
                    key="image"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="relative w-full h-full"
                  >
                    <img 
                      src={generatedImage} 
                      alt="Generated AI Avatar" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                      <button 
                        onClick={handleDownload}
                        className="p-3 bg-white text-black rounded-full hover:scale-110 transition-transform"
                        title="Download"
                      >
                        <Download size={24} />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center gap-4 text-white/20"
                  >
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center">
                      <User size={40} />
                    </div>
                    <p className="text-sm">생성된 아바타가 여기에 표시됩니다</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {isGenerating && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                    <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-purple-400" size={24} />
                  </div>
                  <p className="text-purple-400 font-medium animate-pulse">AI가 이미지를 그리는 중...</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 py-12 text-center text-white/20 text-xs border-t border-white/5 mt-12">
        <p>© 2026 AI Avatar Creator. Powered by Gemini 2.5 Flash Image.</p>
      </footer>
    </div>
  );
}

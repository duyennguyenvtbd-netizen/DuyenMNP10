import React from 'react';
import { useState, useCallback } from 'react';
import { ActivityType, ProgressEntry } from './types';
import { Icon } from './components/Icon';
import PictureCommunication from './components/PictureCommunication';
import EmotionRecognition from './components/EmotionRecognition';
import SpeechPractice from './components/SpeechPractice';
import Conversation from './components/Conversation';
import ProgressReport from './components/ProgressReport';
// Fix: Use import instead of require.
import { geminiService } from './services/geminiService';

// Audio decoding utilities (required for Gemini TTS)
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Create a single, shared AudioContext instance to improve performance.
// This avoids the overhead of creating/destroying the context for each sound.
let audioContext: AudioContext | null = null;
const getAudioContext = () => {
  if (!audioContext || audioContext.state === 'closed') {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }
  // On some browsers, the AudioContext may start suspended and needs to be resumed by a user gesture.
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
};


const TABS = {
  PICTURE: 'Giao tiếp hình ảnh',
  EMOTION: 'Nhận diện cảm xúc',
  SPEECH: 'Luyện nói',
  CONVERSATION: 'Hội thoại',
  REPORT: 'Báo cáo',
};

const TAB_CONFIG = {
  [TABS.PICTURE]: { icon: "M3.75 6A2.25 2.25 0 016 3.75h12A2.25 2.25 0 0120.25 6v12A2.25 2.25 0 0118 20.25H6A2.25 2.25 0 013.75 18V6zM16.5 8.25a.75.75 0 00-1.5 0v5.25a.75.75 0 001.5 0V8.25zM12 9.75a.75.75 0 00-1.5 0v3.75a.75.75 0 001.5 0V9.75zM8.25 12a.75.75 0 00-1.5 0v1.5a.75.75 0 001.5 0v-1.5z", color: 'blue' },
  [TABS.EMOTION]: { icon: "M15.182 15.182a4.5 4.5 0 01-6.364 0 4.5 4.5 0 010-6.364l4.95-4.95a4.5 4.5 0 016.364 0l-1.518 1.518-3.982-3.982 1.518-1.518a6.75 6.75 0 00-9.546 0 6.75 6.75 0 000 9.546l4.95 4.95a6.75 6.75 0 009.546 0l-1.518-1.518 3.982 3.982-1.518 1.518z", color: 'teal' },
  [TABS.SPEECH]: { icon: "M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4zM3 8a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM7 12a4 4 0 00-4 4v1a1 1 0 001 1h10a1 1 0 001-1v-1a4 4 0 00-4-4H7z", color: 'purple' },
  [TABS.CONVERSATION]: { icon: "M8.625 12a.375.375 0 01.375.375v3.375c0 .207.168.375.375.375h3.75a.375.375 0 01.375-.375V12a.375.375 0 01.375-.375h1.5a.375.375 0 01.375.375v3.75a1.875 1.875 0 01-1.875 1.875H9.375A1.875 1.875 0 017.5 16.125V12a.375.375 0 01.375-.375h.75zM16.125 12a.375.375 0 01.375-.375h.75a.375.375 0 01.375.375v3.375c0 .207.168.375.375.375h3.75a.375.375 0 01.375-.375V12a.375.375 0 01.375-.375h1.5a.375.375 0 01.375.375v3.75a1.875 1.875 0 01-1.875 1.875h-4.125a1.875 1.875 0 01-1.875-1.875V12z", color: 'orange' },
  [TABS.REPORT]: { icon: "M3.375 3C2.339 3 1.5 3.84 1.5 4.875v14.25C1.5 20.16 2.339 21 3.375 21h17.25c1.035 0 1.875-.84 1.875-1.875V4.875C22.5 3.84 21.661 3 20.625 3H3.375zM9 16.5a.75.75 0 001.5 0v-2.25a.75.75 0 00-1.5 0v2.25zM12.75 16.5a.75.75 0 001.5 0v-4.5a.75.75 0 00-1.5 0v4.5zM16.5 16.5a.75.75 0 001.5 0V9a.75.75 0 00-1.5 0v7.5z", color: 'green' },
};


export default function App() {
  const [activeTab, setActiveTab] = useState(TABS.PICTURE);
  const [progress, setProgress] = useState<ProgressEntry[]>([]);

  const handleAddActivity = useCallback((entry: ProgressEntry) => {
    setProgress(prev => [...prev, entry]);
  }, []);

  const playAudio = useCallback(async (base64Audio: string): Promise<void> => {
    if (!base64Audio) return;

    return new Promise(async (resolve, reject) => {
        try {
            const outputAudioContext = getAudioContext();
            const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputAudioContext,
                24000,
                1
            );
            const source = outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputAudioContext.destination);
            source.onended = () => {
                resolve();
            };
            source.start();
        } catch (error) {
            console.error("Error playing audio:", error);
            reject(error);
        }
    });
  }, []);

  const speak = useCallback(async (text: string): Promise<void> => {
    const base64Audio = await geminiService.textToSpeech(text);
    if (base64Audio) {
      await playAudio(base64Audio);
    }
  }, [playAudio]);


  const renderContent = () => {
    switch (activeTab) {
      case TABS.PICTURE:
        return <PictureCommunication onActivity={handleAddActivity} speak={speak} playAudio={playAudio} />;
      case TABS.EMOTION:
        return <EmotionRecognition onActivity={handleAddActivity} speak={speak} />;
      case TABS.SPEECH:
        return <SpeechPractice onActivity={handleAddActivity} speak={speak} />;
      case TABS.CONVERSATION:
        return <Conversation onActivity={handleAddActivity} speak={speak} />;
      case TABS.REPORT:
        return <ProgressReport progress={progress} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-sky-100 font-sans text-gray-800">
      <div className="container mx-auto p-4 max-w-4xl">
        <header className="text-center my-6">
          <h1 className="text-4xl font-extrabold text-blue-700 tracking-tight">
            Bạn Nói Cùng Bé
          </h1>
          <p className="text-lg text-gray-600 mt-2">AI Hỗ trợ Giao tiếp cho Trẻ</p>
        </header>

        <nav className="flex flex-wrap justify-center gap-2 sm:gap-4 mb-8">
          {Object.values(TABS).map(tab => {
            const config = TAB_CONFIG[tab as keyof typeof TAB_CONFIG];
            const isActive = activeTab === tab;
            const colorClasses = {
                blue: 'bg-blue-500 text-white',
                teal: 'bg-teal-500 text-white',
                purple: 'bg-purple-500 text-white',
                orange: 'bg-orange-500 text-white',
                green: 'bg-green-500 text-white',
            };
            const hoverClasses = {
                blue: 'hover:bg-blue-600',
                teal: 'hover:bg-teal-600',
                purple: 'hover:bg-purple-600',
                orange: 'hover:bg-orange-600',
                green: 'hover:bg-green-600',
            };
            const ringClasses = {
                blue: 'focus:ring-blue-300',
                teal: 'focus:ring-teal-300',
                purple: 'focus:ring-purple-300',
                orange: 'focus:ring-orange-300',
                green: 'focus:ring-green-300',
            }

            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-semibold shadow-md transition-all transform hover:scale-105 focus:outline-none focus:ring-4 ${
                  isActive ? colorClasses[config.color as keyof typeof colorClasses] : `bg-white text-gray-700 ${hoverClasses[config.color as keyof typeof hoverClasses]}`
                } ${ringClasses[config.color as keyof typeof ringClasses]}`}
              >
                <Icon path={config.icon} className="w-5 h-5" />
                <span className="hidden sm:inline">{tab}</span>
              </button>
            )
          })}
        </nav>

        <main>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
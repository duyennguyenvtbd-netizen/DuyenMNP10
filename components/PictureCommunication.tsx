import React, { useState, useEffect } from 'react';
import type { ActivityType, ProgressEntry } from '../types';
import { geminiService } from '../services/geminiService';

interface PictureCommunicationProps {
  onActivity: (entry: ProgressEntry) => void;
  speak: (text: string) => void;
  playAudio: (base64: string) => Promise<void>;
}

const EatIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-14 h-14" viewBox="0 0 64 64">
        {/* Head */}
        <circle cx="32" cy="28" r="14" fill="#ffdeaa"/>
        <path d="M20,18 C22,12 42,12 44,18 Q46,28 32,30 Q18,28 20,18 Z" fill="#6b4f3a"/>
        {/* Eyes */}
        <circle cx="27" cy="28" r="1.5" fill="#333"/>
        <circle cx="37" cy="28" r="1.5" fill="#333"/>
        {/* Blushes */}
        <circle cx="23" cy="32" r="3" fill="#ffc0cb" opacity="0.7"/>
        <circle cx="41" cy="32" r="3" fill="#ffc0cb" opacity="0.7"/>
        
        {/* Body */}
        <path d="M22,42 L18,58 H46 L42,42 Z" fill="#89cff0"/>
        
        {/* Left Arm (down) */}
        <path d="M22,43 C 20,48 24,52 26,50" stroke="#ffdeaa" strokeWidth="6" fill="none" strokeLinecap="round"/>

        {/* --- Action part --- */}
        {/* Open Mouth */}
        <path d="M29,35 C30,37 34,37 35,35 L 32 35 Z" fill="#a52a2a"/>
        {/* Right Arm (up) */}
        <path d="M42,43 C 38,36 33,36 31,38" stroke="#ffdeaa" strokeWidth="6" fill="none" strokeLinecap="round"/>
        {/* Cake */}
        <path d="M30,34 L36,32 L34,38 Z" fill="#f0c07a"/>
        <path d="M30,34 C 33,31 36,32 36,32" stroke="#d6a560" strokeWidth="2" fill="none"/>
        {/* Right Hand */}
        <circle cx="32" cy="39" r="4.5" fill="#ffdeaa"/>
    </svg>
);


const DrinkIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-14 h-14" viewBox="0 0 64 64">
        {/* Head */}
        <circle cx="32" cy="28" r="14" fill="#ffdeaa"/>
        <path d="M20,18 C22,12 42,12 44,18 Q46,28 32,30 Q18,28 20,18 Z" fill="#6b4f3a"/>
        {/* Eyes */}
        <circle cx="27" cy="28" r="1.5" fill="#333"/>
        <circle cx="37" cy="28" r="1.5" fill="#333"/>
        {/* Blushes */}
        <circle cx="23" cy="32" r="3" fill="#ffc0cb" opacity="0.7"/>
        <circle cx="41" cy="32" r="3" fill="#ffc0cb" opacity="0.7"/>
        {/* Mouth */}
        <path d="M30,35 a2,2 0 0,0 4,0" fill="none" stroke="#a52a2a" strokeWidth="1.5" strokeLinecap="round"/>
        
        {/* Body */}
        <path d="M22,42 L18,58 H46 L42,42 Z" fill="#89cff0"/>
        
        {/* Cup */}
        <rect x="26" y="38" width="12" height="12" rx="2" fill="#a7d8de"/>
        <rect x="26" y="38" width="12" height="4" fill="#fff" fillOpacity="0.5"/>

        {/* Arms and Hands */}
        <path d="M22,43 C 24,38 28,38 29,40" stroke="#ffdeaa" strokeWidth="6" fill="none" strokeLinecap="round"/>
        <path d="M42,43 C 40,38 36,38 35,40" stroke="#ffdeaa" strokeWidth="6" fill="none" strokeLinecap="round"/>
        <circle cx="28" cy="44" r="4" fill="#ffdeaa"/>
        <circle cx="36" cy="44" r="4" fill="#ffdeaa"/>
    </svg>
);


const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-14 h-14" viewBox="0 0 64 64">
        {/* Boy sitting */}
        {/* Body/T-shirt */}
        <path d="M22,38 C 20,48 24,58 32,58 C 40,58 44,48 42,38 Z" fill="#90ee90"/>
        {/* Head */}
        <circle cx="32" cy="28" r="14" fill="#ffdeaa"/>
        <path d="M20,18 C22,12 42,12 44,18 Q46,28 32,30 Q18,28 20,18 Z" fill="#6b4f3a"/>
        {/* Eyes (happy) */}
        <path d="M26,28 C 27,26 29,26 30,28" stroke="#333" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        <path d="M34,28 C 35,26 37,26 38,28" stroke="#333" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        {/* Mouth */}
        <path d="M29,34 a3,3 0 0,0 6,0" fill="none" stroke="#a52a2a" strokeWidth="1.5" strokeLinecap="round"/>
        
        {/* Arms */}
        <path d="M22,40 C 18,45 22,50 25,48" stroke="#ffdeaa" strokeWidth="6" fill="none" strokeLinecap="round"/>
        <path d="M42,40 C 46,45 42,50 39,48" stroke="#ffdeaa" strokeWidth="6" fill="none" strokeLinecap="round"/>

        {/* Toy Car */}
        <g transform="translate(5, 5)">
            <rect x="35" y="45" width="18" height="8" rx="2" fill="#ff6b6b"/>
            <path d="M37,45 L40,41 H49 L52,45" fill="#e55050"/>
            <circle cx="39" cy="54" r="3" fill="#555"/>
            <circle cx="49" cy="54" r="3" fill="#555"/>
        </g>
    </svg>
);

const items: { name: string; icon: React.ReactNode; value: string }[] = [
  { name: 'Ăn', icon: <EatIcon />, value: 'ăn bánh' },
  { name: 'Uống', icon: <DrinkIcon />, value: 'uống nước' },
  { name: 'Chơi', icon: <PlayIcon />, value: 'chơi ô tô' },
  { name: 'Đi vệ sinh', icon: '🚽', value: 'đi vệ sinh' },
  { name: 'Mệt', icon: '😴', value: 'con mệt' },
  { name: 'Vui', icon: '😄', value: 'con vui' },
  { name: 'Buồn', icon: '😢', value: 'con buồn' },
  { name: 'Ôm', icon: '🤗', value: 'ôm một cái' },
];

const generateResponseTextForItem = (item: { name: string; value: string }) => {
    let responseText = '';
    switch (item.name) {
        case 'Ăn':
            responseText = "Khi con đói bụng, con hãy nói với ba mẹ: 'Con muốn ăn'.";
            break;
        case 'Uống':
            responseText = "Khi con khát nước, con hãy nói với ba mẹ: 'Con muốn uống nước'.";
            break;
        case 'Chơi':
            responseText = `Khi con muốn ${item.value}, con hãy nói với ba mẹ: 'Con muốn ${item.value}'.`;
            break;
        case 'Đi vệ sinh':
            responseText = "Khi con cần đi vệ sinh, con hãy nói với ba mẹ: 'Con muốn đi vệ sinh'.";
            break;
        case 'Mệt':
            responseText = "Khi con cảm thấy mệt, cần nghỉ ngơi, con hãy nói với ba mẹ: 'Con mệt'.";
            break;
        case 'Vui':
            responseText = "Khi con cảm thấy vui, con hãy nói với ba mẹ: 'Con vui'.";
            break;
        case 'Buồn':
            responseText = "Khi con cảm thấy buồn, con hãy nói với ba mẹ: 'Con buồn'.";
            break;
        case 'Ôm':
            responseText = "Khi con muốn được ôm, con hãy nói với ba mẹ: 'Con muốn ôm'.";
            break;
        default:
            responseText = `Con đã chọn hình '${item.name}'.`;
            break;
    }
    return responseText;
};


const PictureCommunication: React.FC<PictureCommunicationProps> = ({ onActivity, speak, playAudio }) => {
  const [audioCache, setAudioCache] = useState<Record<string, string>>({});

  useEffect(() => {
    const preloadAudio = async () => {
      const cache: Record<string, string> = {};
      await Promise.all(items.map(async (item) => {
        const responseText = generateResponseTextForItem(item);
        try {
          const base64Audio = await geminiService.textToSpeech(responseText);
          if (base64Audio) {
            cache[item.name] = base64Audio;
          }
        } catch (error) {
          console.error(`Failed to preload audio for "${item.name}":`, error);
        }
      }));
      setAudioCache(cache);
    };
    preloadAudio();
  }, []);

  const handleItemClick = (item: { name: string; icon: React.ReactNode; value: string }) => {
    onActivity({
      type: 'Giao tiếp hình ảnh' as ActivityType,
      value: item.name,
      timestamp: new Date(),
    });

    const cachedAudio = audioCache[item.name];
    if (cachedAudio) {
      playAudio(cachedAudio);
    } else {
      const responseText = generateResponseTextForItem(item);
      speak(responseText);
    }
  };

  return (
    <div className="p-6 bg-white rounded-2xl shadow-lg">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-6">Con muốn nói gì?</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {items.map((item) => (
          <button
            key={item.name}
            onClick={() => handleItemClick(item)}
            className="flex flex-col items-center justify-center p-4 bg-blue-100 rounded-xl shadow-md hover:bg-blue-200 focus:outline-none focus:ring-4 focus:ring-blue-300 transition-transform transform hover:scale-105"
          >
            <div className="h-14 w-14 flex items-center justify-center mb-2 text-5xl">
                {typeof item.icon === 'string' ? <span>{item.icon}</span> : item.icon}
            </div>
            <span className="text-lg font-semibold text-blue-800">{item.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default PictureCommunication;

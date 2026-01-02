// Fix: Import useRef
import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { ActivityType, ProgressEntry } from '../types';
// Fix: Use import instead of require
import { geminiService } from '../services/geminiService';
import Confetti from './Confetti';

interface SpeechPracticeProps {
  onActivity: (entry: ProgressEntry) => void;
  speak: (text: string) => Promise<void>;
}

const MicrophoneIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-20 h-20 text-purple-600">
        <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4z" />
        <path d="M3 8a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
        <path d="M7 12a4 4 0 00-4 4v1a1 1 0 001 1h10a1 1 0 001-1v-1a4 4 0 00-4-4H7z" />
    </svg>
);

// Updated and expanded word list with "Mẹ" first, and now includes longer sentences.
const words = [
    'Mẹ', 
    'Ba', 
    'Ông', 
    'Bà', 
    'Con cá', 
    'Con chó', 
    'Con mèo', 
    'Quả táo', 
    'Con voi', 
    'Xe đạp',
    'Con yêu mẹ',
    'Bé muốn uống sữa',
    'Quả bóng màu đỏ',
    'Con cá sống ở dưới nước'
];


type Status = 'IDLE' | 'SPEAKING' | 'LISTENING';

const SpeechPractice: React.FC<SpeechPracticeProps> = ({ onActivity, speak }) => {
  const [targetWord, setTargetWord] = useState(words[0]);
  const [status, setStatus] = useState<Status>('IDLE');
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);
  const [isWordCorrect, setIsWordCorrect] = useState(false);
  const [hasPermission, setHasPermission] = useState(true);
  
  const recognitionRef = useRef<any | null>(null);

  // This function contains the logic for handling any recognition failure (error or timeout)
  const handleRecognitionFailure = useCallback(async (errorMessage: string) => {
      // Combine the error message and the re-prompt into a single audio clip for better responsiveness.
      const combinedMessage = `${errorMessage} Cùng đọc lại nhé: ${targetWord}`;
      setFeedback(errorMessage); // Keep UI feedback concise
      setStatus('SPEAKING');
      try {
        await speak(combinedMessage);
      } catch (error) {
        console.error("Error during speech for failure handling:", error);
      } finally {
        // Transition back to listening for another attempt
        setTranscript(''); // Clear previous attempt
        setStatus('LISTENING');
      }
  }, [speak, targetWord]);


  // Setup speech recognition instance
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setFeedback("Trình duyệt của bạn không hỗ trợ nhận dạng giọng nói.");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    
    recognition.onresult = (event: any) => {
      const currentTranscript = event.results[0][0].transcript;
      setTranscript(currentTranscript);
      
      const cleanTranscript = currentTranscript.toLowerCase().trim().replace(/[.,?]/g, '');
      const cleanTargetWord = targetWord.toLowerCase().trim();
      const isCorrect = cleanTranscript.includes(cleanTargetWord);

      onActivity({
        type: 'Luyện nói' as ActivityType,
        value: `"${targetWord}" | Attempt: "${currentTranscript}" | Result: ${isCorrect ? 'Correct' : 'Incorrect'}`,
        timestamp: new Date()
      });
      
      setStatus('SPEAKING'); // Transition to speaking for feedback
      if (isCorrect) {
        setIsWordCorrect(true);
        const successFeedback = 'Giỏi quá, con đã đọc đúng rồi!';
        setFeedback(successFeedback);
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
        speak(successFeedback).finally(() => {
          setStatus('IDLE'); // Finish the turn
        });
      } else {
        const retryPrompt = `Con cố gắng lên, sắp được rồi! Cùng đọc lại nhé: ${targetWord}`;
        setFeedback('Con cố gắng lên, sắp được rồi!');
        speak(retryPrompt).finally(() => {
            setTranscript(''); // Clear UI for the next attempt
            setStatus('LISTENING'); // Go back to listening
        });
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'aborted') {
        return; // This is intentional, so we ignore it.
      }
      console.error('Speech recognition error:', event.error);
      
      if (event.error === 'not-allowed') {
          setHasPermission(false);
          setFeedback("Microphone chưa được cho phép. Con nhờ ba mẹ bật lên trong cài đặt trình duyệt nhé.");
          setStatus('IDLE');
          return; // Stop processing here for permission error
      }

      let errorMessage = "Có lỗi xảy ra, con thử lại sau nhé.";
      if (event.error === 'no-speech') {
        errorMessage = "Bé Bot không nghe thấy con nói. Con hãy thử nói to và rõ hơn nhé.";
      } else if (event.error === 'network') {
        errorMessage = "Có lỗi mạng rồi, con hãy kiểm tra lại nhé.";
      }
      // Check the status before handling the error to avoid double-triggers
      setStatus(currentStatus => {
          if (currentStatus === 'LISTENING') {
              handleRecognitionFailure(errorMessage);
              return 'SPEAKING'; // The failure handler will manage the next state
          }
          return currentStatus;
      });
    };
    
    recognition.onend = () => {
        // This is a failsafe. If recognition ends while we are in the LISTENING state,
        // it means it timed out without an error. We treat this as 'no-speech'.
        setStatus(currentStatus => {
            if (currentStatus === 'LISTENING') {
                handleRecognitionFailure("Bé Bot không nghe thấy con nói. Con hãy thử nói to và rõ hơn nhé.");
                return 'SPEAKING'; // The failure handler will manage the next state
            }
            return currentStatus; // No change if not in listening state
        });
    };
    
    recognitionRef.current = recognition;

    return () => {
      recognitionRef.current?.abort();
    };
  }, [onActivity, speak, targetWord, handleRecognitionFailure]);

  // This effect is the state machine controller for the recognition hardware.
  useEffect(() => {
    if (!recognitionRef.current) return;

    if (status === 'LISTENING') {
      try {
        recognitionRef.current.start();
      } catch (e) {
        // This can happen if start() is called while it's already running.
        console.warn("Could not start recognition (it may already be active):", e);
      }
    } else {
      // For any other state (IDLE, SPEAKING), make sure recognition is stopped.
      recognitionRef.current.abort();
    }
  }, [status]);

  const runPracticeFlow = useCallback(async () => {
    // Reset state for the new word/attempt
    setHasPermission(true);
    setIsWordCorrect(false);
    setTranscript('');
    setFeedback('');
    setShowConfetti(false);
    
    setStatus('SPEAKING'); // Start by speaking the prompt
    try {
      await speak(`Con hãy đọc to từ này nhé: ${targetWord}`);
    } catch (error) {
      console.error("Error speaking prompt:", error);
      setFeedback("Có lỗi khi phát âm thanh.");
    } finally {
      setStatus('LISTENING'); // Then, transition to listening
    }
  }, [targetWord, speak]);


  // This effect starts the flow when a new word is selected.
  useEffect(() => {
    runPracticeFlow();
  }, [targetWord, runPracticeFlow]);

  const changeWord = () => {
    if (status !== 'IDLE' || !isWordCorrect) return;
    const currentIndex = words.indexOf(targetWord);
    const nextIndex = (currentIndex + 1) % words.length;
    setTargetWord(words[nextIndex]);
  };
  
  const isBusy = status !== 'IDLE';

  const statusRingClass = {
    LISTENING: 'ring-red-500 animate-pulse',
    SPEAKING: 'ring-yellow-500',
    IDLE: 'ring-purple-500'
  }[status];

  return (
    <div className="p-6 bg-white rounded-2xl shadow-lg text-center relative overflow-hidden">
      {showConfetti && <Confetti />}
      <h2 className="text-2xl font-bold text-purple-600 mb-4">Con tập nói nhé</h2>

      {!hasPermission ? (
        <div className="my-6 p-8 bg-red-50 rounded-lg">
            <p className="text-xl font-semibold text-red-700">{feedback}</p>
            <button 
                onClick={runPracticeFlow} 
                className="mt-4 px-6 py-2 bg-purple-500 text-white font-bold rounded-lg hover:bg-purple-600"
            >
                Thử lại
            </button>
        </div>
      ) : (
        <>
            <div className="my-6 p-8 bg-purple-100 rounded-lg">
                <p className="text-5xl font-bold text-purple-800">{targetWord}</p>
            </div>
            <div
                className={`w-36 h-36 rounded-full flex items-center justify-center mx-auto transition-colors shadow-lg bg-purple-100 ring-8 ${statusRingClass}`}
            >
                <MicrophoneIcon />
            </div>
            <button 
                onClick={changeWord} 
                disabled={isBusy || !isWordCorrect} 
                className="mt-4 text-purple-600 hover:underline disabled:text-gray-400 disabled:cursor-not-allowed disabled:no-underline"
            >
                Đổi từ khác
            </button>
            
            {transcript && <p className="mt-4 text-gray-600">Con nói: "{transcript}"</p>}
            {feedback && <p className="mt-2 text-2xl font-semibold text-purple-700">{feedback}</p>}
        </>
      )}
    </div>
  );
};

export default SpeechPractice;

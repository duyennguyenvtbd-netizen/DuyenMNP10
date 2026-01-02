import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { ActivityType, ProgressEntry } from '../types';
import { geminiService } from '../services/geminiService';

interface EmotionRecognitionProps {
  onActivity: (entry: ProgressEntry) => void;
  speak: (text: string) => void;
}

const emotionEmojis: { [key: string]: string } = {
  happy: '😄',
  sad: '😢',
  angry: '😠',
  surprised: '😮',
  neutral: '😐',
  unknown: '🤔',
};

const EmotionRecognition: React.FC<EmotionRecognitionProps> = ({ onActivity, speak }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ emotion: string; suggestion: string } | null>(null);
  const [hasPermission, setHasPermission] = useState(true); // Assume true initially, verify in useEffect
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    // Clear previous state
    setCameraError(null);
    setIsCameraReady(false);
    
    // Stop any existing stream
    if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasPermission(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      setHasPermission(false);
      setIsCameraReady(false);
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          setCameraError("Bạn đã chặn quyền truy cập camera. Vui lòng cho phép trong cài đặt trình duyệt và thử lại.");
      } else {
          setCameraError("Không thể truy cập camera. Vui lòng kiểm tra thiết bị và thử lại.");
      }
    }
  }, []);
  
  // Effect to start camera on mount and handle video readiness
  useEffect(() => {
    startCamera();
    
    const video = videoRef.current;
    
    const handleCanPlay = () => {
        setIsCameraReady(true);
    };

    video?.addEventListener('canplay', handleCanPlay);

    // Cleanup
    return () => {
      video?.removeEventListener('canplay', handleCanPlay);
      if (video && video.srcObject) {
        const stream = video.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [startCamera]);

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !isCameraReady) {
      console.error("Capture attempted when camera is not ready.");
      const suggestion = "Camera chưa sẵn sàng. Vui lòng đợi một lát rồi thử lại.";
      setResult({ emotion: "unknown", suggestion });
      setIsLoading(false);
      speak(suggestion);
      return;
    }

    setIsLoading(true);
    setResult(null);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    const base64Image = dataUrl.split(',')[1];
    
    if (!base64Image || base64Image.length < 1000) {
        console.error("Failed to capture a valid image.");
        const suggestion = "Không thể chụp ảnh. Vui lòng thử lại ở nơi có đủ sáng.";
        setResult({ emotion: "unknown", suggestion });
        setIsLoading(false);
        speak(suggestion);
        return;
    }

    const analysisResult = await geminiService.analyzeEmotionFromImage(base64Image);
    setResult(analysisResult);
    setIsLoading(false);
    
    if (analysisResult.emotion !== 'unknown') {
      onActivity({
        type: 'Nhận diện cảm xúc' as ActivityType,
        value: analysisResult.emotion,
        timestamp: new Date(),
      });
    }
    speak(analysisResult.suggestion);
  }, [onActivity, speak, isCameraReady]);

  // Countdown effect
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      captureAndAnalyze();
      return;
    }
    const timerId = setTimeout(() => {
      setCountdown(c => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timerId);
  }, [countdown, captureAndAnalyze]);

  const handleScanEmotion = () => {
    if (isLoading || countdown !== null || !hasPermission || !isCameraReady) return;
    setResult(null);
    setCountdown(3);
  };

  const getButtonText = () => {
    if (countdown !== null) return countdown;
    if (isLoading) return 'Đang phân tích...';
    if (!hasPermission) return 'Cần cấp quyền Camera';
    if (!isCameraReady) return 'Camera đang tải...';
    return 'Xem cảm xúc';
  };

  return (
    <div className="p-6 bg-white rounded-2xl shadow-lg text-center">
      <h2 className="text-2xl font-bold text-teal-600 mb-4">Cảm xúc của con</h2>
      <div className="relative w-full max-w-md mx-auto aspect-video bg-gray-200 rounded-lg overflow-hidden shadow-inner mb-4">
        {hasPermission ? (
            <>
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform -scale-x-100"></video>
                { !isCameraReady && 
                    <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
                        <p className="text-white text-lg">Đang khởi động camera...</p>
                    </div>
                }
            </>
        ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 p-4 text-center">
                <p className="mb-2">{cameraError || "Vui lòng cấp quyền camera để sử dụng tính năng này."}</p>
                <button onClick={startCamera} className="px-3 py-1 bg-teal-500 text-white rounded">
                    Thử cấp quyền lại
                </button>
            </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden"></canvas>
      <button
        onClick={handleScanEmotion}
        disabled={isLoading || !hasPermission || !isCameraReady || countdown !== null}
        className="w-full max-w-md mx-auto px-6 py-3 bg-teal-500 text-white font-bold text-lg rounded-lg shadow-md hover:bg-teal-600 focus:outline-none focus:ring-4 focus:ring-teal-300 transition-all disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        {getButtonText()}
      </button>
      {result && (
        <div className="mt-6 p-4 bg-teal-50 rounded-lg">
          <div className="text-6xl mb-2">{emotionEmojis[result.emotion]}</div>
          <p className="text-xl text-teal-800 font-semibold">{result.suggestion}</p>
        </div>
      )}
    </div>
  );
};

export default EmotionRecognition;

import React, { useMemo } from 'react';

const Confetti: React.FC = () => {
  const confettiPieces = useMemo(() => {
    const pieces = [];
    const numPieces = 70; 
    const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4caf50', '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800', '#ff5722'];
    
    for (let i = 0; i < numPieces; i++) {
      pieces.push({
        color: colors[Math.floor(Math.random() * colors.length)],
        left: `${Math.random() * 100}%`,
        animationDuration: `${Math.random() * 2 + 3}s`, // 3-5 seconds
        animationDelay: `${Math.random() * 2}s`, // 0-2 second delay
        transform: `rotate(${Math.random() * 360}deg)`,
        opacity: Math.random() * 0.5 + 0.5, // 0.5 - 1.0
        width: `${Math.floor(Math.random() * 8 + 8)}px`, // 8-16px
      });
    }
    return pieces;
  }, []);

  return (
    <>
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
        {confettiPieces.map((piece, index) => (
          <div
            key={index}
            className="absolute animate-fall rounded-full"
            style={{
              backgroundColor: piece.color,
              left: piece.left,
              animationDuration: piece.animationDuration,
              animationDelay: piece.animationDelay,
              transform: piece.transform,
              top: '-20px',
              opacity: piece.opacity,
              width: piece.width,
              height: piece.width, // make it square
            }}
          />
        ))}
      </div>
      <style>
        {`
          @keyframes fall {
            0% { 
              transform: translateY(0) rotate(0); 
              opacity: 1; 
            }
            100% { 
              transform: translateY(100vh) rotate(720deg); 
              opacity: 0; 
            }
          }
          .animate-fall {
            animation-name: fall;
            animation-timing-function: linear;
            animation-iteration-count: 1;
            will-change: transform, opacity;
          }
        `}
      </style>
    </>
  );
};

export default Confetti;

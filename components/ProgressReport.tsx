
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ActivityType, ProgressEntry } from '../types';

interface ProgressReportProps {
  progress: ProgressEntry[];
}

const ProgressReport: React.FC<ProgressReportProps> = ({ progress }) => {
  const processData = () => {
    const counts = {
      [ActivityType.Picture]: 0,
      [ActivityType.Emotion]: 0,
      [ActivityType.Speech]: 0,
      [ActivityType.Conversation]: 0,
    };

    progress.forEach(entry => {
      if (counts.hasOwnProperty(entry.type)) {
        counts[entry.type]++;
      }
    });

    return Object.entries(counts).map(([name, value]) => ({ name, 'Số lần': value }));
  };

  const data = processData();

  return (
    <div className="p-6 bg-white rounded-2xl shadow-lg">
      <h2 className="text-2xl font-bold text-green-600 mb-6 text-center">Báo cáo tiến bộ</h2>
      {progress.length > 0 ? (
        <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
                <BarChart
                data={data}
                margin={{
                    top: 5,
                    right: 20,
                    left: -10,
                    bottom: 5,
                }}
                >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Số lần" fill="#10B981" />
                </BarChart>
            </ResponsiveContainer>
        </div>
      ) : (
        <p className="text-center text-gray-500 mt-8">Chưa có hoạt động nào được ghi lại.</p>
      )}
       <div className="mt-6">
            <h3 className="text-lg font-semibold text-green-700 mb-2">Nhật ký hoạt động</h3>
            <ul className="max-h-60 overflow-y-auto bg-green-50 p-3 rounded-lg">
                {[...progress].reverse().map((entry, index) => (
                    <li key={index} className="text-gray-700 border-b border-green-200 py-1">
                        {entry.timestamp.toLocaleTimeString('vi-VN')}: <strong>{entry.type}</strong> - "{entry.value}"
                    </li>
                ))}
            </ul>
        </div>
    </div>
  );
};

export default ProgressReport;

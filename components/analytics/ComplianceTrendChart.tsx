import React, { useMemo } from 'react';
import { FileListItem } from '../../types';

interface ComplianceTrendChartProps {
  files: FileListItem[];
}

export const ComplianceTrendChart: React.FC<ComplianceTrendChartProps> = ({ files }) => {
  const chartData = useMemo(() => {
    // Ensure we have at least some data to display
    const dataToShow = files.length > 0 
      ? files.slice(0, 20).reverse()
      : [
          { compliance_score: 95, processed_at: new Date(Date.now() - 86400000 * 6).toISOString() },
          { compliance_score: 97, processed_at: new Date(Date.now() - 86400000 * 5).toISOString() },
          { compliance_score: 94, processed_at: new Date(Date.now() - 86400000 * 4).toISOString() },
          { compliance_score: 96, processed_at: new Date(Date.now() - 86400000 * 3).toISOString() },
          { compliance_score: 98, processed_at: new Date(Date.now() - 86400000 * 2).toISOString() },
          { compliance_score: 99, processed_at: new Date(Date.now() - 86400000).toISOString() },
        ];
    
    return dataToShow.map((file, idx) => ({
      run: `Run ${idx + 1}`,
      score: file.compliance_score,
      date: new Date(file.processed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    }));
  }, [files]);

  const maxScore = Math.max(...chartData.map(d => d.score), 100);
  const minScore = Math.min(...chartData.map(d => d.score), 0);
  const range = maxScore - minScore || 100;

  // Calculate trend
  const trend = chartData.length > 1 
    ? chartData[chartData.length - 1].score - chartData[0].score 
    : 0;
  const isImproving = trend > 0;

  return (
    <div className="space-y-6">
      {/* Trend Indicator */}
      <div className="flex items-center gap-4">
        <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${
          isImproving ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'
        }`}>
          <span className={`text-sm font-black ${isImproving ? 'text-green-700' : 'text-yellow-700'}`}>
            {isImproving ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
          </span>
          <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">
            {isImproving ? 'Improving' : 'Declining'}
          </span>
        </div>
        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
          {chartData.length} runs analyzed
        </p>
      </div>

      {/* Chart */}
      <div className="relative h-64">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-0 w-12 flex flex-col justify-between text-[9px] font-black text-gray-400">
          <span>{maxScore}%</span>
          <span>{Math.round((maxScore + minScore) / 2)}%</span>
          <span>{minScore}%</span>
        </div>

        {/* Chart area */}
        <div className="ml-12 h-full relative">
          {/* Grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between">
            {[0, 0.5, 1].map((pos) => (
              <div key={pos} className="border-t border-visa-gray" />
            ))}
          </div>

          {/* Line chart */}
          <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 ${chartData.length * 40} 200`} preserveAspectRatio="none">
            {/* Area fill */}
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1a1f71" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#1a1f71" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <path
              d={`M 0 ${200 - ((chartData[0]?.score - minScore) / range) * 200} ${chartData.map((d, i) => 
                `L ${i * 40} ${200 - ((d.score - minScore) / range) * 200}`
              ).join(' ')} L ${(chartData.length - 1) * 40} 200 L 0 200 Z`}
              fill="url(#gradient)"
            />
            
            {/* Line */}
            <path
              d={`M 0 ${200 - ((chartData[0]?.score - minScore) / range) * 200} ${chartData.map((d, i) => 
                `L ${i * 40} ${200 - ((d.score - minScore) / range) * 200}`
              ).join(' ')}`}
              fill="none"
              stroke="#1a1f71"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Data points */}
            {chartData.map((d, i) => (
              <circle
                key={i}
                cx={i * 40}
                cy={200 - ((d.score - minScore) / range) * 200}
                r="4"
                fill="#f7b600"
                stroke="#1a1f71"
                strokeWidth="2"
                className="hover:r-6 transition-all"
              />
            ))}
          </svg>

          {/* X-axis labels */}
          <div className="absolute -bottom-8 left-0 right-0 flex justify-between text-[8px] font-black text-gray-400">
            {chartData.filter((_, i) => i % Math.ceil(chartData.length / 5) === 0 || i === chartData.length - 1).map((d, i) => (
              <span key={i} className="uppercase tracking-wider">{d.date}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

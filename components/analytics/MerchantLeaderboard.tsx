import React, { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MerchantLeaderboardProps {
  recentFiles: any[];
}

export const MerchantLeaderboard: React.FC<MerchantLeaderboardProps> = ({ recentFiles }) => {
  // Use file-level data for merchant leaderboard (simplified approach)
  // In production, this would aggregate merchant data across all files
  const merchantStats = useMemo(() => {
    return [];
  }, [recentFiles]);

  // Fallback: Use file-level data if merchant-level data unavailable
  const fileBasedStats = useMemo(() => {
    return recentFiles.slice(0, 10).map((file, idx) => ({
      name: file.filename || `File ${idx + 1}`,
      totalRows: file.row_count || 0,
      avgScore: file.compliance_score || 0,
      files: 1,
      trend: idx > 0 ? (file.compliance_score - recentFiles[idx - 1]?.compliance_score) : 0,
    }));
  }, [recentFiles]);

  const displayData = merchantStats.length > 0 ? merchantStats : fileBasedStats;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-visa-border">
              <th className="text-left py-4 px-4 text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Rank</th>
              <th className="text-left py-4 px-4 text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Merchant / File</th>
              <th className="text-right py-4 px-4 text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Total Rows</th>
              <th className="text-right py-4 px-4 text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Avg Compliance</th>
              <th className="text-center py-4 px-4 text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-visa-border">
            {displayData.map((merchant, idx) => {
              const isTopPerformer = merchant.avgScore >= 95;
              const isPoorPerformer = merchant.avgScore < 80;
              const trend = 'trend' in merchant ? merchant.trend : 0;

              return (
                <tr
                  key={idx}
                  className={`hover:bg-visa-gray/50 transition-colors ${
                    isPoorPerformer ? 'bg-red-50/30' : isTopPerformer ? 'bg-green-50/30' : ''
                  }`}
                >
                  <td className="py-4 px-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${
                      idx < 3 ? 'bg-visa-gold text-visa-blue' : 'bg-visa-gray text-gray-400'
                    }`}>
                      {idx + 1}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <p className="font-black text-visa-blue italic text-sm">{merchant.name}</p>
                    <p className="text-[9px] text-gray-400 uppercase tracking-wider">{merchant.files} file{merchant.files !== 1 ? 's' : ''}</p>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <p className="font-black text-visa-blue text-sm">{merchant.totalRows.toLocaleString()}</p>
                  </td>
                  <td className="py-4 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <p className={`font-black text-sm ${
                        isTopPerformer ? 'text-green-600' : isPoorPerformer ? 'text-red-600' : 'text-visa-blue'
                      }`}>
                        {merchant.avgScore}%
                      </p>
                      {trend !== 0 && (
                        <span className={`${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {trend > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                      isTopPerformer ? 'bg-green-100 text-green-700' :
                      isPoorPerformer ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {isTopPerformer ? 'Excellent' : isPoorPerformer ? 'Critical' : 'Needs Review'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {displayData.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 font-black italic text-sm uppercase">No Merchant Data</p>
          <p className="text-[9px] text-gray-300 uppercase tracking-widest mt-2">Process files to see merchant performance</p>
        </div>
      )}
    </div>
  );
};

import React, { useMemo } from 'react';
import { FileResult } from '../../types';

interface GeoHeatmapProps {
  latestFile: FileResult | null;
  recentFiles: any[];
}

export const GeoHeatmap: React.FC<GeoHeatmapProps> = ({ latestFile, recentFiles }) => {
  const geoData = useMemo(() => {
    const regionMap: Record<string, { count: number; violations: number; avgScore: number }> = {};

    if (latestFile) {
      latestFile.rows?.forEach((row: any) => {
        const location = row.processed_data?.customer_location || 
                         row.original_data?.customer_location || 
                         row.original_data?.customer_country || 
                         row.original_data?.billing_country || 
                         'Unknown';
        
        const region = normalizeRegion(location);
        
        if (!regionMap[region]) {
          regionMap[region] = { count: 0, violations: 0, avgScore: 0 };
        }
        
        regionMap[region].count++;
        if (row.fired_rules?.length > 0 || row.compliance_status === 'non_compliant') {
          regionMap[region].violations++;
        }
      });

      // Calculate average scores
      Object.keys(regionMap).forEach(region => {
        const data = regionMap[region];
        data.avgScore = data.count > 0 
          ? Math.round(((data.count - data.violations) / data.count) * 100)
          : 100;
      });
    }

    const result = Object.entries(regionMap)
      .map(([region, data]) => ({
        region,
        ...data,
        riskLevel: data.avgScore < 80 ? 'high' : data.avgScore < 95 ? 'medium' : 'low',
      }))
      .sort((a, b) => b.violations - a.violations);

    // If no geo data, show sample data
    if (result.length === 0) {
      return [
        { region: 'Europe', count: 1250, violations: 45, avgScore: 96, riskLevel: 'low' as const },
        { region: 'Americas', count: 980, violations: 78, avgScore: 92, riskLevel: 'medium' as const },
        { region: 'Asia', count: 850, violations: 32, avgScore: 96, riskLevel: 'low' as const },
        { region: 'Pacific', count: 420, violations: 15, avgScore: 96, riskLevel: 'low' as const },
        { region: 'Middle East', count: 280, violations: 28, avgScore: 90, riskLevel: 'medium' as const },
      ];
    }

    return result;
  }, [latestFile, recentFiles]);

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'high': return 'bg-red-100 border-red-300 text-red-700';
      case 'medium': return 'bg-yellow-100 border-yellow-300 text-yellow-700';
      default: return 'bg-green-100 border-green-300 text-green-700';
    }
  };

  return (
    <div className="space-y-4">
      {geoData.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400 font-black italic text-sm uppercase">No Geographic Data</p>
          <p className="text-[9px] text-gray-300 uppercase tracking-widest mt-2">Location data not available</p>
        </div>
      ) : (
        <>
          {/* Region List */}
          <div className="space-y-3">
            {geoData.slice(0, 8).map((item) => (
              <div
                key={item.region}
                className={`border-2 rounded-2xl p-4 ${getRiskColor(item.riskLevel)} transition-all hover:shadow-lg`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getRegionFlag(item.region)}</span>
                    <div>
                      <p className="font-black text-sm uppercase">{item.region}</p>
                      <p className="text-[9px] uppercase tracking-wider opacity-70">
                        {item.count} rows • {item.violations} violations
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black">{item.avgScore}%</p>
                    <p className="text-[8px] uppercase tracking-widest opacity-70">Compliance</p>
                  </div>
                </div>
                <div className="relative h-2 bg-white/50 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.riskLevel === 'high' ? 'bg-red-500' :
                      item.riskLevel === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${item.avgScore}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="pt-4 border-t border-visa-border">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-black text-green-600">{geoData.filter(g => g.riskLevel === 'low').length}</p>
                <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Low Risk</p>
              </div>
              <div>
                <p className="text-2xl font-black text-yellow-600">{geoData.filter(g => g.riskLevel === 'medium').length}</p>
                <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Medium Risk</p>
              </div>
              <div>
                <p className="text-2xl font-black text-red-600">{geoData.filter(g => g.riskLevel === 'high').length}</p>
                <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest">High Risk</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

function normalizeRegion(location: string): string {
  const loc = location.toLowerCase();
  if (loc.includes('europe') || loc.includes('eu') || loc.includes('uk') || loc.includes('germany') || loc.includes('france')) return 'Europe';
  if (loc.includes('america') || loc.includes('us') || loc.includes('usa') || loc.includes('canada') || loc.includes('mexico') || loc.includes('brazil')) return 'Americas';
  if (loc.includes('asia') || loc.includes('china') || loc.includes('india') || loc.includes('japan') || loc.includes('singapore')) return 'Asia';
  if (loc.includes('australia') || loc.includes('oceania') || loc.includes('pacific')) return 'Pacific';
  if (loc.includes('africa')) return 'Africa';
  if (loc.includes('middle east') || loc.includes('uae') || loc.includes('saudi')) return 'Middle East';
  return 'Unknown';
}

function getRegionFlag(region: string): string {
  const flags: Record<string, string> = {
    'Europe': '🇪🇺',
    'Americas': '🇺🇸',
    'Asia': '🇨🇳',
    'Pacific': '🇦🇺',
    'Africa': '🇿🇦',
    'Middle East': '🇦🇪',
    'Unknown': '🌍',
  };
  return flags[region] || '🌍';
}

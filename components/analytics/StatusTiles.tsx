import React from 'react';
import { FileResult } from '../../types';
import { FileText, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface StatusTilesProps {
  fileResult: FileResult;
}

export const StatusTiles: React.FC<StatusTilesProps> = ({ fileResult }) => {
  const totalRows = fileResult.total_rows || 0;
  const compliantRows = fileResult.compliant_count || fileResult.rows?.filter(r => r.compliance_status === 'compliant').length || 0;
  const criticalViolations = fileResult.rows?.filter(r => 
    r.compliance_status === 'non_compliant' || (r.fired_rules?.length || 0) > 0
  ).length || 0;
  const rulesChecked = fileResult.rules_summary?.length || 0;

  const tiles = [
    {
      label: 'Total Rows Processed',
      value: totalRows.toLocaleString(),
      icon: FileText,
      color: 'visa-blue',
      bg: 'bg-visa-blue/5',
      border: 'border-visa-blue/20',
    },
    {
      label: 'Compliant Rows',
      value: compliantRows.toLocaleString(),
      icon: CheckCircle2,
      color: 'visa-blue',
      bg: 'bg-green-50',
      border: 'border-green-200',
      percentage: totalRows > 0 ? Math.round((compliantRows / totalRows) * 100) : 0,
    },
    {
      label: 'Critical Violations',
      value: criticalViolations.toLocaleString(),
      icon: AlertTriangle,
      color: 'visa-gold',
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      percentage: totalRows > 0 ? Math.round((criticalViolations / totalRows) * 100) : 0,
    },
    {
      label: 'Rules Checked',
      value: rulesChecked.toString(),
      icon: ShieldCheck,
      color: 'visa-blue',
      bg: 'bg-visa-blue/5',
      border: 'border-visa-blue/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {tiles.map((tile, idx) => {
        const Icon = tile.icon;
        return (
          <div
            key={idx}
            className={`${tile.bg} border-2 ${tile.border} rounded-[32px] p-6 hover:shadow-xl transition-all cursor-pointer group hover:-translate-y-1`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 bg-white rounded-xl group-hover:scale-110 transition-transform`}>
                <Icon className={`w-6 h-6 text-${tile.color}`} />
              </div>
              {tile.percentage !== undefined && (
                <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
                  tile.label.includes('Compliant') ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {tile.percentage}%
                </span>
              )}
            </div>
            <div>
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">{tile.label}</p>
              <p className={`text-4xl font-black text-${tile.color} italic leading-none`}>{tile.value}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};


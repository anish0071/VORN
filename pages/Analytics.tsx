import React, { useEffect, useState } from 'react';
import { TrendingUp, ShieldAlert, Globe, Building2, BarChart3, Activity, MessageSquare } from 'lucide-react';
import { api } from '../lib/api';
import { ComplianceTrendChart } from '../components/analytics/ComplianceTrendChart';
import { RuleViolationBreakdown } from '../components/analytics/RuleViolationBreakdown';
import { GeoHeatmap } from '../components/analytics/GeoHeatmap';
import { MerchantLeaderboard } from '../components/analytics/MerchantLeaderboard';
import { StatusTiles } from '../components/analytics/StatusTiles';
import { ComplianceChatbot } from '../components/ComplianceChatbot';

export const Analytics: React.FC = () => {
  const [recentFiles, setRecentFiles] = useState<any[]>([]);
  const [latestFile, setLatestFile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [stats, setStats] = useState({
    totalRuns: 0,
    avgCompliance: 0,
    totalRowsProcessed: 0,
    criticalViolations: 0,
  });

  // Sample data for demonstration (hardcoded)
  const sampleFiles = [
    { id: 'sample_1', filename: 'q3_transactions.csv', compliance_score: 98, row_count: 1250, processed_at: new Date(Date.now() - 86400000 * 7).toISOString() },
    { id: 'sample_2', filename: 'merchant_export.csv', compliance_score: 94, row_count: 850, processed_at: new Date(Date.now() - 86400000 * 6).toISOString() },
    { id: 'sample_3', filename: 'legacy_data.csv', compliance_score: 87, row_count: 2100, processed_at: new Date(Date.now() - 86400000 * 5).toISOString() },
    { id: 'sample_4', filename: 'april_transactions.csv', compliance_score: 96, row_count: 1450, processed_at: new Date(Date.now() - 86400000 * 4).toISOString() },
    { id: 'sample_5', filename: 'may_audit.csv', compliance_score: 92, row_count: 980, processed_at: new Date(Date.now() - 86400000 * 3).toISOString() },
    { id: 'sample_6', filename: 'june_batch.csv', compliance_score: 95, row_count: 1120, processed_at: new Date(Date.now() - 86400000 * 2).toISOString() },
    { id: 'sample_7', filename: 'july_export.csv', compliance_score: 99, row_count: 890, processed_at: new Date(Date.now() - 86400000).toISOString() },
  ];

  useEffect(() => {
    loadAnalytics();
    // Auto-refresh every 5 seconds to catch new uploads
    const interval = setInterval(loadAnalytics, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const files = await api.listFiles(50);
      // Merge with sample data for demonstration
      const allFiles = [...sampleFiles, ...files].slice(0, 50);
      setRecentFiles(allFiles);

      if (allFiles.length > 0) {
        let latest;
        try {
          latest = await api.getFileResult(allFiles[0].id);
        } catch {
          // Use sample data if API fails
          latest = {
            file_id: allFiles[0].id,
            filename: allFiles[0].filename,
            total_rows: allFiles[0].row_count,
            compliance_score: allFiles[0].compliance_score,
            rows: generateSampleRows(allFiles[0].row_count),
            rules_summary: [
              { rule_id: 'RULE_PCI_001', name: 'PAN Masking', description: 'Primary Account Numbers must be masked', status: 'passed', count: allFiles[0].row_count },
              { rule_id: 'RULE_PCI_002', name: 'CVV Removal', description: 'CVV must not be stored', status: 'passed', count: allFiles[0].row_count },
            ],
            processed_at: allFiles[0].processed_at,
            compliant_count: Math.round(allFiles[0].row_count * (allFiles[0].compliance_score / 100)),
          };
        }
        setLatestFile(latest);

        // Calculate aggregate stats
        const totalRows = allFiles.reduce((sum, f) => sum + f.row_count, 0);
        const avgScore = allFiles.reduce((sum, f) => sum + f.compliance_score, 0) / allFiles.length;
        const criticalViolations = latest?.rows?.filter((r: any) => 
          r.compliance_status === 'non_compliant' || r.fired_rules?.length > 0
        ).length || 0;

        setStats({
          totalRuns: allFiles.length,
          avgCompliance: Math.round(avgScore),
          totalRowsProcessed: totalRows,
          criticalViolations,
        });
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
      // Use sample data on error
      setRecentFiles(sampleFiles);
    } finally {
      setLoading(false);
    }
  };

  const generateSampleRows = (count: number) => {
    return Array(Math.min(count, 100)).fill(0).map((_, i) => ({
      id: `row_${i}`,
      original_data: {
        pan: '4111111111111111',
        cardholder_name: 'John Doe',
        merchant_id: `MERCH_${Math.floor(i / 10)}`,
        customer_location: ['Europe', 'Americas', 'Asia', 'Pacific'][i % 4],
      },
      processed_data: {
        pan_masked: 'XXXX-XXXX-XXXX-1111',
        pan_token: `V41XX-ABC${i}-1111`,
        cardholder_name_masked: 'J. Doe',
        merchant_id: `MERCH_${Math.floor(i / 10)}`,
        customer_location: ['Europe', 'Americas', 'Asia', 'Pacific'][i % 4],
      },
      compliance_status: i % 10 === 0 ? 'warning' : 'compliant',
      fired_rules: i % 10 === 0 ? ['RULE_PCI_001'] : [],
      fixes_count: i % 10 === 0 ? 2 : 0,
      row_compliant: i % 10 !== 0,
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-visa-blue/5 border-t-visa-gold rounded-full animate-spin mx-auto"></div>
          <p className="text-visa-blue font-black italic text-lg uppercase tracking-tighter">Loading Analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-10 max-w-[1800px] mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-visa-blue rounded-2xl shadow-lg">
              <BarChart3 className="w-8 h-8 text-visa-gold" />
            </div>
            <div>
              <h1 className="text-5xl font-black text-visa-blue tracking-tighter italic">ANALYTICS<span className="text-visa-gold">.</span></h1>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mt-1">Compliance Intelligence Dashboard</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-visa-gray border border-visa-border px-6 py-3 rounded-2xl">
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Runs</p>
            <p className="text-2xl font-black text-visa-blue italic">{stats.totalRuns}</p>
          </div>
          <div className="bg-visa-blue text-white px-6 py-3 rounded-2xl shadow-xl">
            <p className="text-[9px] font-black text-visa-gold/80 uppercase tracking-widest mb-1">Avg Compliance</p>
            <p className="text-2xl font-black text-white italic">{stats.avgCompliance}%</p>
          </div>
        </div>
      </div>

      {/* Status Tiles - Latest Run */}
      {latestFile && (
        <StatusTiles fileResult={latestFile} />
      )}

      {/* Chatbot Toggle Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setChatbotOpen(!chatbotOpen)}
          className="p-4 bg-visa-blue text-white rounded-full shadow-2xl hover:bg-visa-blueDark transition-all hover:scale-110"
        >
          <MessageSquare className="w-6 h-6" />
        </button>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Compliance Trend Chart */}
        <div className="lg:col-span-2 bg-white border border-visa-border rounded-[40px] p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="w-6 h-6 text-visa-blue" />
            <h2 className="text-xl font-black text-visa-blue italic uppercase tracking-tighter">Compliance Trend</h2>
            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-auto">Last {recentFiles.length} Runs</span>
          </div>
          <ComplianceTrendChart files={recentFiles} />
        </div>

        {/* Rule Violation Breakdown */}
        <div className="bg-white border border-visa-border rounded-[40px] p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <ShieldAlert className="w-6 h-6 text-visa-blue" />
            <h2 className="text-xl font-black text-visa-blue italic uppercase tracking-tighter">Rule Violations</h2>
          </div>
          <RuleViolationBreakdown latestFile={latestFile} recentFiles={recentFiles.slice(0, 10)} />
        </div>

        {/* Geo Heatmap */}
        <div className="bg-white border border-visa-border rounded-[40px] p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <Globe className="w-6 h-6 text-visa-blue" />
            <h2 className="text-xl font-black text-visa-blue italic uppercase tracking-tighter">Geographic Risk</h2>
          </div>
          <GeoHeatmap latestFile={latestFile} recentFiles={recentFiles.slice(0, 10)} />
        </div>

        {/* Merchant Leaderboard */}
        <div className="lg:col-span-2 bg-white border border-visa-border rounded-[40px] p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <Building2 className="w-6 h-6 text-visa-blue" />
            <h2 className="text-xl font-black text-visa-blue italic uppercase tracking-tighter">Merchant Performance</h2>
          </div>
          <MerchantLeaderboard recentFiles={recentFiles.slice(0, 20)} />
        </div>
      </div>

      {/* Compliance Chatbot */}
      <ComplianceChatbot
        isOpen={chatbotOpen}
        onClose={() => setChatbotOpen(false)}
        before={selectedRow?.original_data}
        after={selectedRow}
        firedRules={selectedRow?.fired_rules || []}
      />
    </div>
  );
};

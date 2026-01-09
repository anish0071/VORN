
import React from 'react';
import { LogOut, ShieldCheck, LayoutGrid, BarChart3 } from 'lucide-react';

interface HeaderProps {
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onLogout }) => {
  const currentHash = window.location.hash;
  
  return (
    <header className="h-20 border-b border-gray-200 bg-white sticky top-0 z-50 flex items-center justify-between px-10 shadow-sm">
      <div 
        className="flex items-center gap-4 group cursor-pointer" 
        onClick={() => {
          if (window.location.hash !== '#/') {
            window.location.hash = '#/';
          }
        }}
      >
        <div className="bg-visa-blue p-2.5 rounded-xl shadow-md group-hover:scale-110 transition-transform animate-spin-slow duration-[10000ms]">
          <ShieldCheck className="text-visa-gold w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black italic text-visa-blue tracking-tighter leading-none select-none">
            VORN<span className="text-visa-gold">.</span>
          </h1>
          <p className="text-[9px] uppercase tracking-[0.3em] text-gray-400 font-black mt-0.5">Omni RAG Nexus</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex items-center gap-2">
        <button
          onClick={() => window.location.hash = '#/'}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
            currentHash === '#/' || currentHash === ''
              ? 'bg-visa-blue text-white shadow-lg'
              : 'text-visa-blue hover:bg-visa-gray border border-visa-border'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          Dashboard
        </button>
        <button
          onClick={() => window.location.hash = '#/analytics'}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
            currentHash === '#/analytics'
              ? 'bg-visa-blue text-white shadow-lg'
              : 'text-visa-blue hover:bg-visa-gray border border-visa-border'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Analytics
        </button>
      </nav>
      
      <button 
        onClick={onLogout}
        className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-visa-blue hover:text-visa-gold transition-all px-6 py-3 rounded-xl border border-gray-100 hover:border-visa-gold/20 shadow-sm"
      >
        <LogOut className="w-4 h-4" />
        Terminate Session
      </button>
    </header>
  );
};

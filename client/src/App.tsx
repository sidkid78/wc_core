import React, { useState } from 'react';
import { useGripsStore } from './hooks/useGripsStore';
import { InventoryCard } from './components/dashboard/InventoryCard';
import { AuditTrail } from './components/AuditTrail';
import { 
  DollarSign, 
  Package, 
  AlertTriangle, 
  Upload, 
  RefreshCw, 
  PlusCircle, 
  Shield, 
  CheckCircle, 
  Archive, 
  ArrowRight 
} from 'lucide-react';

// Some sample mock base64 garments for testing intake with actual API
const MOCK_IMAGES = {
  vintage_jacket: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  modern_sneakers: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
};

export default function App() {
  const { 
    inventory, 
    fundBalance, 
    logs, 
    proposals, 
    isAnalyzing, 
    uploadAndAnalyzeImage, 
    transitionStatus, 
    authorizePurchase,
    fetchBackendLogs
  } = useGripsStore();

  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'listed' | 'sold_donated'>('all');
  const [fileError, setFileError] = useState<string | null>(null);

  // Filtered inventory based on tab
  const filteredInventory = inventory.filter(item => {
    if (activeTab === 'all') return true;
    if (activeTab === 'active') return item.status === 'active';
    if (activeTab === 'listed') return item.status === 'listed' || item.status === 'flagged_for_sale';
    if (activeTab === 'sold_donated') return item.status === 'sold' || item.status === 'donated';
    return true;
  });

  // File uploader handler
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setFileError("File exceeds 15MB size limit.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      uploadAndAnalyzeImage(base64String);
    };
    reader.onerror = () => {
      setFileError("Failed to read file.");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Banner / Navigation */}
      <header className="bg-slate-900 text-white shadow-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg shadow-inner">
              <Shield className="w-6 h-6 text-indigo-100" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight flex items-center gap-1.5">
                GRIPS <span className="text-xs bg-indigo-500 text-indigo-100 px-2 py-0.5 rounded font-mono font-bold tracking-normal">v1.0</span>
              </h1>
              <p className="text-xs text-slate-400 font-medium">Gemini Resale Intelligence & Procurement System</p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap gap-4">
            <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm min-w-[150px]">
              <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg">
                <DollarSign size={18} />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Fund Balance</p>
                <p className="text-lg font-mono font-black text-emerald-400 leading-tight">${fundBalance.toFixed(2)}</p>
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm min-w-[130px]">
              <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded-lg">
                <Package size={18} />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Items</p>
                <p className="text-lg font-black text-slate-100 leading-tight">{inventory.length}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout Grid */}
      <div className="max-w-7xl mx-auto px-6 py-8 w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Intake & Inventory (8 cols) */}
        <main className="lg:col-span-8 flex flex-col gap-8">
          
          {/* Intake Module */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <PlusCircle className="text-indigo-600" size={20} /> Intelligent Asset Digitization
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Image Upload Box */}
              <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/10 transition-all rounded-xl p-6 text-center flex flex-col items-center justify-center cursor-pointer relative group">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleImageUpload} 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={isAnalyzing}
                />
                
                {isAnalyzing ? (
                  <div className="flex flex-col items-center gap-3">
                    <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
                    <p className="text-sm font-semibold text-indigo-700">Analyzing via Gemini Vision...</p>
                    <p className="text-xs text-slate-400">Reading tags, assessment & market valuation</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-full group-hover:scale-110 transition-transform">
                      <Upload size={24} />
                    </div>
                    <p className="text-sm font-bold text-slate-700">Upload garment photo</p>
                    <p className="text-xs text-slate-400">JPEG/PNG formats supported up to 15MB</p>
                  </div>
                )}
                {fileError && <p className="text-xs text-rose-500 font-bold mt-2">{fileError}</p>}
              </div>

              {/* Developer Test Playground */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Developer Sandbox</h3>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">No actual garment photos? Intake our sample wardrobe items to trigger full vision pipelines & liquidation strategy models instantly.</p>
                </div>
                
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => uploadAndAnalyzeImage(MOCK_IMAGES.vintage_jacket)}
                    disabled={isAnalyzing}
                    className="w-full text-left py-2 px-3 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-xs font-bold text-slate-700 rounded-lg transition-all flex items-center justify-between"
                  >
                    <span>🧥 Intake: Vintage Carhartt Jacket</span>
                    <ArrowRight size={14} className="text-slate-400" />
                  </button>
                  <button
                    onClick={() => uploadAndAnalyzeImage(MOCK_IMAGES.modern_sneakers)}
                    disabled={isAnalyzing}
                    className="w-full text-left py-2 px-3 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-xs font-bold text-slate-700 rounded-lg transition-all flex items-center justify-between"
                  >
                    <span>👟 Intake: Nike Air Max Sneakers</span>
                    <ArrowRight size={14} className="text-slate-400" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Wardrobe Grid with tabs */}
          <section className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Archive size={20} className="text-slate-700" /> Circular Wardrobe Inventory
              </h2>
              
              {/* Tabs */}
              <div className="flex bg-slate-200/60 p-1 rounded-lg border border-slate-200/30 text-xs font-semibold">
                <button 
                  onClick={() => setActiveTab('all')}
                  className={`px-3 py-1 rounded-md transition-colors ${activeTab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  All ({inventory.length})
                </button>
                <button 
                  onClick={() => setActiveTab('active')}
                  className={`px-3 py-1 rounded-md transition-colors ${activeTab === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Active ({inventory.filter(i => i.status === 'active').length})
                </button>
                <button 
                  onClick={() => setActiveTab('listed')}
                  className={`px-3 py-1 rounded-md transition-colors ${activeTab === 'listed' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Listed ({inventory.filter(i => i.status === 'listed' || i.status === 'flagged_for_sale').length})
                </button>
                <button 
                  onClick={() => setActiveTab('sold_donated')}
                  className={`px-3 py-1 rounded-md transition-colors ${activeTab === 'sold_donated' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Sold/Donated ({inventory.filter(i => i.status === 'sold' || i.status === 'donated').length})
                </button>
              </div>
            </div>

            {/* Grid */}
            {filteredInventory.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredInventory.map(item => (
                  <InventoryCard 
                    key={item.id} 
                    item={item} 
                    onStatusChange={transitionStatus} 
                  />
                ))}
              </div>
            ) : (
              <div className="py-16 bg-white border border-slate-200 rounded-2xl text-center flex flex-col items-center justify-center p-6 shadow-sm">
                <div className="p-3 bg-slate-50 text-slate-400 rounded-full mb-3">
                  <Package size={32} />
                </div>
                <h3 className="font-bold text-slate-700">No matching assets found</h3>
                <p className="text-sm text-slate-400 max-w-sm mt-1">Intake a mock item above or upload a garment label image to populate your circular ecosystem.</p>
              </div>
            )}
          </section>
        </main>

        {/* Right Column: Gaps & Logs (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-8">
          
          {/* Wardrobe Gaps & Reinvestment Proposals */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="text-amber-500" size={18} /> Portfolio Gap Manager
            </h2>

            {proposals.length > 0 ? (
              <div className="flex flex-col gap-4">
                {proposals.map((proposal, idx) => {
                  const isSufficient = fundBalance >= proposal.estimatedCost;
                  return (
                    <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="font-bold text-slate-900 text-sm leading-snug">{proposal.gapIdentified}</h3>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            proposal.priority === 'High' 
                              ? 'bg-rose-50 text-rose-700 border-rose-100' 
                              : proposal.priority === 'Medium'
                              ? 'bg-amber-50 text-amber-700 border-amber-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                            {proposal.priority}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">{proposal.reasoning}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                        <div className="flex flex-col">
                          <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Est. Budget</span>
                          <span className="font-mono text-sm font-black text-emerald-600">${proposal.estimatedCost.toFixed(2)}</span>
                        </div>

                        <button
                          onClick={() => authorizePurchase(proposal)}
                          className={`px-3 py-1.5 rounded-lg font-bold text-[10px] tracking-wider uppercase transition-all flex items-center gap-1 ${
                            isSufficient 
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm' 
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          }`}
                        >
                          {isSufficient ? 'Authorize Acquisition' : 'Insufficient Balance'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center flex flex-col items-center justify-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                <CheckCircle size={28} className="text-emerald-500 mb-2" />
                <h3 className="text-xs font-bold text-slate-700">Portfolio Balanced</h3>
                <p className="text-[11px] text-slate-400 max-w-[200px] mt-0.5 mx-auto">No wardrobe asset deficiencies identified.</p>
              </div>
            )}
          </section>

          {/* Real-time System Audit Trail Console */}
          <AuditTrail logs={logs} onClearLogs={fetchBackendLogs} />
        </aside>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-6 text-center text-xs text-slate-400 font-medium">
        <p>© 2026 GRIPS. Powered by Google Gemini AI & Multi-Agent Orchestration.</p>
      </footer>
    </div>
  );
}

import React, { useState } from 'react';
import { InventoryItem, ItemStatus } from '../../types/schema';
import { StatusBadge } from '../ui/StatusBadge';
import { Calendar, BarChart3, ShoppingBag, CheckCircle, Trash2 } from 'lucide-react';

interface Props {
  item: InventoryItem;
  onStatusChange: (id: string, status: ItemStatus, realizedPrice?: number) => void;
}

export const InventoryCard: React.FC<Props> = ({ item, onStatusChange }) => {
  const [showRealizedInput, setShowRealizedInput] = useState(false);
  const [realizedPrice, setRealizedPrice] = useState<number>(item.liquidationStrategy?.listingPrice || item.estimatedValue);

  const handleSoldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStatusChange(item.id, 'sold', Number(realizedPrice));
    setShowRealizedInput(false);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-lg leading-tight">{item.brand}</h3>
            <p className="text-sm text-slate-500 font-medium">{item.category}</p>
          </div>
          <StatusBadge status={item.status} />
        </div>
        
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="flex items-center text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded">
            <Calendar size={14} className="mr-1.5 text-slate-400" /> 
            <span className="font-medium">{item.era}</span>
          </div>
          <div className="flex items-center text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded">
            <BarChart3 size={14} className="mr-1.5 text-slate-400" /> 
            <span className="font-medium">Cond: {item.condition}/10</span>
          </div>
        </div>

        {item.isVintage && (
          <div className="mb-4">
            <span className="inline-block bg-amber-50 text-amber-700 border border-amber-100 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
              ⭐ Genuine Vintage
            </span>
          </div>
        )}

        <div className="flex flex-wrap gap-1 mb-4">
          {item.tags.map(tag => (
            <span key={tag} className="text-[10px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded">
              #{tag}
            </span>
          ))}
        </div>

        {item.liquidationStrategy && item.status !== 'active' && (
          <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100 mb-4 text-xs">
            <div className="flex justify-between font-semibold text-slate-700 mb-1">
              <span>Target Platform:</span>
              <span className="text-indigo-600 font-bold">{item.liquidationStrategy.targetPlatform}</span>
            </div>
            <div className="flex justify-between font-semibold text-slate-700 mb-2">
              <span>Listing Price (+20%):</span>
              <span className="text-emerald-600 font-mono font-bold">${item.liquidationStrategy.listingPrice.toFixed(2)}</span>
            </div>
            <p className="text-[11px] text-slate-500 italic line-clamp-2">"{item.liquidationStrategy.listingDescription}"</p>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">Est. Value</span>
            <span className="font-mono font-bold text-slate-700 text-lg">${item.estimatedValue.toFixed(2)}</span>
          </div>
          
          {item.liquidationStrategy && item.status === 'listed' && (
            <div className="flex flex-col text-right">
              <span className="text-[10px] uppercase text-slate-400 font-bold tracking-tight">Listed Price</span>
              <span className="font-mono font-bold text-emerald-600 text-lg">${item.liquidationStrategy.listingPrice.toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Status Transition Action Buttons */}
        {item.status === 'active' && (
          <button 
            onClick={() => onStatusChange(item.id, 'flagged_for_sale')}
            className="w-full mt-2 py-2 bg-slate-900 text-white rounded-lg font-bold text-xs hover:bg-slate-800 transition-colors uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            <ShoppingBag size={14} /> Flag For Sale
          </button>
        )}

        {item.status === 'flagged_for_sale' && (
          <button 
            onClick={() => onStatusChange(item.id, 'listed')}
            className="w-full mt-2 py-2 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-500 transition-colors uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            🚀 Publish To {item.liquidationStrategy?.targetPlatform || 'Marketplace'}
          </button>
        )}

        {item.status === 'listed' && !showRealizedInput && (
          <div className="grid grid-cols-2 gap-2 mt-2">
            <button 
              onClick={() => setShowRealizedInput(true)}
              className="py-2 bg-emerald-600 text-white rounded-lg font-bold text-xs hover:bg-emerald-500 transition-colors uppercase tracking-wider flex items-center justify-center gap-1"
            >
              <CheckCircle size={14} /> Sold
            </button>
            <button 
              onClick={() => onStatusChange(item.id, 'donated')}
              className="py-2 bg-slate-200 text-slate-700 rounded-lg font-bold text-xs hover:bg-slate-300 transition-colors uppercase tracking-wider flex items-center justify-center gap-1"
            >
              <Trash2 size={14} /> Donate
            </button>
          </div>
        )}

        {showRealizedInput && (
          <form onSubmit={handleSoldSubmit} className="mt-2 p-3 bg-emerald-50 rounded-lg border border-emerald-100">
            <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">Enter realized sale price ($)</label>
            <div className="flex gap-2">
              <input 
                type="number" 
                step="0.01" 
                value={realizedPrice} 
                onChange={(e) => setRealizedPrice(Number(e.target.value))} 
                className="flex-1 px-2 py-1 border border-emerald-200 rounded text-sm font-mono text-slate-900" 
                required 
              />
              <button 
                type="submit" 
                className="px-3 py-1 bg-emerald-600 text-white text-xs font-bold rounded hover:bg-emerald-500"
              >
                Confirm
              </button>
            </div>
          </form>
        )}

        {item.status === 'sold' && (
          <div className="mt-2 py-2 bg-purple-50 text-purple-700 rounded-lg border border-purple-100 font-bold text-xs text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
            🎉 Liquidated
          </div>
        )}

        {item.status === 'donated' && (
          <div className="mt-2 py-2 bg-slate-100 text-slate-600 rounded-lg border border-slate-200 font-bold text-xs text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
            🌱 Donated / Gifted
          </div>
        )}
      </div>
    </div>
  );
};

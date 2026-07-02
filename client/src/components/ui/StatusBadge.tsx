import React from 'react';
import { ItemStatus } from '../../types/schema';

const statusStyles: Record<ItemStatus, string> = {
  active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  flagged_for_sale: 'bg-amber-100 text-amber-700 border-amber-200',
  listed: 'bg-blue-100 text-blue-700 border-blue-200',
  sold: 'bg-purple-100 text-purple-700 border-purple-200',
  donated: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const StatusBadge: React.FC<{ status: ItemStatus }> = ({ status }) => (
  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${statusStyles[status]}`}>
    {status.replace(/_/g, ' ').toUpperCase()}
  </span>
);

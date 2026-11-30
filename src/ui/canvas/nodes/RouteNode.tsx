import React from 'react';
import type { CanvasNodeData } from '../types.js';

export const RouteNode: React.FC<{ data: CanvasNodeData; onSelect?: () => void }> = ({ data, onSelect }) => (
  <div
    onClick={onSelect}
    className="p-3 bg-zinc-950 border border-white/[0.08] rounded-xl shadow-lg hover:border-white/[0.2] cursor-pointer w-56 text-xs font-mono"
  >
    <div className="flex items-center justify-between pb-1.5 border-b border-white/[0.08] mb-2">
      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.04] text-zinc-300 font-medium border border-white/[0.06]">
        endpoint
      </span>
      <span className="text-zinc-500 text-[10px] truncate max-w-[100px]">{data.filePath}</span>
    </div>
    <div className="font-medium text-white truncate">{data.label}</div>
    {data.methods && (
      <div className="flex gap-1 mt-2">
        {data.methods.map((m) => (
          <span key={m} className="px-1.5 py-0.5 rounded bg-white/[0.04] text-[10px] text-zinc-400 border border-white/[0.06]">
            {m}
          </span>
        ))}
      </div>
    )}
  </div>
);

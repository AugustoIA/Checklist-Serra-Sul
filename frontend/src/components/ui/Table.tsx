import React from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight,
  ArrowUpDown,
  MoreHorizontal
} from 'lucide-react';
import { TableSkeleton } from './Skeleton';

interface Column<T> {
  header: string;
  accessor: keyof T | ((item: T) => React.ReactNode);
  className?: string;
}

interface TableProps<T> {
  data: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  onRowClick?: (item: T) => void;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    onPageChange: (page: number) => void;
  };
}

export function Table<T>({ data, columns, isLoading, onRowClick, pagination }: TableProps<T>) {
  if (isLoading) return <TableSkeleton rows={8} cols={columns.length} />;

  return (
    <div className="w-full space-y-4">
      <div className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50/95 backdrop-blur-sm border-b border-slate-200 z-10 transition-colors">
              <tr>
                {columns.map((col, idx) => (
                  <th 
                    key={idx} 
                    className={`px-4 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap ${col.className || ''}`}
                  >
                    <div className="flex items-center gap-2 group cursor-pointer hover:text-emerald-600 transition-colors">
                      {col.header}
                      <ArrowUpDown className="w-3 h-3 opacity-0 group-hover:opacity-100" />
                    </div>
                  </th>
                ))}
                <th className="w-10 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((item, rowIdx) => (
                <tr 
                  key={rowIdx} 
                  onClick={() => onRowClick?.(item)}
                  className={`group transition-all hover:bg-slate-50/80 cursor-pointer ${onRowClick ? 'active:bg-slate-100' : ''}`}
                >
                  {columns.map((col, colIdx) => (
                    <td key={colIdx} className={`px-4 py-3.5 text-[13px] text-slate-700 font-medium ${col.className || ''}`}>
                      {typeof col.accessor === 'function' 
                        ? col.accessor(item) 
                        : (item[col.accessor] as React.ReactNode)}
                    </td>
                  ))}
                  <td className="px-4 py-3.5 text-right w-10">
                    <button className="p-1 px-2 rounded hover:bg-slate-200/50 text-slate-400 group-hover:text-slate-600 transition-all">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      {pagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-2 py-4 gap-4 bg-white border border-slate-200 rounded-lg shadow-sm">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
            Exibindo <span className="text-emerald-600">{data.length}</span> de <span className="text-slate-800">{pagination.totalItems}</span> registros
          </div>
          
          <div className="flex items-center gap-1.5">
            <button 
              onClick={() => pagination.onPageChange(1)}
              disabled={pagination.currentPage === 1}
              className="p-1.5 rounded border border-slate-200 text-slate-400 hover:bg-slate-50 disabled:opacity-20 transition-all"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button 
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              className="p-1.5 rounded border border-slate-200 text-slate-400 hover:bg-slate-50 disabled:opacity-20 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            <div className="flex items-center gap-1 px-3">
               <span className="text-xs font-bold text-emerald-600">{pagination.currentPage}</span>
               <span className="text-xs font-bold text-slate-300">/</span>
               <span className="text-xs font-bold text-slate-500">{pagination.totalPages}</span>
            </div>

            <button 
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="p-1.5 rounded border border-slate-200 text-slate-400 hover:bg-slate-50 disabled:opacity-20 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button 
              onClick={() => pagination.onPageChange(pagination.totalPages)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="p-1.5 rounded border border-slate-200 text-slate-400 hover:bg-slate-50 disabled:opacity-20 transition-all"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

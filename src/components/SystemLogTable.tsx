
import { LogEntry } from '../types';
import { Search, History, User, Info, Calendar } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface SystemLogTableProps {
  logs: LogEntry[];
  isLoading: boolean;
}

const ITEMS_PER_PAGE = 25;

export default function SystemLogTable({ logs, isLoading }: SystemLogTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredLogs = logs.filter(log => {
    if (!log) return false;
    const searchStr = `${log.user || ''} ${log.action || ''} ${log.details || ''}`.toLowerCase();
    return searchStr.includes(searchTerm.toLowerCase());
  });

  const totalPages = Math.ceil(filteredLogs.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedLogs = filteredLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleString('en-PH', { 
        dateStyle: 'medium', 
        timeStyle: 'short' 
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-50 bg-white/60 backdrop-blur-[1px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
             <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
             <p className="text-sm font-bold text-primary animate-pulse">Syncing logs...</p>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="p-4 border-b border-border-base bg-slate-50/50">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-light" />
          <input
            type="text"
            placeholder="Search logs by user or action..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-border-base rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Grid View for Logs */}
      <div className="flex-grow overflow-y-auto p-4 lg:p-6 bg-slate-50/30">
        <div className="grid gap-4">
          <AnimatePresence mode="popLayout">
            {paginatedLogs.map((log, idx) => (
              <motion.div
                key={`${log.timestamp}-${idx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-xl border border-border-base p-4 shadow-sm hover:shadow-md transition-all group"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex-grow">
                    <div className="flex items-center gap-2 mb-2">
                       <span className={cn(
                        "px-2 py-0.5 rounded text-[0.65rem] font-bold uppercase tracking-wider",
                        log.action === 'EDIT_STUDENT' ? "bg-amber-100 text-amber-700" : 
                        log.action === 'DELETE_STUDENT' ? "bg-red-100 text-red-700" :
                        "bg-blue-100 text-blue-700"
                      )}>
                        {log.action}
                      </span>
                      <span className="text-text-light text-[0.7rem] font-medium flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(log.timestamp)}
                      </span>
                    </div>
                    
                    <div className="flex items-start gap-2">
                      <div className="mt-1 p-1 bg-slate-100 rounded text-text-light group-hover:text-primary transition-colors">
                        <Info className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-sm text-text-dark font-medium leading-relaxed">
                        {log.details}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg border border-slate-200">
                    <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-[0.6rem] font-bold text-primary shadow-sm">
                      {(log.user || 'UN').substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[0.7rem] font-bold text-text-dark leading-tight">{log.user || 'Unknown User'}</span>
                      <span className="text-[0.6rem] text-text-light uppercase tracking-tighter font-extrabold opacity-70">Administrator</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredLogs.length === 0 && !isLoading && (
            <div className="py-20 flex flex-col items-center justify-center opacity-30">
              <History className="w-12 h-12 mb-4" />
              <p className="text-sm font-bold">No system activity logs found</p>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
      <div className="px-5 py-3 bg-bg-base border-t border-border-base flex items-center justify-between">
        <p className="text-[0.8rem] text-text-light font-medium">
          Showing <span className="font-bold text-text-dark">{startIndex + 1}</span> to <span className="font-bold text-text-dark">{Math.min(startIndex + ITEMS_PER_PAGE, filteredLogs.length)}</span> of <span className="font-bold text-text-dark">{filteredLogs.length}</span> entries
        </p>
        <div className="flex items-center gap-2">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-3 py-1.5 text-[0.8rem] font-bold text-text-light bg-slate-100 rounded-md disabled:opacity-30"
          >
            Previous
          </button>
          <button
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-3 py-1.5 text-[0.8rem] font-bold text-text-light bg-slate-100 rounded-md disabled:opacity-30"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

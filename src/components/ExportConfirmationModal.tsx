
import { X, Download, AlertTriangle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ExportConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isExporting: boolean;
}

export default function ExportConfirmationModal({ isOpen, onClose, onConfirm, isExporting }: ExportConfirmationModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-[400px] bg-white rounded-2xl shadow-2xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                <Download className="w-6 h-6" />
              </div>
              <button 
                onClick={onClose}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
                type="button"
              >
                <X className="w-5 h-5 text-text-light" />
              </button>
            </div>

            <div className="space-y-3">
              <h2 className="text-[1.1rem] font-bold text-text-dark">Export Enrollment Data</h2>
              <p className="text-sm text-text-light leading-relaxed">
                You are about to export the current student records into an Excel file (.xlsx).
              </p>
              
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="space-y-1">
                  <p className="text-[0.75rem] font-bold text-amber-900 uppercase tracking-wider">Important Note</p>
                  <p className="text-[0.85rem] text-amber-800 font-medium">
                    This data will be used for assigning section of student. Make sure the data is correct.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-8 flex flex-col gap-2">
              <button
                onClick={onConfirm}
                disabled={isExporting}
                className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating File...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Confirm and Export
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={isExporting}
                className="w-full py-2.5 bg-white text-text-light border border-border-base rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

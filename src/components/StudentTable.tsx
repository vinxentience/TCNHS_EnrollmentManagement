
import { useState } from 'react';
import { StudentRecord, Pathway, Session } from '../types';
import { Search, Filter, Edit2, ChevronLeft, ChevronRight, Loader2, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface StudentTableProps {
  students: StudentRecord[];
  onEdit: (student: StudentRecord) => void;
  onDelete: (lrn: string) => void;
  isLoading: boolean;
}

const ITEMS_PER_PAGE = 20;

export default function StudentTable({ students, onEdit, onDelete, isLoading }: StudentTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPathway, setSelectedPathway] = useState<Pathway | 'All'>('All');
  const [selectedSession, setSelectedSession] = useState<Session | 'All'>('All');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredStudents = students.filter(student => {
    const fullName = `${student.first_name} ${student.last_name}`.toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || 
                         String(student.lrn).includes(searchTerm);
    const matchesPathway = selectedPathway === 'All' || student.pathway === selectedPathway;
    const matchesSession = selectedSession === 'All' || student.session === selectedSession;
    
    return matchesSearch && matchesPathway && matchesSession;
  });

  const totalPages = Math.ceil(filteredStudents.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedStudents = filteredStudents.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Controls Bar */}
      <div className="p-4 bg-white flex flex-col md:flex-row gap-4 items-center border-b border-border-base">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-light" />
          <input
            type="text"
            placeholder="Search by Name or LRN..."
            className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="flex gap-4">
          <select
            className="px-4 py-2 bg-white border border-border-base rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20"
            value={selectedSession}
            onChange={(e) => {
              setSelectedSession(e.target.value as any);
              setCurrentPage(1);
            }}
          >
            <option value="All">All Sessions</option>
            <option value="Morning">Morning</option>
            <option value="Afternoon">Afternoon</option>
          </select>

          <select
            className="px-4 py-2 bg-white border border-border-base rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20"
            value={selectedPathway}
            onChange={(e) => {
              setSelectedPathway(e.target.value as any);
              setCurrentPage(1);
            }}
          >
            <option value="All">All Pathways</option>
            <option value="Business and Entrepreneurship">Business</option>
            <option value="Engineering">Engineering</option>
            <option value="Social Sciences">Social Sciences</option>
            <option value="Health Sciences">Health Sciences</option>
            <option value="Sports Sciences">Sports Sciences</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="relative overflow-x-auto flex-grow">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        )}

        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-bg-base border-b border-border-base z-20">
            <tr>
              <th className="px-5 py-3.5 text-[0.85rem] font-bold text-text-light uppercase tracking-wider">LRN</th>
              <th className="px-5 py-3.5 text-[0.85rem] font-bold text-text-light uppercase tracking-wider">Full Name</th>
              <th className="px-5 py-3.5 text-[0.85rem] font-bold text-text-light uppercase tracking-wider text-center">GPA</th>
              <th className="px-5 py-3.5 text-[0.85rem] font-bold text-text-light uppercase tracking-wider">Pathway</th>
              <th className="px-5 py-3.5 text-[0.85rem] font-bold text-text-light uppercase tracking-wider">Session</th>
              <th className="px-5 py-3.5 text-[0.85rem] font-bold text-text-light uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-base">
            <AnimatePresence mode="popLayout">
              {paginatedStudents.map((student) => (
                <motion.tr
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  key={student.lrn}
                  className="hover:bg-slate-100/50 transition-colors group"
                >
                  <td className="px-5 py-3 text-[0.85rem] font-medium text-text-dark">{student.lrn}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-col">
                      <span className="text-[0.85rem] font-bold text-text-dark leading-tight">
                        {student.last_name}, {student.first_name} {student.middle_name}
                      </span>
                      <span className="text-[0.7rem] text-text-light tracking-wide">{student.email_address}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-center">
                    <span className="text-[0.85rem] font-bold text-text-dark">
                      {typeof student.gpa === 'number' ? Math.round(student.gpa) : 'N/A'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-[0.85rem] text-text-dark font-medium">{student.pathway}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className={cn(
                      "inline-flex items-center px-2 py-0.5 rounded text-[0.75rem] font-bold uppercase",
                      student.session === 'Morning' ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"
                    )}>
                      {student.session}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onEdit(student)}
                        className="p-1.5 text-primary hover:bg-primary/10 rounded-md transition-all"
                        title="Edit Record"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log('CLICK: Delete button triggered for LRN:', student.lrn);
                          onDelete(String(student.lrn));
                        }}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-all relative z-50"
                        title="Delete Record"
                      >
                        <Trash2 className="w-4 h-4 pointer-events-none" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>

        {!isLoading && paginatedStudents.length === 0 && (
          <div className="py-20 flex flex-col items-center justify-center text-text-light">
            <Search className="w-10 h-10 mb-4 opacity-20" />
            <p className="text-sm font-semibold opacity-50">No students found matching your filters</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="px-5 py-3 bg-bg-base border-t border-border-base flex items-center justify-between">
        <p className="text-[0.8rem] text-text-light font-medium">
          Showing <span className="font-bold text-text-dark">{Math.min(startIndex + 1, filteredStudents.length)}</span> to <span className="font-bold text-text-dark">{Math.min(startIndex + ITEMS_PER_PAGE, filteredStudents.length)}</span> of <span className="font-bold text-text-dark">{filteredStudents.length}</span> students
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

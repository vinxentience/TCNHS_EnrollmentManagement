import { useState, useEffect } from 'react';
import { StudentRecord } from './types';
import { studentService, isUsingMockData } from './services/api';
import LoginForm from './components/LoginForm';
import StudentTable from './components/StudentTable';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import EditStudentModal from './components/EditStudentModal';
import DeleteConfirmationModal from './components/DeleteConfirmationModal';
import SystemLogTable from './components/SystemLogTable';
import ExportConfirmationModal from './components/ExportConfirmationModal';
import { LayoutDashboard, Users, LogOut, RefreshCcw, Bell, AlertCircle, CheckCircle2, BarChart3, ListFilter, Loader2, History, Download } from 'lucide-react';
import { utils, writeFile } from 'xlsx';
import { motion } from 'motion/react';
import { cn } from './lib/utils';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'Dashboard' | 'Records' | 'Logs'>('Dashboard');
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<StudentRecord | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  const currentUser = studentService.getCurrentUser();
  const userName = currentUser?.name || currentUser?.email || 'Admin';
  const userInitials = userName.substring(0, 2).toUpperCase();

  const updateSyncTime = () => {
    setLastSyncTime(new Date().toLocaleTimeString('en-PH', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    }));
  };

  const fetchStudents = async () => {
    setIsLoading(true);
    setConnectionError(null);
    setLastSyncMessage(null);
    try {
      const data = await studentService.fetchStudents();
      setStudents(data);
      updateSyncTime();
      if (!isUsingMockData) {
        setLastSyncMessage(`Fetched ${data.length} records successfully.`);
        setTimeout(() => setLastSyncMessage(null), 5000);
      }
    } catch (error) {
      console.error('Failed to fetch students:', error);
      setConnectionError(error instanceof Error ? error.message : 'Unknown connection error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLogs = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      console.log('[App] Refreshing logs...');
      const data = await studentService.fetchLogs();
      if (data && data.length > 0) {
        console.log('[App] Logs sample:', data[0]);
        console.log('[App] Logs keys:', Object.keys(data[0]));
      } else {
        console.warn('[App] No logs returned from API.');
      }
      setLogs(data);
      updateSyncTime();
    } catch (error: any) {
      console.error('Failed to fetch logs:', error);
      setErrorMessage(error.message || 'Failed to sync logs from Google Sheets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (studentService.isLoggedIn()) {
      setIsAuthenticated(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchStudents();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'Logs') {
      fetchLogs();
    }
  }, [isAuthenticated, activeTab]);

  const handleUpdate = async (lrn: string, updatedFields: Partial<StudentRecord>) => {
    try {
      await studentService.updateStudent(lrn, updatedFields, userName);
      setStudents(prev => prev.map(s => s.lrn === lrn ? { ...s, ...updatedFields } : s));
      setLastSyncMessage('Record updated successfully.');
      updateSyncTime();
      setTimeout(() => setLastSyncMessage(null), 3000);
    } catch (error) {
      alert('Failed to update student. Check console for details.');
    }
  };

  const handleDelete = async (lrn: string) => {
    const lrnStr = String(lrn);
    console.log('[App] handleDelete initiated for LRN:', lrnStr);
    
    try {
      setIsLoading(true);
      setLastSyncMessage(`Deleting record ${lrnStr}...`);
      await studentService.deleteStudent(lrnStr, userName);
      
      setStudents(currentStudents => currentStudents.filter(s => String(s.lrn) !== lrnStr));
      
      setLastSyncMessage('Record successfully deleted.');
      updateSyncTime();
      setTimeout(() => setLastSyncMessage(null), 3000);
    } catch (error: any) {
      console.error('[App] DELETE ERROR:', error);
      setErrorMessage(`Delete Failed: ${error.message || 'Unknown error'}`);
      setTimeout(() => setErrorMessage(null), 5000);
    } finally {
      setIsLoading(false);
      setStudentToDelete(null);
    }
  };

  const handleLogout = () => {
    studentService.logout();
    setIsAuthenticated(false);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      // Prepare data for XLSX
      const exportData = students.map(s => ({
        LRN: s.lrn,
        last_name: s.last_name,
        first_name: s.first_name,
        middle_name: s.middle_name,
        extension: s.extension,
        sex: s.sex,
        gpa: s.gpa,
        pathway: s.pathway,
        session: s.session
      }));

      // Create workbook and worksheet
      const worksheet = utils.json_to_sheet(exportData);
      const workbook = utils.book_new();
      utils.book_append_sheet(workbook, worksheet, "Students");

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `Enrollment_Data_${timestamp}_UNASSIGNED.xlsx`;

      // Trigger download
      writeFile(workbook, filename);

      // Log the action
      await studentService.logAction('Data Export', `Exported ${students.length} student records to ${filename}`, userName);
      
      setLastSyncTime(new Date().toLocaleTimeString());
      setLastSyncMessage(`Successfully exported ${students.length} records.`);
      setTimeout(() => setLastSyncMessage(null), 3000);
      setIsExportModalOpen(false);
    } catch (error: any) {
      console.error('Export Error:', error);
      setErrorMessage(`Export Failed: ${error.message}`);
      setTimeout(() => setErrorMessage(null), 5000);
    } finally {
      setIsExporting(false);
    }
  };

  const renderMainContent = () => {
    switch (activeTab) {
      case 'Dashboard':
        return <AnalyticsDashboard students={students} />;
      case 'Records':
        return (
          <div className="flex flex-col flex-grow min-h-0 bg-white rounded-xl border border-border-base overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
            <StudentTable 
              students={students} 
              isLoading={isLoading}
              onEdit={(student) => {
                setEditingStudent(student);
                setIsEditModalOpen(true);
              }}
              onDelete={(lrn) => {
                const lrnStr = String(lrn).trim();
                const student = students.find(s => String(s.lrn).trim() === lrnStr);
                if (student) {
                  setStudentToDelete(student);
                } else {
                  alert(`Error: Could not locate student record for ID ${lrnStr}`);
                }
              }}
            />
          </div>
        );
      case 'Logs':
        return (
          <div className="flex flex-col flex-grow min-h-0 bg-white rounded-xl border border-border-base overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
            <SystemLogTable logs={logs} isLoading={isLoading} />
          </div>
        );
      default:
        return null;
    }
  };

  if (!isAuthenticated) {
    return <LoginForm onLogin={setIsAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-bg-base flex">
      {/* Sidebar - Desktop */}
      <aside className="w-[240px] bg-sidebar border-r border-border-base hidden lg:flex flex-col py-6">
        <div className="px-6 mb-8">
          <div className="flex items-center gap-2 text-primary">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center font-bold text-white shadow-sm transition-transform hover:scale-105">A</div>
            <span className="font-bold tracking-tight text-lg">AdminPortal</span>
          </div>
        </div>

        <nav className="flex-1 text-nowrap">
          <ul className="space-y-1">
            <li 
              onClick={() => setActiveTab('Dashboard')}
              className={cn(
                "px-6 py-3 text-sm font-medium cursor-pointer flex items-center gap-3 transition-colors border-r-3",
                activeTab === 'Dashboard' ? "border-primary bg-accent-blue text-primary font-bold" : "border-transparent text-text-light hover:text-text-dark hover:bg-slate-50"
              )}
            >
              <BarChart3 className="w-4 h-4" />
              Enrollment Analytics
            </li>
            <li 
              onClick={() => setActiveTab('Records')}
              className={cn(
                "px-6 py-3 text-sm font-medium cursor-pointer flex items-center gap-3 transition-colors border-r-3",
                activeTab === 'Records' ? "border-primary bg-accent-blue text-primary font-bold" : "border-transparent text-text-light hover:text-text-dark hover:bg-slate-50"
              )}
            >
              <ListFilter className="w-4 h-4" />
              Student Records
            </li>
            <li 
              onClick={() => setActiveTab('Logs')}
              className={cn(
                "px-6 py-3 text-sm font-medium cursor-pointer flex items-center gap-3 transition-colors border-r-3",
                activeTab === 'Logs' ? "border-primary bg-accent-blue text-primary font-bold" : "border-transparent text-text-light hover:text-text-dark hover:bg-slate-50"
              )}
            >
              <History className="w-4 h-4" />
              System Logs
            </li>
          </ul>

          <div className="mt-8 px-6 pt-8 border-t border-border-base/50">
            <p className="text-[0.65rem] font-bold text-text-light uppercase tracking-widest mb-4 px-2">Data Management</p>
            <button 
              onClick={() => setIsExportModalOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-3 text-text-light hover:text-primary hover:bg-accent-blue rounded-xl text-sm font-medium transition-all group"
            >
              <Download className="w-4 h-4 group-hover:scale-110 transition-transform" />
              Export Data
            </button>
          </div>
        </nav>

        <div className="px-6 mt-auto">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-text-light hover:text-red-600 hover:bg-red-50 rounded-xl text-sm font-medium transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 p-6 gap-5">
        <header className="flex items-center justify-between sticky top-0 z-30">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold text-text-dark">
              {activeTab === 'Dashboard' ? 'Enrollment Dashboard' : 
               activeTab === 'Records' ? 'Student Management' : 
               'System Activity Logs'}
            </h1>
            <p className="text-xs text-text-light font-medium mt-0.5">Monitoring academic and administrative operations.</p>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4">
              <div className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-[0.7rem] font-extrabold border transition-all",
                isUsingMockData 
                  ? "bg-amber-50 text-amber-600 border-amber-100" 
                  : connectionError 
                    ? "bg-red-50 text-red-600 border-red-100"
                    : "bg-emerald-50 text-emerald-600 border-emerald-100"
              )}>
                {isUsingMockData ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>MOCK MODE (NO URL SET)</span>
                  </>
                ) : connectionError ? (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span className="uppercase">Sync Error</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>LIVE: GOOGLE SHEETS</span>
                  </>
                )}
              </div>

              {lastSyncTime && (
                <div className="hidden lg:flex flex-col items-start leading-tight">
                  <span className="text-[10px] font-bold text-text-light uppercase tracking-wider">Last Sync</span>
                  <span className="text-[11px] font-extrabold text-text-dark">{lastSyncTime}</span>
                </div>
              )}

              {lastSyncMessage && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="hidden md:flex items-center gap-1.5 text-[0.7rem] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100"
                >
                  {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                  {lastSyncMessage}
                </motion.div>
              )}

              {errorMessage && (
                <motion.div 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="hidden md:flex items-center gap-1.5 text-[0.7rem] font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md border border-red-100"
                >
                  <AlertCircle className="w-3 h-3" />
                  {errorMessage}
                </motion.div>
              )}

              <div className="flex items-center gap-3 pl-4 border-l border-border-base">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-text-dark leading-none">{userName}</p>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="w-1.5 h-1.5 bg-success-base rounded-full"></span>
                    <span className="text-[10px] font-bold text-success-base uppercase tracking-wider">Active</span>
                  </div>
                </div>
                {currentUser?.picture ? (
                  <img src={currentUser.picture} referrerPolicy="no-referrer" className="w-9 h-9 rounded-full border border-border-base shadow-sm" alt="User" />
                ) : (
                  <div className="w-9 h-9 bg-slate-100 rounded-full border border-border-base shadow-sm flex items-center justify-center font-bold text-text-light uppercase text-xs">
                    {userInitials}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2 border-l pl-4">
              <button 
                onClick={activeTab === 'Logs' ? fetchLogs : fetchStudents}
                className="p-1.5 text-text-light hover:text-primary hover:bg-accent-blue rounded-lg transition-all"
                title="Refresh Data"
              >
                <RefreshCcw className={cn("w-4 h-4", isLoading && "animate-spin")} />
              </button>
            </div>
          </div>
        </header>

        <div className="flex-grow flex flex-col min-h-0">
          {renderMainContent()}
        </div>

        <footer className="py-2 text-center">
          <p className="text-[0.65rem] text-slate-400 font-medium">
            &copy; 2026 AdminPortal Education. All rights reserved. SECURE AUDIT LOGGING ENABLED.
          </p>
        </footer>
      </main>

      <EditStudentModal
        student={editingStudent}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingStudent(null);
        }}
        onSave={handleUpdate}
      />

      <DeleteConfirmationModal
        isOpen={!!studentToDelete}
        lrn={studentToDelete?.lrn || ''}
        studentName={`${studentToDelete?.first_name} ${studentToDelete?.last_name}`}
        onClose={() => setStudentToDelete(null)}
        onConfirm={() => {
          if (studentToDelete) handleDelete(studentToDelete.lrn);
        }}
      />

      <ExportConfirmationModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onConfirm={handleExport}
        isExporting={isExporting}
      />
    </div>
  );
}

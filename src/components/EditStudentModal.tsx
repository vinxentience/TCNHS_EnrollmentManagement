
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { StudentRecord, Pathway, Session } from '../types';
import { X, Save, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const schema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  middle_name: z.string(),
  extension: z.string(),
  sex: z.string(),
  gpa: z.string().refine((v) => {
    const num = Number(v);
    return Number.isInteger(num) && num >= 75 && num <= 100;
  }, 'GPA must be a whole number between 75 and 100'),
  pathway: z.string(),
  session: z.string(),
  contact_number: z.string(),
  email_address: z.string(),
});

interface FormData {
  first_name: string;
  last_name: string;
  middle_name: string;
  extension: string;
  sex: string;
  gpa: string;
  pathway: string;
  session: string;
  contact_number: string;
  email_address: string;
}

interface EditStudentModalProps {
  student: StudentRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (lrn: string, data: Partial<StudentRecord>) => Promise<void>;
}

export default function EditStudentModal({ student, isOpen, onClose, onSave }: EditStudentModalProps) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    values: student ? {
      first_name: student.first_name || '',
      last_name: student.last_name || '',
      middle_name: student.middle_name || '',
      extension: student.extension || '',
      sex: student.sex,
      gpa: String(student.gpa || 0),
      pathway: student.pathway,
      session: student.session,
      contact_number: student.contact_number || '',
      email_address: student.email_address || '',
    } : undefined
  });

  const onSubmit = async (data: FormData) => {
    if (student) {
      const formattedData: Partial<StudentRecord> = {
        ...data,
        gpa: Math.round(Number(data.gpa)),
        sex: data.sex as any,
        pathway: data.pathway as any,
        session: data.session as any,
      };
      await onSave(student.lrn, formattedData);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
            className="relative w-full max-w-[500px] max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-6"
          >
            <div className="flex items-center justify-between mb-6 sticky top-0 bg-white pb-2 z-10 border-b">
              <div>
                <h2 className="text-[1.1rem] font-bold text-text-dark">Edit Student Record</h2>
                <p className="text-[0.8rem] text-text-light font-medium">LRN: {student?.lrn}</p>
              </div>
              <button 
                onClick={onClose}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
                type="button"
              >
                <X className="w-5 h-5 text-text-light" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Primary Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">First Name</label>
                  <input
                    {...register('first_name')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                  {errors.first_name && <p className="text-[0.65rem] text-red-500 font-bold">{errors.first_name.message}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Last Name</label>
                  <input
                    {...register('last_name')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                  {errors.last_name && <p className="text-[0.65rem] text-red-500 font-bold">{errors.last_name.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Middle Name</label>
                  <input
                    {...register('middle_name')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Extension</label>
                  <input
                    {...register('extension')}
                    placeholder="Jr, III, etc."
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                </div>
              </div>

              {/* Bio Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Sex</label>
                  <select
                    {...register('sex')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cpath%20stroke%3D%22%236b7280%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%221.5%22%20d%3D%22m6%208%204%204%204-4%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem_1.25rem] bg-[right_0.5rem_center] bg-no-repeat font-medium text-text-dark"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">GPA</label>
                  <input
                    {...register('gpa')}
                    type="number"
                    step="1"
                    min="75"
                    max="100"
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                  {errors.gpa && <p className="text-[0.65rem] text-red-500 font-bold">{errors.gpa.message}</p>}
                </div>
              </div>

              {/* Academic Track */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Session</label>
                  <select
                    {...register('session')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cpath%20stroke%3D%22%236b7280%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%221.5%22%20d%3D%22m6%208%204%204%204-4%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem_1.25rem] bg-[right_0.5rem_center] bg-no-repeat font-medium text-text-dark"
                  >
                    <option value="Morning">Morning</option>
                    <option value="Afternoon">Afternoon</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Pathway</label>
                  <select
                    {...register('pathway')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2020%2020%22%3E%3Cpath%20stroke%3D%22%236b7280%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%221.5%22%20d%3D%22m6%208%204%204%204-4%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem_1.25rem] bg-[right_0.5rem_center] bg-no-repeat font-medium text-text-dark"
                  >
                    <option value="Business and Entrepreneurship">Business</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Social Sciences">Social Sciences</option>
                    <option value="Health Sciences">Health Sciences</option>
                    <option value="Sports Sciences">Sports Sciences</option>
                  </select>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Contact Number</label>
                  <input
                    {...register('contact_number')}
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[0.7rem] font-bold text-text-light uppercase tracking-wider">Email Address</label>
                  <input
                    {...register('email_address')}
                    type="email"
                    className="w-full px-3 py-2 border border-border-base rounded-lg text-[0.85rem] focus:ring-2 focus:ring-primary/10 transition-all outline-none font-medium"
                  />
                  {errors.email_address && <p className="text-[0.65rem] text-red-500 font-bold">{errors.email_address.message}</p>}
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-3 sticky bottom-0 bg-white border-t mt-4 pb-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-100 text-text-light rounded-lg text-sm font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:opacity-90 transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50 min-w-[120px]"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

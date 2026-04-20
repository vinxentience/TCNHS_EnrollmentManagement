
import { StudentRecord } from '../types';
import { ENROLLMENT_LIMITS, PathwayKey } from '../constants/enrollment';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from 'recharts';
import { Users, Sun, Moon, TriangleAlert, CheckCircle2, TrendingUp } from 'lucide-react';

interface AnalyticsDashboardProps {
  students: StudentRecord[];
}

export default function AnalyticsDashboard({ students }: AnalyticsDashboardProps) {
  const morningCount = students.filter(s => s.session === 'Morning').length;
  const afternoonCount = students.filter(s => s.session === 'Afternoon').length;
  const totalCount = students.length;

  const getStatus = (current: number, max: number) => {
    if (max === 0) return { label: 'No Slots', color: 'text-slate-400', bg: 'bg-slate-100', percent: 0 };
    const ratio = current / max;
    if (ratio >= 0.95) return { label: 'FULL', color: 'text-red-600', bg: 'bg-red-100', percent: ratio * 100 };
    if (ratio >= 0.7) return { label: 'NEARLY FULL', color: 'text-amber-600', bg: 'bg-amber-100', percent: ratio * 100 };
    return { label: 'FREE', color: 'text-emerald-600', bg: 'bg-emerald-100', percent: ratio * 100 };
  };

  const pathwayStats = Object.entries(ENROLLMENT_LIMITS.pathways).map(([name, limits]) => {
    const morning = students.filter(s => s.pathway === name && s.session === 'Morning').length;
    const afternoon = students.filter(s => s.pathway === name && s.session === 'Afternoon').length;
    return {
      name,
      morning,
      afternoon,
      total: morning + afternoon,
      limit: limits
    };
  });

  const chartData = pathwayStats.map(stat => ({
    name: stat.name.split(' ')[0], // Short name for chart
    Full: stat.name,
    Morning: stat.morning,
    Afternoon: stat.afternoon,
    Limit: stat.limit.total
  }));

  const sessionData = [
    { name: 'Morning', value: morningCount, max: ENROLLMENT_LIMITS.total.morning, color: '#f59e0b' },
    { name: 'Afternoon', value: afternoonCount, max: ENROLLMENT_LIMITS.total.afternoon, color: '#6366f1' }
  ];

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-border-base shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-text-light uppercase tracking-wider">Total Enrollees</h3>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-black text-text-dark">{totalCount}</p>
              <p className="text-xs text-text-light font-medium mt-1">out of {ENROLLMENT_LIMITS.total.total} max capacity</p>
            </div>
            <div className="text-right">
              <span className={cn(
                "px-2 py-1 rounded text-[10px] font-black uppercase",
                getStatus(totalCount, ENROLLMENT_LIMITS.total.total).bg,
                getStatus(totalCount, ENROLLMENT_LIMITS.total.total).color
              )}>
                {getStatus(totalCount, ENROLLMENT_LIMITS.total.total).label}
              </span>
            </div>
          </div>
          <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(totalCount / ENROLLMENT_LIMITS.total.total) * 100}%` }}
              className="h-full bg-primary"
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-border-base shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
              <Sun className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-text-light uppercase tracking-wider">Morning Session</h3>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-black text-text-dark">{morningCount}</p>
              <p className="text-xs text-text-light font-medium mt-1">out of {ENROLLMENT_LIMITS.total.morning} slots</p>
            </div>
            <div className="text-right">
               <span className={cn(
                "px-2 py-1 rounded text-[10px] font-black uppercase",
                getStatus(morningCount, ENROLLMENT_LIMITS.total.morning).bg,
                getStatus(morningCount, ENROLLMENT_LIMITS.total.morning).color
              )}>
                {getStatus(morningCount, ENROLLMENT_LIMITS.total.morning).label}
              </span>
            </div>
          </div>
          <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
             <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(morningCount / ENROLLMENT_LIMITS.total.morning) * 100}%` }}
              className="h-full bg-amber-500"
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-border-base shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
              <Moon className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-text-light uppercase tracking-wider">Afternoon Session</h3>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-black text-text-dark">{afternoonCount}</p>
              <p className="text-xs text-text-light font-medium mt-1">out of {ENROLLMENT_LIMITS.total.afternoon} slots</p>
            </div>
            <div className="text-right">
               <span className={cn(
                "px-2 py-1 rounded text-[10px] font-black uppercase",
                getStatus(afternoonCount, ENROLLMENT_LIMITS.total.afternoon).bg,
                getStatus(afternoonCount, ENROLLMENT_LIMITS.total.afternoon).color
              )}>
                {getStatus(afternoonCount, ENROLLMENT_LIMITS.total.afternoon).label}
              </span>
            </div>
          </div>
          <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
             <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(afternoonCount / ENROLLMENT_LIMITS.total.afternoon) * 100}%` }}
              className="h-full bg-indigo-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pathway Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-border-base shadow-sm h-[400px] flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-text-dark flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Pathway Enrollment Breakdown
            </h3>
          </div>
          <div className="flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                />
                <YAxis 
                   axisLine={false} 
                   tickLine={false} 
                   tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="Morning" stackId="a" fill="#fbbf24" radius={[0, 0, 0, 0]} barSize={40} />
                <Bar dataKey="Afternoon" stackId="a" fill="#818cf8" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Slot Monitor */}
        <div className="bg-white p-6 rounded-2xl border border-border-base shadow-sm overflow-y-auto max-h-[400px]">
          <h3 className="font-bold text-text-dark mb-6 sticky top-0 bg-white pb-2">Pathway Slot Monitor</h3>
          <div className="space-y-6">
            {pathwayStats.map((stat) => (
              <div key={stat.name} className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-text-dark uppercase tracking-wide truncate pr-2">{stat.name}</h4>
                  <div className="flex gap-2">
                    <span className={cn(
                      "px-2 py-0.5 rounded-[4px] text-[9px] font-black uppercase",
                      getStatus(stat.total, stat.limit.total).bg,
                      getStatus(stat.total, stat.limit.total).color
                    )}>
                      {getStatus(stat.total, stat.limit.total).label}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-amber-600 flex items-center gap-1"><Sun className="w-3 h-3" /> MORNING</span>
                      <span className="text-text-dark">{stat.morning} / {stat.limit.morning}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full transition-all duration-500", stat.morning >= stat.limit.morning ? 'bg-red-500' : 'bg-amber-400')}
                        style={{ width: `${Math.min((stat.morning / (stat.limit.morning || 1)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-indigo-600 flex items-center gap-1"><Moon className="w-3 h-3" /> AFTERNOON</span>
                      <span className="text-text-dark">{stat.afternoon} / {stat.limit.afternoon}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full transition-all duration-500", stat.afternoon >= stat.limit.afternoon ? 'bg-red-500' : 'bg-indigo-400')}
                        style={{ width: `${Math.min((stat.afternoon / (stat.limit.afternoon || 1)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

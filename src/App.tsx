import React, { useState, useRef, useEffect } from 'react';
import { 
  format, 
  addMonths, 
  startOfMonth, 
  endOfMonth, 
  isWeekend, 
  getDay,
  parse,
  isValid,
  set,
  addDays,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isWithinInterval,
  isToday,
  subMonths,
  eachDayOfInterval
} from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { 
  Calendar, 
  Clock, 
  Plus, 
  Trash2, 
  Download, 
  CheckCircle2, 
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  Sparkles,
  Loader2,
  ExternalLink,
  Users,
  Layers,
  FileText,
  FileSpreadsheet,
  Clipboard,
  Check,
  Search,
  RotateCcw,
  History,
  Clock3,
  Database,
  Map,
  GripVertical,
  X,
  Zap,
  Upload,
  Image as ImageIcon
, Link as LinkIcon} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
type DayOption = 'weekdays' | 'weekends' | 'custom';

type CustomDayConfig = {
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  title: string;
  link?: string;
  category?: 'live-sessions-aig' | 'qna-sessions-aig' | 'qna-sessions-bsiai';
  instructors?: string[];
};

type QnaDayConfig = {
  type: 'normal' | 'open-mic';
  instructors: string[];
  startTime?: string;
  endTime?: string;
  title?: string;
  link?: string;
  platform?: 'ZOOM' | 'MEET';
  category?: 'qna-sessions-aig' | 'qna-sessions-bsiai' | string;
};

type TimeSlot = {
  id: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  sundayStartTime?: string;
  sundayEndTime?: string;
  tueThuStartTime?: string;
  tueThuEndTime?: string;
  tueThuTitle?: string;
  title: string;
  description: string;
  sessionLink: string; // For Q&A
  saturdayLink: string; // For LIVE
  sundayLink: string;   // For LIVE
  sessionPlatform: 'ZOOM' | 'MEET';
  category: 'qna-sessions-aig' | 'live-sessions-aig' | 'qna-sessions-bsiai';
  instructors: string[];
  instructorsTue?: string[];
  instructorsThu?: string[];
  course: string[];
  courseLogic: 'sequential' | 'combined' | 'hybrid';
  batch: string[];
  courseGroup: string;
  customDayConfigs?: { [dayOfWeek: number]: CustomDayConfig };
  qnaDayConfigs?: { [dayOfWeek: number]: QnaDayConfig };
  qnaDayFilter?: number[];
};

type GeneratedRow = {
  title: string;
  description: string;
  sessionLink: string;
  sessionPlatform: string;
  category: string;
  startTime: string;
  endTime: string;
  instructors: string;
  course: string;
  batch: string;
  courseGroup: string;
};

type SavedSchedule = {
  data: GeneratedRow[];
  originalData?: GeneratedRow[];
  skippedDates?: string[];
  startDate: string;
  endDate: string;
  dayOption: DayOption;
  customDays: number[];
  timeSlots: TimeSlot[];
  timestamp: string;
};

const SearchableInput = ({ 
  value, 
  onChange, 
  recentOptions, 
  isMandatory = false,
  onRemove,
  showRemove = false,
  placeholder = "Search..."
}: { 
  value: string, 
  onChange: (val: string) => void, 
  recentOptions: string[],
  isMandatory?: boolean,
  onRemove?: () => void,
  showRemove?: boolean,
  placeholder?: string,
  key?: React.Key
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = recentOptions.filter(opt => 
    opt.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`relative ${isOpen ? 'z-[100]' : ''}`} ref={containerRef}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input 
            type="text" 
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setSearch(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={isMandatory ? `${placeholder}*...` : `${placeholder}...`}
            className="w-full bg-white/[0.05] border border-brand-border rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500"
          />
          <Search size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
        </div>
        {showRemove && (
          <button 
            onClick={onRemove}
            className="p-2.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (filteredOptions.length > 0 || search.length > 0) && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute z-50 w-full mt-2 bg-[#09090b] border border-brand-border rounded-xl shadow-2xl max-h-40 overflow-y-auto custom-scrollbar p-1"
          >
            {filteredOptions.length > 0 ? (
              <div className="space-y-0.5">
                <div className="px-2 py-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">Recent</div>
                {filteredOptions.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      onChange(opt);
                      setIsOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-white/[0.05] rounded-lg transition-colors flex items-center justify-between group"
                  >
                    {opt}
                    <ChevronRight size={10} className="text-slate-500 opacity-0 group-hover:opacity-100 transition-all" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-3 py-4 text-center text-xs text-slate-400 font-medium italic">
                No recent matches
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

import { 
  DndContext, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  DragEndEvent, 
  DragOverEvent, 
  DragStartEvent, 
  closestCenter 
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  CurriculumBlueprint, 
  DEFAULT_CURRICULUM_BLUEPRINT, 
  getSynchronizedCourseIDs,
  CurriculumPhase,
  CurriculumSession,
  resolveLiveSessionLink,
  parseIdList,
  resolvePhaseCourseIds,
  PRESET_INSTRUCTORS
} from './lib/curriculum';
import { parseCurriculumFromImage } from './lib/gemini';

const IST_TIMEZONE = 'Asia/Kolkata';

const DAYS_OF_WEEK = [
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
  { label: 'Sun', value: 0 },
];

const CustomDatePicker = ({ 
  label, 
  value, 
  onChange, 
  startDate, 
  endDate 
}: { 
  label: string, 
  value: string, 
  onChange: (val: string) => void,
  startDate: string,
  endDate: string
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(parse(value, 'yyyy-MM-dd', new Date()));
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync viewDate when value changes externally (e.g. if we want the calendar to jump to the selected date)
  useEffect(() => {
    if (isOpen) {
      setViewDate(parse(value, 'yyyy-MM-dd', new Date()));
    }
  }, [isOpen, value]);

  const selectedDate = parse(value, 'yyyy-MM-dd', new Date());
  const startRange = parse(startDate, 'yyyy-MM-dd', new Date());
  const endRange = parse(endDate, 'yyyy-MM-dd', new Date());

  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(monthStart);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const nextMonth = () => setViewDate(addMonths(viewDate, 1));
  const prevMonth = () => setViewDate(subMonths(viewDate, 1));

  const handleDateClick = (date: Date) => {
    onChange(format(date, 'yyyy-MM-dd'));
    setIsOpen(false);
  };

  return (
    <div className={`space-y-1.5 relative ${isOpen ? 'z-[100]' : ''}`} ref={popoverRef}>
      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">{label}</span>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-white/[0.05] border border-brand-border rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 hover:bg-white/5 hover:border-slate-300"
      >
        <span className="font-semibold">{format(selectedDate, 'MMM d, yyyy')}</span>
        <Calendar size={16} className="text-slate-400" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 mt-2 w-72 bg-[#09090b] border border-brand-border rounded-2xl shadow-2xl z-[100] p-4 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-100">
                {format(viewDate, 'MMMM yyyy')}
              </h3>
              <div className="flex gap-1">
                <button 
                  type="button"
                  onClick={prevMonth}
                  className="p-1.5 hover:bg-white/[0.1] rounded-lg text-slate-400 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <button 
                  type="button"
                  onClick={nextMonth}
                  className="p-1.5 hover:bg-white/[0.1] rounded-lg text-slate-400 transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Days of week */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(day => (
                <div key={day} className="text-center text-[10px] font-bold text-slate-400 uppercase py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((date, i) => {
                const isCurrentMonth = isSameMonth(date, monthStart);
                const isSelected = isSameDay(date, selectedDate);
                const isTodayDate = isToday(date);
                
                // Range logic
                let isInRange = false;
                try {
                  isInRange = isWithinInterval(date, { 
                    start: startRange < endRange ? startRange : endRange, 
                    end: startRange < endRange ? endRange : startRange 
                  });
                } catch (e) {
                  // Fallback if dates are invalid
                }

                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleDateClick(date)}
                    className={`
                      relative h-9 w-full rounded-lg text-xs transition-all flex items-center justify-center
                      ${!isCurrentMonth ? 'text-slate-500' : 'text-slate-500'}
                      ${isSelected ? 'bg-brand-accent-violet text-white font-bold shadow-md z-10' : 'hover:bg-white/[0.05]'}
                      ${isInRange && !isSelected ? 'bg-brand-accent-violet/10 text-indigo-700 font-medium' : ''}
                    `}
                  >
                    <span className="relative z-10">{format(date, 'd')}</span>
                    {isTodayDate && !isSelected && (
                      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-brand-accent-violet rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const InstructorSelect = ({
  value,
  onChange,
  className = '',
  allowInherit = false,
  inheritLabel = 'Use Global Instructor'
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  allowInherit?: boolean;
  inheritLabel?: string;
}) => {
  const [isCustom, setIsCustom] = useState(() => {
    if (!value) return false;
    return !PRESET_INSTRUCTORS.some(p => p.id === value);
  });

  useEffect(() => {
    if (value && !PRESET_INSTRUCTORS.some(p => p.id === value)) {
      setIsCustom(true);
    } else if (PRESET_INSTRUCTORS.some(p => p.id === value) || !value) {
      setIsCustom(false);
    }
  }, [value]);

  const currentPreset = PRESET_INSTRUCTORS.find(p => p.id === value);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <select
        value={isCustom ? '__custom__' : (value || '')}
        onChange={(e) => {
          const val = e.target.value;
          if (val === '__custom__') {
            setIsCustom(true);
          } else {
            setIsCustom(false);
            onChange(val);
          }
        }}
        className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 shadow-sm cursor-pointer"
      >
        {allowInherit ? (
          <option value="" className="bg-slate-900 text-slate-400">
            -- {inheritLabel} --
          </option>
        ) : (
          <option value="" className="bg-slate-900 text-slate-400">
            -- Select Instructor --
          </option>
        )}
        {PRESET_INSTRUCTORS.map(preset => (
          <option key={preset.id} value={preset.id} className="bg-slate-900 text-slate-100 font-medium">
            {preset.name}
          </option>
        ))}
        <option value="__custom__" className="bg-slate-900 text-brand-accent-teal font-medium">
          + Enter Custom Instructor ID...
        </option>
      </select>

      {/* When Team AI Career accelerator is selected */}
      {currentPreset && !isCustom && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px]">
          <span className="font-semibold text-emerald-400">CSV Column Value:</span>
          <code className="font-mono text-emerald-300 font-bold truncate select-all">{currentPreset.id}</code>
        </div>
      )}

      {/* When custom ID is entered */}
      {isCustom && (
        <div className="flex items-center gap-1.5 pt-0.5">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste or enter custom Instructor ID..."
            className="flex-1 bg-white/5 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-accent-violet/50"
          />
          <button
            type="button"
            onClick={() => {
              setIsCustom(false);
              onChange(PRESET_INSTRUCTORS[0].id);
            }}
            className="px-2 py-1 bg-white/10 hover:bg-white/20 text-slate-300 rounded text-[10px] font-bold shrink-0 transition-colors cursor-pointer"
            title="Switch back to Team AI Career accelerator preset"
          >
            Use Preset
          </button>
        </div>
      )}
    </div>
  );
};

const SortableSession = ({ 
  session, 
  phaseId, 
  sessionIndex,
  onRename, 
  onDelete
}: { 
  key?: React.Key;
  session: CurriculumSession; 
  phaseId: string;
  sessionIndex?: number;
  onRename: (phaseId: string, sessionId: string, newTitle: string) => void;
  onDelete: (phaseId: string, sessionId: string) => void;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ 
    id: session.id,
    data: { type: 'Session', session, phaseId }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group flex flex-col gap-2 bg-white/[0.04] border border-white/10 hover:border-brand-accent-teal/40 rounded-xl p-2.5 transition-all shadow-sm"
    >
      {/* Top Row: Drag Handle, Session # badge, Full-Width Visible Title Input, Delete Button */}
      <div className="flex items-center gap-2 w-full">
        <div 
          {...attributes} 
          {...listeners} 
          className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300 p-1 -ml-1 shrink-0 touch-none"
          title="Drag to reorder session"
        >
          <GripVertical size={14} />
        </div>
        {typeof sessionIndex === 'number' && (
          <span className="text-[10px] font-mono font-bold text-slate-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/10 shrink-0">
            #{sessionIndex + 1}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={session.title}
            onChange={(e) => onRename(phaseId, session.id, e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') e.stopPropagation();
            }}
            className="w-full bg-black/30 hover:bg-black/50 focus:bg-black/70 border border-white/10 focus:border-brand-accent-teal/70 text-xs font-semibold text-slate-100 placeholder:text-slate-500 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-accent-teal/40 transition-all leading-normal"
            placeholder="Enter session name..."
            title={session.title || 'Untitled Session'}
          />
        </div>
        <button
          type="button"
          onClick={() => onDelete(phaseId, session.id)}
          className="opacity-60 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all shrink-0 cursor-pointer"
          title="Delete session"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};

const SortablePhase = ({ 
  phase, 
  onRenameSession, 
  onDeleteSession, 
  onAddSession, 
  onDeletePhase, 
  onRenamePhase, 
  onUpdatePhase, 
  onUpdatePhaseTiming,
  onOpenDaysPopup
}: { 
  key?: React.Key;
  phase: CurriculumPhase;
  onRenameSession: (phaseId: string, sessionId: string, newTitle: string) => void;
  onDeleteSession: (phaseId: string, sessionId: string) => void;
  onAddSession: (phaseId: string) => void;
  onDeletePhase: (phaseId: string) => void;
  onRenamePhase: (phaseId: string, newName: string) => void;
  onUpdatePhase: (phaseId: string, updates: Partial<CurriculumPhase>) => void;
  onUpdatePhaseTiming?: (phaseId: string, dayValue: number, key: 'startTime' | 'endTime', value: string, isPeriodChange?: boolean) => void;
  onOpenDaysPopup?: (phaseId: string, days: number[]) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ 
    id: phase.id,
    data: { type: 'Phase', phase }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className={`bg-white/[0.03] border ${isDragging ? 'border-indigo-400 shadow-md ring-2 ring-brand-accent-violet/40' : 'border-brand-border'} rounded-2xl p-4 space-y-4`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button 
            {...attributes} 
            {...listeners}
            className="cursor-move p-1 -ml-1 text-slate-500 hover:text-brand-accent-violet hover:bg-white/[0.1] rounded transition-colors touch-none shrink-0"
          >
            <GripVertical size={14} />
          </button>
          <input 
            type="text"
            value={phase.name}
            onChange={(e) => onRenamePhase(phase.id, e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') e.stopPropagation();
            }}
            className="flex-1 min-w-[120px] bg-transparent border border-transparent hover:border-slate-300 focus:bg-white/5 focus:border-indigo-400 text-xs font-bold text-slate-200 uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-brand-accent-violet/40 px-2 py-1 rounded transition-all m-0"
            placeholder="Phase Name"
          />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onAddSession(phase.id)}
            className="flex items-center gap-1.5 text-[10px] font-bold text-brand-accent-teal hover:text-indigo-700 transition-colors bg-brand-accent-violet/10 px-2 py-1 rounded-lg"
          >
            <Plus size={12} />
            Add Session
          </button>
          <button
            onClick={() => {
              onDeletePhase(phase.id);
            }}
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      
      <div className="flex flex-col gap-2 bg-black/20 p-2 rounded-xl border border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <label className="text-[10px] text-slate-400 uppercase font-bold w-12 shrink-0">Day</label>
            <div className="flex flex-wrap gap-1 flex-1">
              {[{l:'S',v:0}, {l:'M',v:1}, {l:'T',v:2}, {l:'W',v:3}, {l:'T',v:4}, {l:'F',v:5}, {l:'S',v:6}].map(d => {
                const isActive = phase.daysOfWeek?.includes(d.v) || (phase.daysOfWeek === undefined && phase.dayOfWeek === d.v);
                return (
                  <button
                    key={d.v}
                    onClick={() => {
                      let current = phase.daysOfWeek;
                      if (!current) {
                        current = (phase.dayOfWeek !== undefined && phase.dayOfWeek !== 'all') ? [phase.dayOfWeek] : [];
                      }
                      let newDays = current.includes(d.v) ? current.filter(x => x !== d.v) : [...current, d.v];
                      onUpdatePhase(phase.id, { daysOfWeek: newDays, dayOfWeek: 'all' });
                      if (onOpenDaysPopup) {
                        onOpenDaysPopup(phase.id, newDays);
                      }
                    }}
                    className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center transition-colors ${isActive ? 'bg-brand-accent-violet text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                  >
                    {d.l}
                  </button>
                );
              })}
              {((!phase.daysOfWeek || phase.daysOfWeek.length === 0) && (phase.dayOfWeek === undefined || phase.dayOfWeek === 'all')) && <span className="text-[10px] text-slate-500 ml-1 leading-6 italic">Any</span>}
            </div>
          </div>
          {onOpenDaysPopup && (
            <button
              type="button"
              onClick={() => {
                let current = phase.daysOfWeek;
                if (!current) {
                  current = (phase.dayOfWeek !== undefined && phase.dayOfWeek !== 'all') ? [phase.dayOfWeek] : [];
                }
                onOpenDaysPopup(phase.id, current);
              }}
              className="text-[9px] font-bold text-brand-accent-teal hover:underline cursor-pointer"
              title="Apply active days to all phases"
            >
              Apply to All Phases
            </button>
          )}
        </div>
        {(() => {
          const activeDays = phase.daysOfWeek && phase.daysOfWeek.length > 0 
            ? phase.daysOfWeek 
            : (phase.dayOfWeek !== undefined && phase.dayOfWeek !== 'all' ? [phase.dayOfWeek] : []);
            
          if (activeDays.length > 0) {
            return (
              <div className="flex flex-col gap-1.5 mt-2 pt-2 border-t border-white/10">
                {activeDays.sort().map(dayVal => {
                  const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayVal];
                  const st = phase.dayTimes?.[dayVal]?.startTime || phase.startTime || '';
                  const et = phase.dayTimes?.[dayVal]?.endTime || phase.endTime || '';
                  
                  return (
                    <div key={dayVal} className="flex items-center gap-2">
                      <label className="text-[10px] text-brand-accent-teal uppercase font-bold w-12 shrink-0">{dayName}</label>
                      <div className="flex flex-col 2xl:flex-row items-start 2xl:items-center gap-1 flex-1">
                        <div onPointerDown={(e) => e.stopPropagation()} className="w-full 2xl:w-auto 2xl:flex-1 min-w-0">
                          <TimeInput12h 
                            value={st || '00:00'} 
                            onChange={(val) => {
                              if (onUpdatePhaseTiming) {
                                onUpdatePhaseTiming(phase.id, dayVal, 'startTime', val, false);
                              } else {
                                onUpdatePhase(phase.id, { dayTimes: { ...(phase.dayTimes || {}), [dayVal]: { startTime: val, endTime: et } } });
                              }
                            }} 
                            onPeriodChange={(val) => {
                              if (onUpdatePhaseTiming) {
                                onUpdatePhaseTiming(phase.id, dayVal, 'startTime', val, true);
                              }
                            }}
                          />
                        </div>
                        <span className="hidden 2xl:block text-[10px] text-slate-500">-</span>
                        <div onPointerDown={(e) => e.stopPropagation()} className="w-full 2xl:w-auto 2xl:flex-1 min-w-0">
                          <TimeInput12h 
                            value={et || '00:00'} 
                            onChange={(val) => {
                              if (onUpdatePhaseTiming) {
                                onUpdatePhaseTiming(phase.id, dayVal, 'endTime', val, false);
                              } else {
                                onUpdatePhase(phase.id, { dayTimes: { ...(phase.dayTimes || {}), [dayVal]: { startTime: st, endTime: val } } });
                              }
                            }} 
                            onPeriodChange={(val) => {
                              if (onUpdatePhaseTiming) {
                                onUpdatePhaseTiming(phase.id, dayVal, 'endTime', val, true);
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          } else {
            return (
              <div className="flex items-center gap-2">
                <label className="text-[10px] text-slate-400 uppercase font-bold w-12 shrink-0">Time</label>
                <div className="flex flex-col 2xl:flex-row items-start 2xl:items-center gap-1 flex-1">
                  <div onPointerDown={(e) => e.stopPropagation()} className="w-full 2xl:w-auto 2xl:flex-1 min-w-0"><TimeInput12h value={phase.startTime || '00:00'} onChange={(val) => onUpdatePhase(phase.id, { startTime: val })} /></div>
                  <span className="hidden 2xl:block text-[10px] text-slate-500">-</span>
                  <div onPointerDown={(e) => e.stopPropagation()} className="w-full 2xl:w-auto 2xl:flex-1 min-w-0"><TimeInput12h value={phase.endTime || '00:00'} onChange={(val) => onUpdatePhase(phase.id, { endTime: val })} /></div>
                </div>
              </div>
            );
          }
        })()}
        
        {/* Phase Meta Data */}
        <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2">
            <label className="text-[10px] text-slate-400 uppercase font-bold w-16 shrink-0">Instructor</label>
            <div className="flex-1 min-w-0" onPointerDown={(e) => e.stopPropagation()}>
              <InstructorSelect 
                value={(phase.instructors || [])[0] || ''}
                onChange={(val) => onUpdatePhase(phase.id, { instructors: val ? [val] : [] })}
                allowInherit={true}
                inheritLabel="Use Global Instructor"
              />
            </div>
          </div>
        </div>
      </div>
      
      <SortableContext items={phase.sessions.map(s => s.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
          {phase.sessions.map((session, sIdx) => (
            <SortableSession 
              key={session.id} 
              session={session} 
              sessionIndex={sIdx}
              phaseId={phase.id}
              onRename={onRenameSession}
              onDelete={onDeleteSession}
            />
          ))}
          {phase.sessions.length === 0 && (
            <div className="text-center py-6 border border-dashed border-brand-border rounded-xl bg-white/[0.02]">
              <p className="text-xs text-slate-400 font-medium">No sessions in this phase</p>
              <button
                type="button"
                onClick={() => onAddSession(phase.id)}
                className="mt-2 text-[10px] font-bold text-brand-accent-teal hover:underline cursor-pointer"
              >
                + Add First Session
              </button>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
};

function parseCSV(text: string): string[][] {
  const lines: string[][] = [];
  let row: string[] = [];
  let inQuotes = false;
  let currentVal = '';
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i+1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      row.push(currentVal.trim());
      lines.push(row);
      row = [];
      currentVal = '';
    } else {
      currentVal += char;
    }
  }
  if (row.length > 0 || currentVal !== '') {
    row.push(currentVal.trim());
    lines.push(row);
  }
  return lines.filter(r => r.length > 0 && r.some(cell => cell !== ''));
}

const TimeInput12h = ({ value, onChange, label, onPeriodChange }: { value: string, onChange: (val: string) => void, label?: string, onPeriodChange?: (val: string) => void }) => {
    const [h24, m] = value.split(':').map(Number);
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;

    const [isHourOpen, setIsHourOpen] = useState(false);
    const [isMinuteOpen, setIsMinuteOpen] = useState(false);
    
    const hourRef = useRef<HTMLDivElement>(null);
    const minuteRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (hourRef.current && !hourRef.current.contains(event.target as Node)) {
          setIsHourOpen(false);
        }
        if (minuteRef.current && !minuteRef.current.contains(event.target as Node)) {
          setIsMinuteOpen(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const updateTime = (newH12: number, newM: number, newPeriod: 'AM' | 'PM') => {
      let newH24 = newH12;
      if (newPeriod === 'PM' && newH12 < 12) newH24 += 12;
      if (newPeriod === 'AM' && newH12 === 12) newH24 = 0;
      const newVal = `${newH24.toString().padStart(2, '0')}:${newM.toString().padStart(2, '0')}`;
      onChange(newVal);
      return newVal;
    };

    return (
      <div className={`${label ? 'space-y-1.5' : ''} ${isHourOpen || isMinuteOpen ? 'relative z-[100]' : ''}`}>
        {label && <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{label}</span>}
        <div className="flex items-center justify-between bg-white/5 border border-brand-border rounded-xl px-2 py-1.5 shadow-sm  focus-within:ring-brand-accent-violet/20 focus-within:border-brand-accent-violet/50 transition-all">
          
          {/* Hour Selector */}
          <div className={`relative ${isHourOpen ? 'z-[100]' : ''}`} ref={hourRef}>
            <button 
              type="button"
              onClick={() => { setIsHourOpen(!isHourOpen); setIsMinuteOpen(false); }}
              className="text-xs font-semibold focus:outline-none cursor-pointer text-slate-200 hover:text-brand-accent-teal transition-colors min-w-[18px] text-center"
            >
              {h12}
            </button>
            <AnimatePresence>
              {isHourOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-32 bg-[#09090b] border border-brand-border rounded-xl shadow-2xl z-[100] p-2 grid grid-cols-3 gap-1"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => { updateTime(h, m, period); setIsHourOpen(false); }}
                      className={`h-9 rounded-lg text-xs transition-all flex items-center justify-center ${
                        h12 === h 
                          ? 'bg-brand-accent-violet text-white font-bold shadow-md' 
                          : 'text-slate-400 hover:bg-brand-accent-teal/10 hover:text-brand-accent-teal'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span className="text-slate-500 font-bold">:</span>

          {/* Minute Selector */}
          <div className={`relative ${isMinuteOpen ? 'z-[100]' : ''}`} ref={minuteRef}>
            <button 
              type="button"
              onClick={() => { setIsMinuteOpen(!isMinuteOpen); setIsHourOpen(false); }}
              className="text-xs font-semibold focus:outline-none cursor-pointer text-slate-200 hover:text-brand-accent-teal transition-colors min-w-[18px] text-center"
            >
              {m.toString().padStart(2, '0')}
            </button>
            <AnimatePresence>
              {isMinuteOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-48 bg-[#09090b] border border-brand-border rounded-xl shadow-2xl z-[100] p-2 grid grid-cols-5 gap-1 max-h-[240px] overflow-y-auto custom-scrollbar"
                >
                  {Array.from({ length: 60 }, (_, i) => i).map(min => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => { updateTime(h12, min, period); setIsMinuteOpen(false); }}
                      className={`h-8 rounded-lg text-[10px] transition-all flex items-center justify-center ${
                        m === min 
                          ? 'bg-brand-accent-violet text-white font-bold shadow-md' 
                          : 'text-slate-400 hover:bg-brand-accent-teal/10 hover:text-brand-accent-teal'
                      }`}
                    >
                      {min.toString().padStart(2, '0')}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button 
            type="button"
            onClick={() => {
              const nextPeriod = period === 'AM' ? 'PM' : 'AM';
              const newVal = updateTime(h12, m, nextPeriod);
              if (onPeriodChange) onPeriodChange(newVal);
            }}
            className="ml-1 px-2.5 py-1 bg-white/[0.1] rounded-lg text-[10px] font-bold text-slate-500 hover:bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal border-none shadow-glow text-white hover:text-white transition-all uppercase tracking-tight"
          >
            {period}
          </button>
        </div>
      </div>
    );
};

export default function App() {
  // State
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
  const [dayOption, setDayOption] = useState<DayOption>('weekdays');
  const [customDays, setCustomDays] = useState<number[]>([1, 2, 3, 4, 5]); // Default Mon-Fri
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([
    { 
      id: crypto.randomUUID(), 
      startTime: '19:30', 
      endTime: '20:30',
      tueThuStartTime: '18:30',
      tueThuEndTime: '21:30',
      tueThuTitle: 'Open Mic Q&A Session',
      title: 'Q&A session',
      description: '',
      sessionLink: '',
      saturdayLink: '',
      sundayLink: '',
      sessionPlatform: 'ZOOM',
      category: 'qna-sessions-aig',
      instructors: [''],
      instructorsTue: [''],
      instructorsThu: [''],
      course: [''],
      courseLogic: 'combined',
      batch: [''],
      courseGroup: ''
    }
  ]);
  const [generatedSchedule, setGeneratedSchedule] = useState<GeneratedRow[]>([]);
  const [isGenerated, setIsGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [recentInstructors, setRecentInstructors] = useState<string[]>([]);
  const [recentBatches, setRecentBatches] = useState<string[]>([]);
  const [recentCourses, setRecentCourses] = useState<string[]>([]);
  const [customLiveCategories, setCustomLiveCategories] = useState<{label: string, slug: string}[]>(() => {
    const saved = localStorage.getItem('custom_live_categories');
    return saved ? JSON.parse(saved) : [];
  });
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [blueprint, setBlueprint] = useState<CurriculumBlueprint>(DEFAULT_CURRICULUM_BLUEPRINT);
  const [isParsingImage, setIsParsingImage] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [hasSavedData, setHasSavedData] = useState(false);
  const [lastGeneratedTime, setLastGeneratedTime] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [scheduleCategoryFilter, setScheduleCategoryFilter] = useState<string>('all');
  const [includeLiveSessions, setIncludeLiveSessions] = useState<boolean>(true);
  const [includeQnaSessions, setIncludeQnaSessions] = useState<boolean>(false);
  const [includeFfaSessions, setIncludeFfaSessions] = useState<boolean>(false);
  const [ffaSettings, setFfaSettings] = useState<{
    days: number[];
    startTime: string;
    endTime: string;
    title: string;
    sessionLink: string;
    instructors: string[];
    course: string[];
    batch: string[];
    courseGroup: string;
    dayConfigs: {
      [dayOfWeek: number]: {
        startTime: string;
        endTime: string;
        title: string;
        link?: string;
        instructors?: string[];
      }
    };
  }>({
    days: [1, 2, 3, 4, 5],
    startTime: '17:00',
    endTime: '19:00',
    title: 'FFA Session',
    sessionLink: '',
    instructors: ['instructor_1'],
    course: ['64cbc49c-2fda-4873-9825-cbfafa3fabd6'],
    batch: ['d2f53a0d-3577-40d2-aea3-eebc2b7a7cae'],
    courseGroup: 'FFA',
    dayConfigs: {}
  });
  const [timingPopup, setTimingPopup] = useState<{
    isOpen: boolean;
    slotId: string;
    dayValue: number;
    startTime: string;
    endTime: string;
    key: 'startTime' | 'endTime';
  } | null>(null);
  const [ffaTimingPopup, setFfaTimingPopup] = useState<{
    isOpen: boolean;
    dayValue: number;
    startTime: string;
    endTime: string;
    key: 'startTime' | 'endTime';
  } | null>(null);

  const [phaseTimingPopup, setPhaseTimingPopup] = useState<{
    isOpen: boolean;
    phaseId: string;
    dayValue: number;
    startTime: string;
    endTime: string;
    key: 'startTime' | 'endTime';
  } | null>(null);

  const [phaseDaysPopup, setPhaseDaysPopup] = useState<{
    isOpen: boolean;
    phaseId: string;
    days: number[];
  } | null>(null);

  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvSuccess, setCsvSuccess] = useState<string | null>(null);
  const [liveValidationError, setLiveValidationError] = useState<string | null>(null);
  const [mainBatchInput, setMainBatchInput] = useState<string>('');
  const [additionalBatchesInput, setAdditionalBatchesInput] = useState<string>('');
  const [showAdditionalBatches, setShowAdditionalBatches] = useState<boolean>(false);
  const [additionalCourseInputs, setAdditionalCourseInputs] = useState<Record<string, string>>({});
  const [expandedAdditionalCoursePhases, setExpandedAdditionalCoursePhases] = useState<Record<string, boolean>>({});
  const [isEditingDates, setIsEditingDates] = useState<boolean>(false);
  const [skippedDates, setSkippedDates] = useState<string[]>([]);
  const [skipDateDraft, setSkipDateDraft] = useState<string>('');
  const [weekendShiftOnly, setWeekendShiftOnly] = useState<boolean>(true);
  const [cascadeDateEdits, setCascadeDateEdits] = useState<boolean>(true);
  const [originalScheduleSnapshot, setOriginalScheduleSnapshot] = useState<GeneratedRow[]>([]);

  const handleApplyDaysToAll = () => {
    if (!phaseDaysPopup) return;
    const { days } = phaseDaysPopup;
    setBlueprint(prev => {
      const updatedPhases = prev.phases.map(p => ({
        ...p,
        daysOfWeek: [...days],
        dayOfWeek: 'all'
      }));
      const newBlueprint = { ...prev, phases: updatedPhases };
      localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
      return newBlueprint;
    });
    setPhaseDaysPopup(null);
  };

  const [extraLinkDays, setExtraLinkDays] = useState<number[]>([]);

  const ALL_WEEKDAYS_CONFIG = [
    { value: 1, label: 'Monday', short: 'Mon', letter: 'M' },
    { value: 2, label: 'Tuesday', short: 'Tue', letter: 'T' },
    { value: 3, label: 'Wednesday', short: 'Wed', letter: 'W' },
    { value: 4, label: 'Thursday', short: 'Thu', letter: 'T' },
    { value: 5, label: 'Friday', short: 'Fri', letter: 'F' },
    { value: 6, label: 'Saturday', short: 'Sat', letter: 'S' },
    { value: 0, label: 'Sunday', short: 'Sun', letter: 'S' }
  ];

  const updateBlueprintState = (updater: (prev: CurriculumBlueprint) => CurriculumBlueprint) => {
    setBlueprint(prev => {
      const next = updater(prev);
      try {
        localStorage.setItem('curriculum_blueprint', JSON.stringify(next));
      } catch (e) {
        console.error('Failed to save blueprint', e);
      }
      return next;
    });
  };

  const visibleLinkDayValues = React.useMemo(() => {
    const set = new Set<number>(extraLinkDays);
    
    // Add all days configured across phases
    blueprint.phases.forEach(p => {
      if (p.daysOfWeek && p.daysOfWeek.length > 0) {
        p.daysOfWeek.forEach(d => set.add(d));
      } else if (p.dayOfWeek !== undefined && p.dayOfWeek !== 'all') {
        set.add(p.dayOfWeek);
      }
    });

    // Add days with existing links in blueprint
    if (blueprint.globalSaturdayLink?.trim()) set.add(6);
    if (blueprint.globalSundayLink?.trim()) set.add(0);
    if (blueprint.globalDayLinks) {
      Object.entries(blueprint.globalDayLinks).forEach(([d, val]) => {
        if (typeof val === 'string' && val.trim()) set.add(Number(d));
      });
    }

    // Default to Saturday & Sunday if no specific days are active or entered
    if (set.size === 0) {
      set.add(6);
      set.add(0);
    }

    const logicalDayOrder = [1, 2, 3, 4, 5, 6, 0]; // Mon to Sun
    return Array.from(set).sort((a, b) => logicalDayOrder.indexOf(a) - logicalDayOrder.indexOf(b));
  }, [blueprint.phases, blueprint.globalSaturdayLink, blueprint.globalSundayLink, blueprint.globalDayLinks, extraLinkDays]);

  const liveBatches = React.useMemo(
    () => Array.from(new Set((blueprint.globalBatches || []).map(b => b.trim()).filter(Boolean))),
    [blueprint.globalBatches]
  );

  const mainBatch = mainBatchInput.trim() || liveBatches[0] || '';
  const additionalBatches = React.useMemo(
    () => liveBatches.filter(b => b !== mainBatch),
    [liveBatches, mainBatch]
  );

  const duplicateBatchIds = React.useMemo(() => {
    const seen = new Set<string>();
    const mainClean = mainBatchInput.trim();
    if (mainClean) seen.add(mainClean);
    const dupes = new Set<string>();
    parseIdList(additionalBatchesInput).forEach(id => {
      if (seen.has(id)) {
        dupes.add(id);
      } else {
        seen.add(id);
      }
    });
    return Array.from(dupes);
  }, [mainBatchInput, additionalBatchesInput]);

  const currentActiveBatches = Array.from(new Set([
    ...recentBatches,
    ...timeSlots.flatMap(s => s.batch.filter(b => b.trim() !== '')),
    ...liveBatches
  ]));

  const DAYS_LIST = [
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
    { value: 0, label: 'Sunday' }
  ];

  const activeDaysList = (() => {
    if (dayOption === 'weekdays') {
      return DAYS_LIST.filter(d => d.value !== 6 && d.value !== 0);
    } else if (dayOption === 'weekends') {
      return DAYS_LIST.filter(d => d.value === 6 || d.value === 0);
    } else {
      return DAYS_LIST.filter(d => customDays.includes(d.value));
    }
  })();

  // Load recent instructors and saved schedule from localStorage
  useEffect(() => {
    if (timeSlots.length > 0 && !selectedSlotId) {
      setSelectedSlotId(timeSlots[0].id);
    }
  }, [timeSlots, selectedSlotId]);

  useEffect(() => {
    const savedInstructors = localStorage.getItem('recentInstructors');
    if (savedInstructors) {
      try {
        setRecentInstructors(JSON.parse(savedInstructors));
      } catch (e) {
        console.error('Failed to parse recent instructors', e);
      }
    }

    const savedBatches = localStorage.getItem('recentBatches');
    if (savedBatches) {
      try {
        setRecentBatches(JSON.parse(savedBatches));
      } catch (e) {
        console.error('Failed to parse recent batches', e);
      }
    }

    const savedCourses = localStorage.getItem('recentCourses');
    if (savedCourses) {
      try {
        setRecentCourses(JSON.parse(savedCourses));
      } catch (e) {
        console.error('Failed to parse recent courses', e);
      }
    }

    const savedBlueprint = localStorage.getItem('curriculum_blueprint');
    if (savedBlueprint) {
      try {
        const parsed = JSON.parse(savedBlueprint);
        // Migration: If old structure (sessions as object), reset to default
        if (parsed.phases) {
          if (!parsed.globalInstructors || parsed.globalInstructors.length === 0) {
            parsed.globalInstructors = ['7baceb31-cf1d-497e-b6b2-5bccedb9567e'];
          }
          const normalizedBatches = Array.from(
            new Set(((parsed.globalBatches || []) as string[]).map(b => String(b).trim()).filter(Boolean))
          );
          parsed.globalBatches = normalizedBatches;
          setBlueprint(parsed);
          setMainBatchInput(normalizedBatches[0] || '');
          const extras = normalizedBatches.slice(1);
          setAdditionalBatchesInput(extras.join(', '));
          setShowAdditionalBatches(extras.length > 0);
        } else {
          setBlueprint(DEFAULT_CURRICULUM_BLUEPRINT);
          setMainBatchInput('');
          setAdditionalBatchesInput('');
          setShowAdditionalBatches(false);
        }
      } catch (e) {
        console.error('Failed to parse curriculum blueprint', e);
      }
    }

    const savedSchedule = localStorage.getItem('saved_schedule_data');
    if (savedSchedule) {
      try {
        const parsed = JSON.parse(savedSchedule);
        setHasSavedData(true);
        setLastGeneratedTime(parsed.timestamp);
      } catch (e) {
        console.error('Failed to parse saved schedule', e);
      }
    }
  }, []);

  const saveToRecentInstructors = (names: string[]) => {
    const updated = Array.from(new Set([...names.filter(n => n.trim() !== ''), ...recentInstructors])).slice(0, 10);
    setRecentInstructors(updated);
    localStorage.setItem('recentInstructors', JSON.stringify(updated));
  };

  const saveToRecentBatches = (batches: string[]) => {
    const updated = Array.from(new Set([...batches.filter(b => b.trim() !== ''), ...recentBatches])).slice(0, 10);
    setRecentBatches(updated);
    localStorage.setItem('recentBatches', JSON.stringify(updated));
  };

  const saveToRecentCourses = (courses: string[]) => {
    const updated = Array.from(new Set([...courses.filter(c => c.trim() !== ''), ...recentCourses])).slice(0, 10);
    setRecentCourses(updated);
    localStorage.setItem('recentCourses', JSON.stringify(updated));
  };

  const handleAddCustomCategory = () => {
    if (newCatLabel.trim() && newCatSlug.trim()) {
      const updated = [...customLiveCategories, { label: newCatLabel.trim(), slug: newCatSlug.trim() }];
      setCustomLiveCategories(updated);
      localStorage.setItem('custom_live_categories', JSON.stringify(updated));
      setNewCatLabel('');
      setNewCatSlug('');
      setShowCategoryModal(false);
    }
  };

  const isLiveScheduleRow = (item: GeneratedRow) =>
    item.category === 'live-sessions-aig' || customLiveCategories.some(c => c.slug === item.category);

  const getEffectiveDescription = (item: GeneratedRow) => {
    if (isLiveScheduleRow(item) && item.description !== 'FFA Session') {
      return blueprint.globalDescription ?? '';
    }
    return item.description || '';
  };

  const updateLiveDescription = (val: string) => {
    updateBlueprintState(prev => ({ ...prev, globalDescription: val }));
    setGeneratedSchedule(prev => {
      if (prev.length === 0) return prev;
      const updated = prev.map(row =>
        isLiveScheduleRow(row) && row.description !== 'FFA Session'
          ? { ...row, description: val }
          : row
      );
      try {
        const saved = localStorage.getItem('saved_schedule_data');
        if (saved) {
          const parsed = JSON.parse(saved);
          localStorage.setItem('saved_schedule_data', JSON.stringify({ ...parsed, data: updated }));
        }
      } catch (e) {
        console.error('Failed to sync saved schedule description', e);
      }
      return updated;
    });
  };

  // --- Post-generation Edit Dates & Skip Dates Helpers ---
  const parseScheduleDateTime = (str: string): Date | null => {
    if (!str) return null;
    const cleaned = str.replace(/\s*IST\s*$/i, '').trim();
    const parsed = parse(cleaned, 'd MMMM yyyy hh:mm a', new Date());
    return isValid(parsed) ? parsed : null;
  };

  const formatScheduleDateTime = (date: Date): string =>
    `${format(date, 'd MMMM yyyy hh:mm a')} IST`;

  const getRowDateStr = (row: GeneratedRow): string => {
    const dt = parseScheduleDateTime(row.startTime);
    return dt ? format(dt, 'yyyy-MM-dd') : '';
  };

  const getDayLinkForEditedDate = (row: GeneratedRow, newDayOfWeek: number): string => {
    if (!isLiveScheduleRow(row) || row.description === 'FFA Session') return row.sessionLink;
    const dayLink = blueprint.globalDayLinks?.[newDayOfWeek]?.trim();
    if (dayLink) return dayLink;
    if (newDayOfWeek === 6 && blueprint.globalSaturdayLink?.trim()) return blueprint.globalSaturdayLink.trim();
    if (newDayOfWeek === 0 && blueprint.globalSundayLink?.trim()) return blueprint.globalSundayLink.trim();
    return row.sessionLink;
  };

  const applyDateToRow = (row: GeneratedRow, newDateOnly: Date): GeneratedRow => {
    const oldStart = parseScheduleDateTime(row.startTime);
    if (!oldStart) return row;
    const oldEnd = parseScheduleDateTime(row.endTime);
    const durationMs = oldEnd && oldEnd.getTime() > oldStart.getTime()
      ? oldEnd.getTime() - oldStart.getTime()
      : 60 * 60 * 1000;

    const newStart = set(newDateOnly, {
      hours: oldStart.getHours(),
      minutes: oldStart.getMinutes(),
      seconds: 0,
      milliseconds: 0
    });
    const newEnd = new Date(newStart.getTime() + durationMs);

    return {
      ...row,
      startTime: formatScheduleDateTime(newStart),
      endTime: formatScheduleDateTime(newEnd),
      sessionLink: getDayLinkForEditedDate(row, getDay(newStart))
    };
  };

  const getAllowedShiftDays = (rows: GeneratedRow[]): number[] => {
    if (weekendShiftOnly) return [6, 0];
    const detected = new Set<number>();
    rows.forEach(r => {
      const dt = parseScheduleDateTime(r.startTime);
      if (dt) detected.add(getDay(dt));
    });
    return detected.size > 0 ? Array.from(detected) : [0, 1, 2, 3, 4, 5, 6];
  };

  const nextValidShiftDate = (startFrom: Date, allowedDays: number[], excludedSet: Set<string>): Date => {
    let cursor = set(startFrom, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });
    for (let i = 0; i < 730; i++) {
      const key = format(cursor, 'yyyy-MM-dd');
      if (allowedDays.includes(getDay(cursor)) && !excludedSet.has(key)) {
        return cursor;
      }
      cursor = addDays(cursor, 1);
    }
    return cursor;
  };

  const persistScheduleEdits = (nextData: GeneratedRow[], nextSkipped: string[], nextOriginal?: GeneratedRow[]) => {
    setGeneratedSchedule(nextData);
    setSkippedDates(nextSkipped);
    const snapshot = nextOriginal ?? (originalScheduleSnapshot.length > 0 ? originalScheduleSnapshot : nextData);
    if (nextOriginal) setOriginalScheduleSnapshot(nextOriginal);
    try {
      const saved = localStorage.getItem('saved_schedule_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        localStorage.setItem('saved_schedule_data', JSON.stringify({
          ...parsed,
          data: nextData,
          skippedDates: nextSkipped,
          originalData: snapshot
        }));
      }
    } catch (e) {
      console.error('Failed to persist edited schedule dates', e);
    }
  };

  const isShiftableLiveRow = (row: GeneratedRow) =>
    isLiveScheduleRow(row) && row.description !== 'FFA Session';

  const shiftRowsFromIndex = (
    rows: GeneratedRow[],
    startIdx: number,
    anchorDate: Date,
    excludedDatesList: string[],
    targetOnlyLive: boolean
  ): GeneratedRow[] => {
    const excludedSet = new Set(excludedDatesList);
    const allowedDays = getAllowedShiftDays(rows.filter(r => !targetOnlyLive || isShiftableLiveRow(r)));
    const next = [...rows];
    let cursor = set(anchorDate, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });

    for (let i = startIdx; i < next.length; i++) {
      if (targetOnlyLive && !isShiftableLiveRow(next[i])) continue;
      const targetDate = nextValidShiftDate(cursor, allowedDays, excludedSet);
      next[i] = applyDateToRow(next[i], targetDate);
      cursor = addDays(targetDate, 1);
    }
    return next;
  };

  const applySkippedDatesFromBase = (baseRows: GeneratedRow[], nextSkippedList: string[]): GeneratedRow[] => {
    if (nextSkippedList.length === 0) return baseRows.map(r => ({ ...r }));
    const excludedSet = new Set(nextSkippedList);
    const hasCurriculumLive = baseRows.some(isShiftableLiveRow);
    const targetOnlyLive = hasCurriculumLive;
    const allowedDays = getAllowedShiftDays(baseRows.filter(r => !targetOnlyLive || isShiftableLiveRow(r)));

    const next = baseRows.map(r => ({ ...r }));
    let firstAffectedIdx = -1;
    let firstAffectedDate: Date | null = null;

    for (let i = 0; i < next.length; i++) {
      if (targetOnlyLive && !isShiftableLiveRow(next[i])) continue;
      const dt = parseScheduleDateTime(next[i].startTime);
      if (dt && excludedSet.has(format(dt, 'yyyy-MM-dd'))) {
        firstAffectedIdx = i;
        firstAffectedDate = dt;
        break;
      }
    }

    if (firstAffectedIdx === -1 || !firstAffectedDate) {
      return next;
    }

    let cursor = set(firstAffectedDate, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });
    for (let i = firstAffectedIdx; i < next.length; i++) {
      if (targetOnlyLive && !isShiftableLiveRow(next[i])) continue;
      const targetDate = nextValidShiftDate(cursor, allowedDays, excludedSet);
      next[i] = applyDateToRow(next[i], targetDate);
      cursor = addDays(targetDate, 1);
    }
    return next;
  };

  const sortScheduleChronologically = (rows: GeneratedRow[]): GeneratedRow[] =>
    [...rows].sort((a, b) => {
      const da = parseScheduleDateTime(a.startTime)?.getTime() ?? 0;
      const db = parseScheduleDateTime(b.startTime)?.getTime() ?? 0;
      return da - db;
    });

  const handleOpenEditDates = () => {
    if (!isEditingDates) {
      if (originalScheduleSnapshot.length === 0 && generatedSchedule.length > 0) {
        setOriginalScheduleSnapshot(generatedSchedule.map(r => ({ ...r })));
      }
      setIsEditingDates(true);
    } else {
      const sorted = sortScheduleChronologically(generatedSchedule);
      persistScheduleEdits(sorted, skippedDates);
      setIsEditingDates(false);
    }
  };

  const handleEditRowDate = (realIndex: number, newDateStr: string) => {
    if (!newDateStr) return;
    const newDate = parse(newDateStr, 'yyyy-MM-dd', new Date());
    if (!isValid(newDate)) return;

    const targetRow = generatedSchedule[realIndex];
    if (!targetRow) return;

    const targetOnlyLive = isShiftableLiveRow(targetRow);
    let nextRows = [...generatedSchedule];

    if (cascadeDateEdits) {
      nextRows[realIndex] = applyDateToRow(targetRow, newDate);
      const allowedDays = getAllowedShiftDays(nextRows.filter(r => !targetOnlyLive || isShiftableLiveRow(r)));
      const excludedSet = new Set<string>(skippedDates);
      let cursor = addDays(set(newDate, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 }), 1);
      for (let i = realIndex + 1; i < nextRows.length; i++) {
        if (targetOnlyLive && !isShiftableLiveRow(nextRows[i])) continue;
        const nextDt = nextValidShiftDate(cursor, allowedDays, excludedSet);
        nextRows[i] = applyDateToRow(nextRows[i], nextDt);
        cursor = addDays(nextDt, 1);
      }
    } else {
      nextRows[realIndex] = applyDateToRow(targetRow, newDate);
    }

    persistScheduleEdits(nextRows, skippedDates);
  };

  const handleSkipRowDate = (realIndex: number) => {
    const row = generatedSchedule[realIndex];
    if (!row) return;
    const dateStr = getRowDateStr(row);
    const dt = parseScheduleDateTime(row.startTime);
    if (!dateStr || !dt) return;

    const nextSkipped = Array.from(new Set([...skippedDates, dateStr])).sort();
    const targetOnlyLive = isShiftableLiveRow(row);
    const nextRows = shiftRowsFromIndex(
      generatedSchedule,
      realIndex,
      addDays(dt, 1),
      nextSkipped,
      targetOnlyLive
    );
    persistScheduleEdits(sortScheduleChronologically(nextRows), nextSkipped);
  };

  const handleAddSkipDate = (dateStr?: string) => {
    const value = (dateStr ?? skipDateDraft).trim();
    if (!value) return;
    const parsed = parse(value, 'yyyy-MM-dd', new Date());
    if (!isValid(parsed)) return;

    const nextSkipped = Array.from(new Set([...skippedDates, value])).sort();
    setSkipDateDraft('');

    const hasCurriculumLive = generatedSchedule.some(isShiftableLiveRow);
    const targetOnlyLive = hasCurriculumLive;
    const firstIdx = generatedSchedule.findIndex(r => {
      if (targetOnlyLive && !isShiftableLiveRow(r)) return false;
      return getRowDateStr(r) === value;
    });

    if (firstIdx !== -1) {
      const nextRows = shiftRowsFromIndex(
        generatedSchedule,
        firstIdx,
        addDays(parsed, 1),
        nextSkipped,
        targetOnlyLive
      );
      persistScheduleEdits(sortScheduleChronologically(nextRows), nextSkipped);
    } else {
      persistScheduleEdits(generatedSchedule, nextSkipped);
    }
  };

  const handleRemoveSkipDate = (dateToRemove: string) => {
    const nextSkipped = skippedDates.filter(d => d !== dateToRemove);
    const base = originalScheduleSnapshot.length > 0 ? originalScheduleSnapshot : generatedSchedule;
    const recalculated = applySkippedDatesFromBase(base, nextSkipped);
    persistScheduleEdits(sortScheduleChronologically(recalculated), nextSkipped);
  };

  const handleResetEditedDates = () => {
    if (originalScheduleSnapshot.length === 0) return;
    const restored = originalScheduleSnapshot.map(r => ({ ...r }));
    persistScheduleEdits(restored, [], restored);
  };

  const handleSortScheduleNow = () => {
    persistScheduleEdits(sortScheduleChronologically(generatedSchedule), skippedDates);
  };

  const syncGlobalBatchesFromInputs = (nextMainRaw: string, nextAdditionalRaw: string) => {
    const mainClean = nextMainRaw.trim();
    const extras = parseIdList(nextAdditionalRaw).filter(b => b !== mainClean);
    const merged = Array.from(new Set([mainClean, ...extras].filter(Boolean)));
    setLiveValidationError(null);
    updateBlueprintState(prev => ({
      ...prev,
      globalBatches: merged
    }));
  };

  const handleMainBatchChange = (val: string) => {
    setMainBatchInput(val);
    syncGlobalBatchesFromInputs(val, additionalBatchesInput);
  };

  const handleAdditionalBatchesChange = (raw: string) => {
    setAdditionalBatchesInput(raw);
    syncGlobalBatchesFromInputs(mainBatchInput, raw);
  };

  const removeAdditionalBatch = (batchToRemove: string) => {
    const nextExtras = parseIdList(additionalBatchesInput).filter(b => b !== batchToRemove && b !== mainBatchInput.trim());
    const nextExtrasStr = nextExtras.join(', ');
    setAdditionalBatchesInput(nextExtrasStr);
    setAdditionalCourseInputs({});
    syncGlobalBatchesFromInputs(mainBatchInput, nextExtrasStr);
  };

  const clearAdditionalBatches = () => {
    setAdditionalBatchesInput('');
    setAdditionalCourseInputs({});
    syncGlobalBatchesFromInputs(mainBatchInput, '');
  };

  const updatePhaseMainCourseId = (phaseId: string, courseId: string) => {
    setLiveValidationError(null);
    updateBlueprintState(prev => {
      const targetBatches = Array.from(new Set((prev.globalBatches || []).map(b => b.trim()).filter(Boolean)));
      const primaryBatch = mainBatchInput.trim() || targetBatches[0] || '';
      const nextBatchPhaseIds: Record<string, Record<string, string>> = { ...prev.batchPhaseIds };

      if (primaryBatch) {
        nextBatchPhaseIds[primaryBatch] = {
          ...(nextBatchPhaseIds[primaryBatch] || {}),
          [phaseId]: courseId
        };
      }

      const nextPhases = prev.phases.map(p => {
        if (p.id !== phaseId) return p;
        const existingExtras =
          additionalBatches.length > 0
            ? additionalBatches.map((b, i) => {
                const mapped = nextBatchPhaseIds[b]?.[phaseId];
                if (mapped !== undefined) return mapped.trim();
                return parseIdList(p.courseId || '')[i + 1] ?? '';
              })
            : parseIdList(p.courseId || '').slice(1);
        return {
          ...p,
          courseId: [courseId.trim(), ...existingExtras.filter(Boolean)].filter(Boolean).join(', ')
        };
      });

      return {
        ...prev,
        phases: nextPhases,
        batchPhaseIds: nextBatchPhaseIds
      };
    });
  };

  const updatePhaseAdditionalCourseIds = (phaseId: string, raw: string) => {
    setLiveValidationError(null);
    setAdditionalCourseInputs(prev => ({ ...prev, [phaseId]: raw }));
    const extraIds = parseIdList(raw);

    updateBlueprintState(prev => {
      const targetBatches = Array.from(new Set((prev.globalBatches || []).map(b => b.trim()).filter(Boolean)));
      const primaryBatch = mainBatchInput.trim() || targetBatches[0] || '';
      const extraBatches = targetBatches.filter(b => b !== primaryBatch);
      const nextBatchPhaseIds: Record<string, Record<string, string>> = { ...prev.batchPhaseIds };

      extraBatches.forEach((b, idx) => {
        nextBatchPhaseIds[b] = {
          ...(nextBatchPhaseIds[b] || {}),
          [phaseId]: extraIds[idx] ?? ''
        };
      });

      const nextPhases = prev.phases.map(p => {
        if (p.id !== phaseId) return p;
        const mainCourseId = primaryBatch
          ? (nextBatchPhaseIds[primaryBatch]?.[phaseId] ?? parseIdList(p.courseId || '')[0] ?? '')
          : (parseIdList(p.courseId || '')[0] ?? '');
        return {
          ...p,
          courseId: [mainCourseId.trim(), ...extraIds].filter(Boolean).join(', ')
        };
      });

      return {
        ...prev,
        phases: nextPhases,
        batchPhaseIds: nextBatchPhaseIds
      };
    });
  };

  const updatePhaseCourseIdForBatch = (batch: string, phaseId: string, courseId: string) => {
    setLiveValidationError(null);
    if (batch !== mainBatch) {
      setAdditionalCourseInputs(prev => {
        if (!(phaseId in prev)) return prev;
        const next = { ...prev };
        delete next[phaseId];
        return next;
      });
    }
    updateBlueprintState(prev => {
      const nextBatchPhaseIds: Record<string, Record<string, string>> = {
        ...prev.batchPhaseIds,
        [batch]: {
          ...(prev.batchPhaseIds[batch] || {}),
          [phaseId]: courseId
        }
      };

      const targetBatches = Array.from(new Set((prev.globalBatches || []).map(b => b.trim()).filter(Boolean)));
      const nextPhases = prev.phases.map(p => {
        if (p.id !== phaseId) return p;
        const resolved = resolvePhaseCourseIds(p, targetBatches, nextBatchPhaseIds);
        return {
          ...p,
          courseId: resolved.filter(Boolean).join(', ')
        };
      });

      return {
        ...prev,
        phases: nextPhases,
        batchPhaseIds: nextBatchPhaseIds
      };
    });
  };

  const clearPhaseAdditionalCourseIds = (phaseId: string) => {
    setAdditionalCourseInputs(prev => {
      const next = { ...prev };
      delete next[phaseId];
      return next;
    });
    updatePhaseAdditionalCourseIds(phaseId, '');
  };

  const removePhaseAdditionalCourseIdAt = (phaseId: string, currentExtras: string[], removeIndex: number) => {
    const nextExtras = currentExtras.filter((_, idx) => idx !== removeIndex);
    setAdditionalCourseInputs(prev => {
      const next = { ...prev };
      delete next[phaseId];
      return next;
    });
    updatePhaseAdditionalCourseIds(phaseId, nextExtras.join(', '));
  };

  const updateBlueprintBatchId = (batch: string, phaseId: string, courseId: string) => {
    updatePhaseCourseIdForBatch(batch, phaseId, courseId);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingImage(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const base64Content = base64Data.split(',')[1];
        
        try {
          const extractedPhases = await parseCurriculumFromImage(base64Content, file.type);
          
          if (extractedPhases && extractedPhases.length > 0) {
            const newBlueprint = {
              ...blueprint,
              phases: extractedPhases
            };
            setBlueprint(newBlueprint);
            localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
            alert('Curriculum updated successfully from the uploaded image!');
          } else {
            alert('Could not extract any phases from the image. Please try another one.');
          }
        } catch (error: any) {
          console.error(error);
          alert('Error parsing image: ' + error.message);
        } finally {
          setIsParsingImage(false);
          // reset the input
          e.target.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch (e) {
      console.error(e);
      setIsParsingImage(false);
    }
  };

  const [generateMultiSlots, setGenerateMultiSlots] = useState(false);

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const text = reader.result as string;
        try {
          const rows = parseCSV(text);
          const validRows = rows.filter(r => r.some(c => c && c.trim() !== ''));
          if (validRows.length === 0) {
            const err = 'The uploaded CSV file is empty.';
            setCsvSuccess(null);
            setCsvError(err);
            return;
          }

          // Check if the CSV is the 3-column header format; otherwise parse the grouped 2-column format
          // (Phase Name in Col A + Course ID(s) in Col B, followed by Session Titles in Col A with empty Col B)
          const firstRowLower = validRows[0].map(c => (c || '').trim().toLowerCase());
          const hasTabularPhaseCol = firstRowLower.some(c => c === 'phase' || c === 'phases' || c === 'phase name' || c === 'module' || c === 'section');
          const hasTabularCourseCol = firstRowLower.some(c => c === 'course id' || c === 'course ids' || c === 'course' || c === 'course_id');
          const hasTabularSessionCol = firstRowLower.some(c => c === 'session title' || c === 'session' || c === 'title' || c === 'topic');
          const isTabularHeaderFormat = hasTabularPhaseCol && hasTabularSessionCol && firstRowLower.length >= 2 && (hasTabularCourseCol || firstRowLower.length >= 3);

          setCsvError(null);
          setCsvSuccess(null);
          const phases: CurriculumPhase[] = [];
          let currentPhase: CurriculumPhase | null = null;
          let sessionCounter = 1;

          const pushSessionToPhase = (phase: CurriculumPhase, title: string) => {
            if (generateMultiSlots) {
              phase.sessions.push({
                id: `s_${Date.now()}_${sessionCounter++}`,
                title: `${title} (Slot A)`
              });
              phase.sessions.push({
                id: `s_${Date.now()}_${sessionCounter++}`,
                title: `${title} (Slot B)`
              });
            } else {
              phase.sessions.push({
                id: `s_${Date.now()}_${sessionCounter++}`,
                title
              });
            }
          };

          if (isTabularHeaderFormat) {
            const phaseCol = firstRowLower.findIndex(c => c === 'phase' || c === 'phases' || c === 'phase name' || c === 'module' || c === 'section');
            const sessionCol = firstRowLower.findIndex(c => c === 'session title' || c === 'session' || c === 'title' || c === 'topic');
            const courseCol = firstRowLower.findIndex(c => c === 'course id' || c === 'course ids' || c === 'course' || c === 'course_id');

            validRows.slice(1).forEach((row, rIdx) => {
              const phaseName = phaseCol !== -1 ? (row[phaseCol] || '').trim() : '';
              const sessionTitle = sessionCol !== -1 ? (row[sessionCol] || '').trim() : '';
              const courseId = courseCol !== -1 ? (row[courseCol] || '').trim() : '';

              if (phaseName) {
                let existing = phases.find(p => p.name.toLowerCase() === phaseName.toLowerCase());
                if (!existing) {
                  existing = {
                    id: `p_${Date.now()}_${phases.length + 1}_${rIdx}`,
                    name: phaseName,
                    sessions: [],
                    courseId: courseId || undefined
                  };
                  phases.push(existing);
                } else if (courseId && !existing.courseId) {
                  existing.courseId = courseId;
                }
                currentPhase = existing;
              }

              if (sessionTitle && currentPhase) {
                pushSessionToPhase(currentPhase, sessionTitle);
              }
            });
          } else {
            // Grouped 2-column format:
            // Row with Col A (Phase Name) + Col B (Course ID or comma-separated Course IDs) starts a phase.
            // Following rows with Col A (Session Title) + empty Col B are sessions under that phase.
            validRows.forEach((row, rIdx) => {
              const colA = (row[0] || '').trim();
              const colB = (row[1] || '').trim();

              if (!colA && !colB) return;

              if (colA && colB) {
                let existing = phases.find(p => p.name.toLowerCase() === colA.toLowerCase());
                if (!existing) {
                  existing = {
                    id: `p_${Date.now()}_${phases.length + 1}_${rIdx}`,
                    name: colA,
                    sessions: [],
                    courseId: colB
                  };
                  phases.push(existing);
                } else if (!existing.courseId) {
                  existing.courseId = colB;
                }
                currentPhase = existing;
              } else if (colA && !colB) {
                if (currentPhase) {
                  pushSessionToPhase(currentPhase, colA);
                }
              }
            });
          }

          if (phases.length > 0 && phases.some(p => p.sessions.length > 0)) {
            // Distribute comma-separated Course IDs across active live batches positionally (never fall back to internal phase.id)
            const batchPhaseIds = { ...blueprint.batchPhaseIds };

            liveBatches.forEach((batch, batchIdx) => {
              if (!batchPhaseIds[batch]) {
                batchPhaseIds[batch] = {};
              }
              phases.forEach(p => {
                const parsedCourseIds = parseIdList(p.courseId || '');
                const mappedId = parsedCourseIds[batchIdx] ?? (parsedCourseIds.length === 1 && liveBatches.length === 1 ? parsedCourseIds[0] : '');
                if (mappedId) {
                  batchPhaseIds[batch][p.id] = mappedId;
                }
              });
            });

            setAdditionalCourseInputs({});
            setLiveValidationError(null);
            const hasExtraCourseIds = phases.some(p => parseIdList(p.courseId || '').length > 1);
            if (hasExtraCourseIds) {
              const expanded: Record<string, boolean> = {};
              phases.forEach(p => {
                if (parseIdList(p.courseId || '').length > 1) {
                  expanded[p.id] = true;
                }
              });
              setExpandedAdditionalCoursePhases(expanded);
            }
            const newBlueprint = {
              ...blueprint,
              phases,
              batchPhaseIds
            };
            setBlueprint(newBlueprint);
            localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
            setCsvSuccess(`Curriculum updated successfully! Loaded ${phases.length} phase(s) and ${phases.flatMap(p => p.sessions).length} session(s).`);
          } else {
            const err = 'Could not parse any phases or sessions from the CSV. Expected each phase row to have the Phase Name in Column A and Course ID in Column B, followed by session titles in Column A.';
            setCsvSuccess(null);
            setCsvError(err);
          }
        } catch (error: any) {
          console.error(error);
          const err = 'Error parsing CSV file: ' + error.message;
          setCsvSuccess(null);
          setCsvError(err);
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    } catch (err: any) {
      console.error(err);
      setCsvSuccess(null);
      setCsvError('Error reading file: ' + err.message);
    }
  };

  const renameSession = (phaseId: string, sessionId: string, newTitle: string) => {
    const newBlueprint = {
      ...blueprint,
      phases: blueprint.phases.map(p => 
        p.id === phaseId 
          ? { ...p, sessions: p.sessions.map(s => s.id === sessionId ? { ...s, title: newTitle } : s) }
          : p
      )
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const deleteSession = (phaseId: string, sessionId: string) => {
    const newBlueprint = {
      ...blueprint,
      phases: blueprint.phases.map(p => 
        p.id === phaseId 
          ? { ...p, sessions: p.sessions.filter(s => s.id !== sessionId) }
          : p
      )
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const addSession = (phaseId: string) => {
    const newBlueprint = {
      ...blueprint,
      phases: blueprint.phases.map(p => 
        p.id === phaseId 
          ? { ...p, sessions: [...p.sessions, { id: crypto.randomUUID(), title: '' }] }
          : p
      )
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const addPhase = () => {
    const newPhaseId = `phase-${Date.now()}`;
    const newPhaseName = `PHASE ${blueprint.phases.length + 1}`;
    const newBlueprint = {
      ...blueprint,
      phases: [...blueprint.phases, { id: newPhaseId, name: newPhaseName, sessions: [] }]
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const updatePhase = (phaseId: string, updates: Partial<CurriculumPhase>) => {
    const newBlueprint = {
      ...blueprint,
      phases: blueprint.phases.map(p => 
        p.id === phaseId ? { ...p, ...updates } : p
      )
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const renamePhase = (phaseId: string, newName: string) => {
    const newBlueprint = {
      ...blueprint,
      phases: blueprint.phases.map(p => 
        p.id === phaseId ? { ...p, name: newName } : p
      )
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const deletePhase = (phaseId: string) => {
    const newBlueprint = {
      ...blueprint,
      phases: blueprint.phases.filter(p => p.id !== phaseId)
    };
    setBlueprint(newBlueprint);
    localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    if (active.id !== over.id) {
      if (active.data.current?.type === 'Phase') {
        const activeIdx = blueprint.phases.findIndex(p => p.id === active.id);
        const overIdx = blueprint.phases.findIndex(p => p.id === over.id || (over.data.current?.type === 'Session' && p.id === over.data.current.phaseId));
        
        if (activeIdx !== -1 && overIdx !== -1) {
          const newPhases = arrayMove(blueprint.phases, activeIdx, overIdx);
          const newBlueprint = { ...blueprint, phases: newPhases };
          setBlueprint(newBlueprint);
          localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
        }
        return;
      }

      // It's a Session being dragged
      let activePhaseIdx = -1;
      let activeSessionIdx = -1;
      let overPhaseIdx = -1;
      let overSessionIdx = -1;

      blueprint.phases.forEach((p, pIdx) => {
        const sIdx = p.sessions.findIndex(s => s.id === active.id);
        if (sIdx !== -1) {
          activePhaseIdx = pIdx;
          activeSessionIdx = sIdx;
        }
        
        if (over.data.current?.type === 'Phase' && p.id === over.id) {
          overPhaseIdx = pIdx;
          overSessionIdx = p.sessions.length; // Drop at end of empty/target phase
        } else {
          const osIdx = p.sessions.findIndex(s => s.id === over.id);
          if (osIdx !== -1) {
            overPhaseIdx = pIdx;
            overSessionIdx = osIdx;
          }
        }
      });

      if (activePhaseIdx !== -1 && overPhaseIdx !== -1) {
        const newPhases = [...blueprint.phases];
        const [movedSession] = newPhases[activePhaseIdx].sessions.splice(activeSessionIdx, 1);
        
        // If moving within same phase
        if (activePhaseIdx === overPhaseIdx) {
          newPhases[activePhaseIdx].sessions.splice(overSessionIdx, 0, movedSession);
        } else {
          // Moving to a different phase
          newPhases[overPhaseIdx].sessions.splice(overSessionIdx, 0, movedSession);
        }

        const newBlueprint = { ...blueprint, phases: newPhases };
        setBlueprint(newBlueprint);
        localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
      }
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const clearAll = () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    setStartDate(today);
    setEndDate(today);
    setDayOption('weekdays');
    setCustomDays([1, 2, 3, 4, 5]);
    setTimeSlots([
      { 
        id: crypto.randomUUID(), 
        startTime: '19:30', 
        endTime: '20:30',
        tueThuStartTime: '18:30',
        tueThuEndTime: '21:30',
        tueThuTitle: 'Open Mic Q&A',
        title: 'Q&A session',
        description: '',
        sessionLink: '',
        saturdayLink: '',
        sundayLink: '',
        sessionPlatform: 'ZOOM',
        category: 'qna-sessions-aig',
        instructors: [''],
        instructorsTue: [''],
        instructorsThu: [''],
        course: [''],
        courseLogic: 'combined',
        batch: [''],
        courseGroup: ''
      }
    ]);
    setGeneratedSchedule([]);
    setOriginalScheduleSnapshot([]);
    setSkippedDates([]);
    setSkipDateDraft('');
    setIsEditingDates(false);
    setIsGenerated(false);
    setShowClearConfirm(false);
    setIncludeLiveSessions(true);
    setIncludeQnaSessions(false);
    setScheduleCategoryFilter('all');
    setSelectedSlotId(null);
    localStorage.removeItem('saved_schedule_data');
    
    // Clear recent memory
    setRecentInstructors([]);
    setRecentBatches([]);
    setRecentCourses([]);
    localStorage.removeItem('recentInstructors');
    localStorage.removeItem('recentBatches');
    localStorage.removeItem('recentCourses');
    
    // Clear blueprint and custom categories
    setBlueprint(DEFAULT_CURRICULUM_BLUEPRINT);
    setMainBatchInput('');
    setAdditionalBatchesInput('');
    setShowAdditionalBatches(false);
    setAdditionalCourseInputs({});
    setExpandedAdditionalCoursePhases({});
    setLiveValidationError(null);
    setCsvError(null);
    setCsvSuccess(null);
    localStorage.removeItem('curriculum_blueprint');

    setCustomLiveCategories([]);
    localStorage.removeItem('custom_live_categories');
    
    setHasSavedData(false);
    setLastGeneratedTime(null);
  };

  const restoreLastSchedule = () => {
    const saved = localStorage.getItem('saved_schedule_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as SavedSchedule;
        
        // Migration: Ensure arrays
        const migratedTimeSlots = parsed.timeSlots.map(slot => ({
          ...slot,
          batch: Array.isArray(slot.batch) ? slot.batch : [slot.batch || ''],
          course: Array.isArray(slot.course) ? slot.course : [slot.course || ''],
          courseLogic: (slot as any).courseLogic || 'combined',
          instructorsTue: slot.instructorsTue || [''],
          instructorsThu: slot.instructorsThu || ['']
        }));

        setStartDate(parsed.startDate);
        setEndDate(parsed.endDate);
        setDayOption(parsed.dayOption);
        setCustomDays(parsed.customDays);
        setTimeSlots(migratedTimeSlots);
        setGeneratedSchedule(parsed.data);
        setOriginalScheduleSnapshot(parsed.originalData && parsed.originalData.length > 0 ? parsed.originalData : parsed.data);
        setSkippedDates(Array.isArray(parsed.skippedDates) ? parsed.skippedDates : []);
        setIsEditingDates(false);
        setIsGenerated(true);
        setHasSavedData(false);
      } catch (e) {
        console.error("Failed to restore schedule", e);
      }
    }
  };

  // Quick Select Logic
  const handleQuickSelect = (type: 'this-month' | 'next-month' | 'next-90-days') => {
    const today = new Date();
    let start: Date, end: Date;

    if (type === 'this-month') {
      start = startOfMonth(today);
      end = endOfMonth(today);
    } else if (type === 'next-month') {
      const nextMonth = addMonths(today, 1);
      start = startOfMonth(nextMonth);
      end = endOfMonth(nextMonth);
    } else { // next-90-days
      start = today;
      end = addDays(today, 90);
    }

    setStartDate(format(start, 'yyyy-MM-dd'));
    setEndDate(format(end, 'yyyy-MM-dd'));
  };

  const isThisMonthActive = startDate === format(startOfMonth(new Date()), 'yyyy-MM-dd') && 
                           endDate === format(endOfMonth(new Date()), 'yyyy-MM-dd');
  const isNextMonthActive = startDate === format(startOfMonth(addMonths(new Date(), 1)), 'yyyy-MM-dd') && 
                            endDate === format(endOfMonth(addMonths(new Date(), 1)), 'yyyy-MM-dd');
  const isNext90DaysActive = startDate === format(new Date(), 'yyyy-MM-dd') && 
                            endDate === format(addDays(new Date(), 90), 'yyyy-MM-dd');

  // Session Count Logic
  const sessionCount = (() => {
    let count = 0;
    const start = parse(startDate, 'yyyy-MM-dd', new Date());
    const end = parse(endDate, 'yyyy-MM-dd', new Date());

    if (!isValid(start) || !isValid(end) || start > end) return 0;

    const allDays = eachDayOfInterval({ start, end });
    const filteredDays = allDays.filter(date => {
      if (dayOption === 'weekdays') return !isWeekend(date);
      if (dayOption === 'weekends') return isWeekend(date);
      return customDays.includes(getDay(date));
    });

    if (includeQnaSessions) {
      count += filteredDays.length * timeSlots.length;
    }
    if (includeLiveSessions) {
      const curriculumManagerList = blueprint.phases.flatMap(p => 
        p.sessions.map(s => ({ name: s.title, phaseId: p.id, phase: p, session: s }))
      );
      count += curriculumManagerList.length;
    }
    if (includeFfaSessions) {
      const ffaDaysCount = allDays.filter(date => ffaSettings.days.includes(getDay(date))).length;
      count += ffaDaysCount;
    }

    return count;
  })();

  // Handlers
  const addTimeSlot = () => {
    const newId = crypto.randomUUID();
    setTimeSlots([...timeSlots, { 
      id: newId, 
      startTime: '09:00', 
      endTime: '10:00',
      tueThuStartTime: '09:00',
      tueThuEndTime: '10:00',
      tueThuTitle: 'Open Mic Q&A Session',
      title: 'Q&A session',
      description: '',
      sessionLink: '',
      saturdayLink: '',
      sundayLink: '',
      sessionPlatform: 'ZOOM',
      category: 'qna-sessions-aig',
      instructors: [''],
      instructorsTue: [''],
      instructorsThu: [''],
      course: [''],
      courseLogic: 'combined',
      batch: [''],
      courseGroup: ''
    }]);
    setSelectedSlotId(newId);
  };

  const removeTimeSlot = (id: string) => {
    if (timeSlots.length > 1) {
      const newSlots = timeSlots.filter(slot => slot.id !== id);
      setTimeSlots(newSlots);
      if (selectedSlotId === id) {
        setSelectedSlotId(newSlots[0].id);
      }
    }
  };

  const updateTimeSlot = (id: string, field: keyof TimeSlot, value: any) => {
    setTimeSlots(timeSlots.map(slot => slot.id === id ? { ...slot, [field]: value } : slot));
  };

  const getCustomDayConfig = (slot: TimeSlot, dayValue: number) => {
    const config = slot.customDayConfigs?.[dayValue];
    return {
      startTime: config?.startTime || slot.startTime,
      endTime: config?.endTime || slot.endTime,
      title: config !== undefined ? config.title : slot.title,
      link: config?.link || '',
      category: config?.category || 'qna-sessions-aig',
      instructors: config?.instructors !== undefined ? config.instructors : slot.instructors
    };
  };

  const updateCustomDayConfig = (
    slotId: string, 
    dayValue: number, 
    key: 'startTime' | 'endTime' | 'title' | 'link' | 'category' | 'instructors', 
    value: any
  ) => {
    setTimeSlots(timeSlots.map(slot => {
      if (slot.id === slotId) {
        const currentConfigs = slot.customDayConfigs || {};
        const currentDayConfig = currentConfigs[dayValue] || {
          startTime: slot.startTime,
          endTime: slot.endTime,
          title: slot.title,
          link: '',
          category: 'qna-sessions-aig',
          instructors: slot.instructors
        };
        return {
          ...slot,
          customDayConfigs: {
            ...currentConfigs,
            [dayValue]: {
              ...currentDayConfig,
              [key]: value
            }
          }
        };
      }
      return slot;
    }));
  };

  const getQnaDayConfig = (slot: TimeSlot, dayValue: number): QnaDayConfig => {
    const config = slot.qnaDayConfigs?.[dayValue];
    if (config) {
      return config;
    }
    const isDefaultOpenMic = dayValue === 2 || dayValue === 4;
    return {
      type: isDefaultOpenMic ? 'open-mic' : 'normal',
      instructors: isDefaultOpenMic 
        ? (dayValue === 2 ? (slot.instructorsTue || ['']) : (slot.instructorsThu || ['']))
        : slot.instructors,
      platform: slot.sessionPlatform,
      category: slot.category,
      startTime: slot.startTime,
      endTime: slot.endTime,
      title: slot.title,
      link: slot.sessionLink
    };
  };

  const updateQnaDayConfig = (
    slotId: string,
    dayValue: number,
    key: keyof QnaDayConfig,
    value: any
  ) => {
    setTimeSlots(timeSlots.map(slot => {
      if (slot.id === slotId) {
        const currentConfigs = slot.qnaDayConfigs || {};
        const currentDayConfig = getQnaDayConfig(slot, dayValue);
        return {
          ...slot,
          qnaDayConfigs: {
            ...currentConfigs,
            [dayValue]: {
              ...currentDayConfig,
              [key]: value
            }
          }
        };
      }
      return slot;
    }));

    if (key === 'startTime' || key === 'endTime') {
      const slot = timeSlots.find(s => s.id === slotId);
      if (slot) {
        const currentConfig = getQnaDayConfig(slot, dayValue);
        setTimingPopup({
          isOpen: true,
          slotId,
          dayValue,
          startTime: key === 'startTime' ? value : (currentConfig.startTime || slot.startTime),
          endTime: key === 'endTime' ? value : (currentConfig.endTime || slot.endTime),
          key
        });
      }
    }
  };

  const updatePhaseDayConfigWithPopup = (
    phaseId: string, 
    dayValue: number, 
    key: 'startTime' | 'endTime', 
    value: string,
    isPeriodChange: boolean = false
  ) => {
    updatePhase(phaseId, { 
      dayTimes: { 
        ...(blueprint.phases.find(p => p.id === phaseId)?.dayTimes || {}),
        [dayValue]: {
          startTime: key === 'startTime' ? value : (blueprint.phases.find(p => p.id === phaseId)?.dayTimes?.[dayValue]?.startTime || blueprint.phases.find(p => p.id === phaseId)?.startTime || ''),
          endTime: key === 'endTime' ? value : (blueprint.phases.find(p => p.id === phaseId)?.dayTimes?.[dayValue]?.endTime || blueprint.phases.find(p => p.id === phaseId)?.endTime || ''),
        }
      } 
    });
    
    // Only open the popup when isPeriodChange is true (AM/PM selected) and key is endTime
    if (isPeriodChange && key === 'endTime') {
      const phase = blueprint.phases.find(p => p.id === phaseId);
      if (phase) {
        setPhaseTimingPopup({
          isOpen: true,
          phaseId,
          dayValue,
          startTime: (phase.dayTimes?.[dayValue]?.startTime || phase.startTime || ''),
          endTime: value,
          key
        });
      }
    }
  };

  const updateQnaDayConfigWithPopup = (
    slotId: string,
    dayValue: number,
    key: keyof QnaDayConfig,
    value: any
  ) => {
    updateQnaDayConfig(slotId, dayValue, key, value);
    if (key === 'endTime') {
      const slot = timeSlots.find(s => s.id === slotId);
      if (slot) {
        const currentConfig = getQnaDayConfig(slot, dayValue);
        setTimingPopup({
          isOpen: true,
          slotId,
          dayValue,
          startTime: currentConfig.startTime || slot.startTime,
          endTime: value,
          key: 'endTime'
        });
      }
    }
  };

  const handleApplyTimingToAll = () => {
    if (!timingPopup) return;
    const { slotId, startTime, endTime } = timingPopup;
    setTimeSlots(timeSlots.map(slot => {
      if (slot.id === slotId) {
        const currentConfigs = slot.qnaDayConfigs || {};
        const daysToApply = activeDaysList.map(d => d.value);
        const updatedConfigs = { ...currentConfigs };
        daysToApply.forEach(dayVal => {
          const existing = updatedConfigs[dayVal] || getQnaDayConfig(slot, dayVal);
          updatedConfigs[dayVal] = {
            ...existing,
            startTime,
            endTime
          };
        });
        return {
          ...slot,
          qnaDayConfigs: updatedConfigs
        };
      }
      return slot;
    }));
    setTimingPopup(null);
  };

  const handleApplyFfaTimingToAll = () => {
    if (!ffaTimingPopup) return;
    const { startTime, endTime } = ffaTimingPopup;
    setFfaSettings(prev => {
      const updatedConfigs = { ...prev.dayConfigs };
      prev.days.forEach(day => {
        const existing = updatedConfigs[day] || {
          startTime: prev.startTime,
          endTime: prev.endTime,
          title: prev.title,
          link: prev.sessionLink,
          instructors: prev.instructors
        };
        updatedConfigs[day] = {
          ...existing,
          startTime,
          endTime
        };
      });
      return { ...prev, dayConfigs: updatedConfigs };
    });
    setFfaTimingPopup(null);
  };

  const handleApplyPhaseTimingToAll = () => {
    if (!phaseTimingPopup) return;
    const { startTime, endTime } = phaseTimingPopup;
    setBlueprint(prev => {

      const updatedPhases = prev.phases.map(p => {
        const activeDays = p.daysOfWeek && p.daysOfWeek.length > 0 
          ? p.daysOfWeek 
          : (p.dayOfWeek !== undefined && p.dayOfWeek !== 'all' ? [p.dayOfWeek] : []);
          
        const updatedDayTimes = { ...(p.dayTimes || {}) };
        activeDays.forEach(dayVal => {
          const existing = updatedDayTimes[dayVal] || { startTime: p.startTime || '', endTime: p.endTime || '' };
          updatedDayTimes[dayVal] = {
            ...existing,
            startTime,
            endTime
          };
        });
        
        return {
          ...p,
          dayTimes: updatedDayTimes
        };
      });
      const newBlueprint = { ...prev, phases: updatedPhases };
      localStorage.setItem('curriculum_blueprint', JSON.stringify(newBlueprint));
      return newBlueprint;
    });
    setPhaseTimingPopup(null);
  };

  const addQnaInstructor = (slotId: string, dayValue: number) => {
    setTimeSlots(timeSlots.map(slot => {
      if (slot.id === slotId) {
        const currentConfigs = slot.qnaDayConfigs || {};
        const qnaConfig = getQnaDayConfig(slot, dayValue);
        return {
          ...slot,
          qnaDayConfigs: {
            ...currentConfigs,
            [dayValue]: {
              ...qnaConfig,
              instructors: [...(qnaConfig.instructors || []), '']
            }
          }
        };
      }
      return slot;
    }));
  };

  const updateQnaInstructor = (slotId: string, dayValue: number, idx: number, value: string) => {
    setTimeSlots(timeSlots.map(slot => {
      if (slot.id === slotId) {
        const currentConfigs = slot.qnaDayConfigs || {};
        const qnaConfig = getQnaDayConfig(slot, dayValue);
        const newArr = [...(qnaConfig.instructors || [''])];
        newArr[idx] = value;
        return {
          ...slot,
          qnaDayConfigs: {
            ...currentConfigs,
            [dayValue]: {
              ...qnaConfig,
              instructors: newArr
            }
          }
        };
      }
      return slot;
    }));
  };

  const removeQnaInstructor = (slotId: string, dayValue: number, idx: number) => {
    setTimeSlots(timeSlots.map(slot => {
      if (slot.id === slotId) {
        const currentConfigs = slot.qnaDayConfigs || {};
        const qnaConfig = getQnaDayConfig(slot, dayValue);
        const newArr = (qnaConfig.instructors || ['']).filter((_, i) => i !== idx);
        return {
          ...slot,
          qnaDayConfigs: {
            ...currentConfigs,
            [dayValue]: {
              ...qnaConfig,
              instructors: newArr
            }
          }
        };
      }
      return slot;
    }));
  };

  const addInstructor = (slotId: string) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { ...slot, instructors: [...slot.instructors, ''] } : slot
    ));
  };

  const removeInstructor = (slotId: string, index: number) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { ...slot, instructors: slot.instructors.filter((_, i) => i !== index) } : slot
    ));
  };

  const updateInstructor = (slotId: string, index: number, value: string) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { 
        ...slot, 
        instructors: slot.instructors.map((inst, i) => i === index ? value : inst) 
      } : slot
    ));
  };

  const addBatch = (slotId: string) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { ...slot, batch: [...slot.batch, ''] } : slot
    ));
  };

  const removeBatch = (slotId: string, index: number) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { ...slot, batch: slot.batch.filter((_, i) => i !== index) } : slot
    ));
  };

  const updateBatch = (slotId: string, index: number, value: string) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { 
        ...slot, 
        batch: slot.batch.map((b, i) => i === index ? value : b) 
      } : slot
    ));
  };

  const addCourse = (slotId: string) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { ...slot, course: [...slot.course, ''] } : slot
    ));
  };

  const removeCourse = (slotId: string, index: number) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { ...slot, course: slot.course.filter((_, i) => i !== index) } : slot
    ));
  };

  const updateCourse = (slotId: string, index: number, value: string) => {
    setTimeSlots(timeSlots.map(slot => 
      slot.id === slotId ? { 
        ...slot, 
        course: slot.course.map((c, i) => i === index ? value : c) 
      } : slot
    ));
  };

  const toggleCustomDay = (day: number) => {
    if (customDays.includes(day)) {
      setCustomDays(customDays.filter(d => d !== day));
    } else {
      setCustomDays([...customDays, day]);
    }
  };

  const generateSchedule = async () => {
    setLiveValidationError(null);
    setIsGenerating(true);
    
    // Slight artificial delay for UX
    await new Promise(resolve => setTimeout(resolve, 400));

    if (includeLiveSessions) {
      if (liveBatches.length === 0) {
        setLiveValidationError('Main Batch ID is mandatory. Please enter a Main Batch ID in the Curriculum Manager before generating the schedule.');
        setIsGenerating(false);
        return;
      }

      const phasesWithSessions = blueprint.phases.filter(p => p.sessions.length > 0);
      const missingMappings: string[] = [];
      phasesWithSessions.forEach(phase => {
        const resolvedIds = resolvePhaseCourseIds(phase, liveBatches, blueprint.batchPhaseIds);
        const extraIds = additionalBatches.length > 0
          ? resolvedIds.slice(1).filter(Boolean)
          : parseIdList(phase.courseId || '').slice(1);
        const combinedCount = [resolvedIds[0] || '', ...extraIds].filter(Boolean).length;
        if (combinedCount === 0) {
          missingMappings.push(phase.name);
        }
      });

      if (missingMappings.length > 0) {
        setLiveValidationError(
          `Please add at least 1 Course ID for each phase with sessions. Missing for: ${missingMappings.join(', ')}.`
        );
        setIsGenerating(false);
        return;
      }
    }
    
    // Save used instructors, batches and courses to memory
    const allUsedInstructors = timeSlots.flatMap(s => s.instructors);
    saveToRecentInstructors(allUsedInstructors);
    
    const allUsedBatches = [...timeSlots.flatMap(s => s.batch), ...liveBatches];
    saveToRecentBatches(allUsedBatches);

    const allUsedCourses = timeSlots.flatMap(s => s.course);
    saveToRecentCourses(allUsedCourses);

    const start = parse(startDate, 'yyyy-MM-dd', new Date());
    const end = parse(endDate, 'yyyy-MM-dd', new Date());
    if (!isValid(start) || !isValid(end) || start > end) {
      setLiveValidationError('Invalid date range. Please ensure the start date is on or before the end date.');
      setIsGenerating(false);
      return;
    }
    const allDays = eachDayOfInterval({ start, end });
    const filteredDays = allDays.filter(date => {
      if (dayOption === 'weekdays') return !isWeekend(date);
      if (dayOption === 'weekends') return isWeekend(date);
      return customDays.includes(getDay(date));
    });

    const schedule: GeneratedRow[] = [];
    console.log("Generating schedule...", { allDays: allDays.length, filteredDays: filteredDays.length, timeSlots: timeSlots.length, phases: blueprint.phases.length, includeQnaSessions, includeLiveSessions });
    
    // 1. Generate Q&A Sessions from timeSlots (if enabled)
    if (includeQnaSessions) {
      const totalSessions = filteredDays.length * timeSlots.length;
      let sessionIndex = 0;
      
      filteredDays.forEach(date => {
        const dayOfWeek = getDay(date); // 0 = Sunday, 6 = Saturday
        
        timeSlots.forEach(slot => {
          // Skip live sessions from timeSlots since they are now generated from curriculum
          if (slot.category === 'live-sessions-aig' || customLiveCategories.some(c => c.slug === slot.category)) {
            return;
          }

          if (slot.qnaDayFilter && slot.qnaDayFilter.length > 0 && !slot.qnaDayFilter.includes(dayOfWeek)) {
            return;
          }
          
          let currentStartTime = slot.startTime;
          let currentEndTime = slot.endTime;
          let finalTitle = slot.title;
          let finalCategory = slot.category;
          
          if (dayOption === 'custom') {
            const customConfig = slot.customDayConfigs?.[dayOfWeek];
            if (customConfig) {
              currentStartTime = customConfig.startTime || slot.startTime;
              currentEndTime = customConfig.endTime || slot.endTime;
              if (customConfig.title !== undefined && customConfig.title.trim() !== '') {
                finalTitle = customConfig.title;
              }
              if (customConfig.category) {
                finalCategory = customConfig.category;
              }
            }
          } else if (slot.category.startsWith('qna-sessions')) {
            const qnaConfig = getQnaDayConfig(slot, dayOfWeek);
            currentStartTime = qnaConfig.startTime || slot.startTime;
            currentEndTime = qnaConfig.endTime || slot.endTime;
            finalTitle = qnaConfig.title || (qnaConfig.type === 'open-mic' ? 'Open Mic Q&A' : slot.title);
          }

          const [startH, startM] = currentStartTime.split(':').map(Number);
          const [endH, endM] = currentEndTime.split(':').map(Number);
          const startDateTime = set(date, { hours: startH, minutes: startM, seconds: 0 });
          let endDateTime = set(date, { hours: endH, minutes: endM, seconds: 0 });

          if (endDateTime <= startDateTime) {
            endDateTime = addDays(endDateTime, 1);
          }

          let startStr = formatInTimeZone(startDateTime, IST_TIMEZONE, 'd MMMM yyyy hh:mm a') + ' IST';
          let endStr = formatInTimeZone(endDateTime, IST_TIMEZONE, 'd MMMM yyyy hh:mm a') + ' IST';

          let sessionLink = slot.sessionLink;
          if (dayOption === 'custom') {
            const customConfig = slot.customDayConfigs?.[dayOfWeek];
            sessionLink = (customConfig && customConfig.link) ? customConfig.link : slot.sessionLink;
          } else if (finalCategory.startsWith('qna-sessions')) {
            const qnaConfig = getQnaDayConfig(slot, dayOfWeek);
            sessionLink = (qnaConfig && qnaConfig.link && qnaConfig.link.trim() !== '') ? qnaConfig.link : slot.sessionLink;
          }

          let courseValue = '';
          const activeCourses = slot.course.filter(c => c.trim() !== '');
          if (slot.courseLogic === 'combined') {
            courseValue = activeCourses.join(', ');
          } else if (slot.courseLogic === 'sequential') {
            if (activeCourses.length > 0) {
              const courseIdx = Math.floor((sessionIndex / totalSessions) * activeCourses.length);
              courseValue = activeCourses[Math.min(courseIdx, activeCourses.length - 1)];
            }
          }

          let sessionPlatform = slot.sessionPlatform;
          if (dayOption !== 'custom' && slot.category.startsWith('qna-sessions')) {
            const qnaConfig = getQnaDayConfig(slot, dayOfWeek);
            if (qnaConfig.platform) {
              sessionPlatform = qnaConfig.platform;
            }
            if (qnaConfig.category) {
              finalCategory = qnaConfig.category;
            }
          }

          let currentInstructors = slot.instructors;
          if (dayOption === 'custom') {
            const customConfig = slot.customDayConfigs?.[dayOfWeek];
            if (customConfig && customConfig.instructors && customConfig.instructors.length > 0 && customConfig.instructors[0].trim() !== '') {
              currentInstructors = customConfig.instructors;
            }
          } else if (finalCategory.startsWith('qna-sessions')) {
            const qnaConfig = getQnaDayConfig(slot, dayOfWeek);
            if (qnaConfig && qnaConfig.instructors && qnaConfig.instructors.length > 0 && qnaConfig.instructors[0].trim() !== '') {
              currentInstructors = qnaConfig.instructors;
            }
          }

          schedule.push({ 
            title: finalTitle,
            description: slot.description,
            sessionLink: sessionLink,
            sessionPlatform: sessionPlatform,
            category: finalCategory,
            startTime: startStr,
            endTime: endStr,
            instructors: currentInstructors.filter(i => i.trim() !== '').join(', '),
            course: courseValue,
            batch: slot.batch.filter(b => b.trim() !== '').join(', '),
            courseGroup: slot.courseGroup,
            _rawDate: startDateTime
          } as any);
          sessionIndex++;
        });
      });
    }

    // 2. Generate Live Sessions from Curriculum (if enabled)
    if (includeLiveSessions) {
      const curriculumManagerList = blueprint.phases.flatMap(p => 
        p.sessions.map(s => ({ name: s.title, phaseId: p.id, phase: p, session: s }))
      );

      let liveDayIndex = 0;
      
      for (const item of curriculumManagerList) {
        let foundDay = false;
        const phase = item.phase;
        
        let attempts = 0;
        while (attempts < 365) {
          attempts++;
          if (liveDayIndex >= allDays.length) {
            const lastDay = allDays[allDays.length - 1];
            allDays.push(addDays(lastDay, 1));
          }
          const date = allDays[liveDayIndex];
          const dayOfWeek = getDay(date);
          
          const requiresSpecificDays = phase.daysOfWeek && phase.daysOfWeek.length > 0;
          const requiresLegacyDay = phase.dayOfWeek !== undefined && phase.dayOfWeek !== 'all';
          
          let isValidDay = true;
          if (requiresSpecificDays && !phase.daysOfWeek!.includes(dayOfWeek)) {
            isValidDay = false;
          } else if (!requiresSpecificDays && requiresLegacyDay && phase.dayOfWeek !== dayOfWeek) {
            isValidDay = false;
          }
          
          if (isValidDay && requiresSpecificDays) {
            const logicalDayOrder = [1, 2, 3, 4, 5, 6, 0]; // Mon to Sun
            const sortedDays = [...phase.daysOfWeek!].sort((a, b) => logicalDayOrder.indexOf(a) - logicalDayOrder.indexOf(b));
            
            if (item.name.includes('(Slot A)') && sortedDays.length > 0) {
              if (dayOfWeek !== sortedDays[0]) isValidDay = false;
            } else if (item.name.includes('(Slot B)') && sortedDays.length > 1) {
              if (dayOfWeek !== sortedDays[1]) isValidDay = false;
            }
          }

          if (isValidDay) {
            foundDay = true;
            
            let currentStartTime = phase.dayTimes?.[dayOfWeek]?.startTime || phase.startTime || '10:00';
            let currentEndTime = phase.dayTimes?.[dayOfWeek]?.endTime || phase.endTime || '12:00';
            
            const [startH, startM] = currentStartTime.split(':').map(Number);
            const [endH, endM] = currentEndTime.split(':').map(Number);
            
            const startDateTime = set(date, { hours: startH, minutes: startM, seconds: 0 });
            let endDateTime = set(date, { hours: endH, minutes: endM, seconds: 0 });
            
            if (endDateTime <= startDateTime) endDateTime = addDays(endDateTime, 1);
            
            const startStr = formatInTimeZone(startDateTime, IST_TIMEZONE, 'd MMMM yyyy hh:mm a') + ' IST';
            const endStr = formatInTimeZone(endDateTime, IST_TIMEZONE, 'd MMMM yyyy hh:mm a') + ' IST';
            
            const resolvedCourseIds = resolvePhaseCourseIds(phase, liveBatches, blueprint.batchPhaseIds);
            const extraPhaseCourseIds = additionalBatches.length > 0
              ? resolvedCourseIds.slice(1).filter(Boolean)
              : parseIdList(phase.courseId || '').slice(1);
            const courseValue = [resolvedCourseIds[0] || '', ...extraPhaseCourseIds].filter(Boolean).join(', ');
            
            const phaseInsts = phase.instructors && phase.instructors.length > 0 ? phase.instructors : [];
            const globalInsts = blueprint.globalInstructors && blueprint.globalInstructors.length > 0 ? blueprint.globalInstructors : ['7baceb31-cf1d-497e-b6b2-5bccedb9567e'];
            const effectiveInsts = phaseInsts.length > 0 ? phaseInsts : globalInsts;
            const effectiveCourseGroup = phase.courseGroup || blueprint.globalCourseGroup || '';
            const effectiveDescription = blueprint.globalDescription || '';

            // Primary Live Session Slot
            schedule.push({
              title: item.name,
              description: effectiveDescription,
              sessionLink: resolveLiveSessionLink(dayOfWeek, phase, blueprint),
              sessionPlatform: 'ZOOM',
              category: 'live-sessions-aig',
              startTime: startStr,
              endTime: endStr,
              instructors: effectiveInsts.join(', '),
              course: courseValue,
              batch: liveBatches.join(', '),
              courseGroup: effectiveCourseGroup,
              _rawDate: startDateTime
            } as any);
            
            liveDayIndex++; // Consume one slot for this live session
            break;
          } else {
            liveDayIndex++;
          }
        }
        if (!foundDay) break;
      }
    }

    // 3. Generate FFA Sessions (if enabled)
    if (includeFfaSessions) {
      allDays.forEach(date => {
        const dayOfWeek = getDay(date);
        if (!ffaSettings.days.includes(dayOfWeek)) {
          return;
        }

        const dayConfig = ffaSettings.dayConfigs?.[dayOfWeek];
        const currentStartTime = dayConfig?.startTime || ffaSettings.startTime;
        const currentEndTime = dayConfig?.endTime || ffaSettings.endTime;
        const finalTitle = dayConfig?.title || ffaSettings.title;
        const sessionLink = dayConfig?.link || ffaSettings.sessionLink;
        const instructorsList = dayConfig?.instructors || ffaSettings.instructors;

        const [startH, startM] = currentStartTime.split(':').map(Number);
        const [endH, endM] = currentEndTime.split(':').map(Number);
        const startDateTime = set(date, { hours: startH, minutes: startM, seconds: 0 });
        let endDateTime = set(date, { hours: endH, minutes: endM, seconds: 0 });

        if (endDateTime <= startDateTime) {
          endDateTime = addDays(endDateTime, 1);
        }

        const startStr = formatInTimeZone(startDateTime, IST_TIMEZONE, 'd MMMM yyyy hh:mm a') + ' IST';
        const endStr = formatInTimeZone(endDateTime, IST_TIMEZONE, 'd MMMM yyyy hh:mm a') + ' IST';

        const courseValue = ffaSettings.course.filter(c => c.trim() !== '').join(', ');
        const batchValue = ffaSettings.batch.filter(b => b.trim() !== '').join(', ');

        schedule.push({
          title: finalTitle,
          description: 'FFA Session',
          sessionLink: sessionLink,
          sessionPlatform: 'ZOOM',
          category: 'live-sessions-aig',
          startTime: startStr,
          endTime: endStr,
          instructors: instructorsList.filter(i => i.trim() !== '').join(', '),
          course: courseValue,
          batch: batchValue,
          courseGroup: ffaSettings.courseGroup,
          _rawDate: startDateTime
        } as any);
      });
    }

    // Sort combined schedule by date and time
    schedule.sort((a: any, b: any) => a._rawDate.getTime() - b._rawDate.getTime());
    
    // Remove temporary sorting field
    const finalSchedule = schedule.map((s: any) => {
      const copy = { ...s };
      delete copy._rawDate;
      return copy as GeneratedRow;
    });

    console.log("Final schedule generated:", finalSchedule.length);
    const snapshotCopy = finalSchedule.map(r => ({ ...r }));
    setGeneratedSchedule(finalSchedule);
    setOriginalScheduleSnapshot(snapshotCopy);
    setSkippedDates([]);
    setSkipDateDraft('');
    setIsEditingDates(false);
    setIsGenerated(true);
    setIsGenerating(false);

    const savedData: SavedSchedule = {
      data: finalSchedule,
      originalData: snapshotCopy,
      skippedDates: [],
      startDate,
      endDate,
      dayOption,
      customDays,
      timeSlots,
      timestamp: format(new Date(), 'MMMM d, hh:mm a')
    };
    localStorage.setItem('saved_schedule_data', JSON.stringify(savedData));
    setHasSavedData(false);
    setLastGeneratedTime(savedData.timestamp);
  };
  const downloadCSV = () => {
    if (generatedSchedule.length === 0) return;

    const headers = [
      'Title', 
      'Description', 
      'SessionLink', 
      'SessionPlatform', 
      'Category', 
      'StartTime', 
      'EndTime', 
      'Instructors', 
      'Course',
      'Batch', 
      'CourseGroup'
    ];
    
    const rows = generatedSchedule.map(item => {
      const finalDesc = getEffectiveDescription(item);
      const finalCourseGroup = item.courseGroup || '';
      return [
        `"${(item.title || '').replace(/"/g, '""')}"`,
        `"${finalDesc.replace(/"/g, '""')}"`,
        `"${(item.sessionLink || '').replace(/"/g, '""')}"`,
        `"${(item.sessionPlatform || '').replace(/"/g, '""')}"`,
        `"${(item.category || '').replace(/"/g, '""')}"`,
        `"${item.startTime || ''}"`,
        `"${item.endTime || ''}"`,
        `"${(item.instructors || '').replace(/"/g, '""')}"`,
        `"${(item.course || '').replace(/"/g, '""')}"`,
        `"${(item.batch || '').replace(/"/g, '""')}"`,
        `"${finalCourseGroup.replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `session_schedule_${startDate}_to_${endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = async () => {
    if (generatedSchedule.length === 0) return;

    const cleanTsv = (val: string | undefined) => String(val ?? '').replace(/[\r\n\t]+/g, ' ');

    // 1. Spreadsheet Format (Tab-Separated)
    const headers = ['Title', 'Description', 'SessionLink', 'SessionPlatform', 'Category', 'StartTime', 'EndTime', 'Instructors', 'Course', 'Batch', 'CourseGroup'];
    const tsvRows = generatedSchedule.map(item => {
      const finalDesc = getEffectiveDescription(item);
      const finalCourseGroup = item.courseGroup || '';
      return [
        cleanTsv(item.title),
        cleanTsv(finalDesc),
        cleanTsv(item.sessionLink),
        cleanTsv(item.sessionPlatform),
        cleanTsv(item.category),
        cleanTsv(item.startTime),
        cleanTsv(item.endTime),
        cleanTsv(item.instructors),
        cleanTsv(item.course),
        cleanTsv(item.batch),
        cleanTsv(finalCourseGroup)
      ].join('\t');
    });
    const tsvContent = [headers.join('\t'), ...tsvRows].join('\n');

    try {
      await navigator.clipboard.writeText(tsvContent);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy!', err);
      setLiveValidationError('Failed to copy schedule to clipboard. Please use Download CSV instead.');
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg relative overflow-hidden text-white font-sans selection:bg-brand-accent-teal/30 selection:text-brand-accent-teal">
      {/* Decorative Holographic Lines Background */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20 flex items-center justify-center mix-blend-screen h-[50vh]">
        <svg width="100%" height="100%" viewBox="0 0 1000 500" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,250 Q100,100 200,250 T400,250 T600,250 T800,250 T1000,250" stroke="url(#gradient)" strokeWidth="2" fill="transparent" />
          <path d="M0,200 Q200,400 300,200 T500,200 T700,200 T900,200 T1000,200" stroke="url(#gradient)" strokeWidth="1" fill="transparent" />
          <path d="M0,300 Q150,50 250,300 T450,300 T650,300 T850,300 T1000,300" stroke="url(#gradient)" strokeWidth="1.5" fill="transparent" />
          <circle cx="200" cy="250" r="4" fill="#8b5cf6" filter="url(#glow)" />
          <circle cx="400" cy="250" r="3" fill="#06b6d4" filter="url(#glow)" />
          <circle cx="600" cy="250" r="5" fill="#8b5cf6" filter="url(#glow)" />
          <circle cx="800" cy="250" r="2" fill="#06b6d4" filter="url(#glow)" />
          <circle cx="300" cy="200" r="4" fill="#06b6d4" filter="url(#glow)" />
          <circle cx="700" cy="200" r="4" fill="#8b5cf6" filter="url(#glow)" />
          <circle cx="250" cy="300" r="3" fill="#8b5cf6" filter="url(#glow)" />
          <circle cx="650" cy="300" r="3" fill="#06b6d4" filter="url(#glow)" />
          
          <defs>
            <linearGradient id="gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.2"/>
              <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.8"/>
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.2"/>
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
        </svg>
      </div>
      <div className="max-w-[1800px] mx-auto px-6 py-8 md:py-12 space-y-8 relative z-10">
        {/* Header */}
        <header className="flex flex-col md:flex-row items-center justify-between gap-6 glass-card p-8 border border-white/10">
            <div className="space-y-2 text-center md:text-left">
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="inline-flex items-center gap-2 px-3 py-1 bg-brand-accent-violet/10 text-brand-accent-teal rounded-full text-[10px] font-bold uppercase tracking-widest"
              >
                <Sparkles size={12} />
                <span>Professional Scheduler</span>
              </motion.div>
              <motion.h1 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl font-extrabold tracking-tight text-white font-display"
              >
                Session <span className="text-brand-accent-teal">Scheduler</span>
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-slate-400 text-sm font-medium"
              >
                Generate precise session schedules with flexible date ranges and automated mapping.
              </motion.p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2.5 px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
                <CheckCircle2 size={14} />
                <span className="text-[10px] font-bold uppercase tracking-wider">All Systems Operational</span>
              </div>
              <div className="px-4 py-2 bg-white/[0.05] text-slate-400 rounded-2xl border border-brand-border">
                <span className="text-[10px] font-bold uppercase tracking-wider">Asia/Kolkata Time</span>
              </div>
            </div>
        </header>

        <AnimatePresence>
          {hasSavedData && !isGenerated && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-5 bg-brand-accent-violet/10 border border-indigo-100 rounded-[2rem] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-brand-accent-teal shadow-sm">
                  <History size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-indigo-900">You have a previously generated schedule available.</p>
                  <p className="text-xs text-brand-accent-teal/70 font-medium">Last generated: {lastGeneratedTime}</p>
                </div>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                <button 
                  onClick={restoreLastSchedule}
                  className="flex-1 sm:flex-none bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal border-none shadow-glow text-white hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl text-xs font-bold transition-all shadow-lg shadow-indigo-100 active:scale-95"
                >
                  Restore Last Generated
                </button>
                <button 
                  onClick={() => {
                    localStorage.removeItem('saved_schedule_data');
                    setHasSavedData(false);
                  }}
                  className="flex-1 sm:flex-none bg-white/5 border border-brand-accent-teal/40 text-brand-accent-teal px-6 py-3 rounded-2xl text-xs font-bold hover:bg-indigo-100 transition-all active:scale-95"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col gap-10 items-stretch">
          {/* Controls Panel */}
          <div className="space-y-8">
            <section className="glass-card p-8 border border-white/10 space-y-8">
              {/* Date Range */}
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 flex items-center gap-2.5">
                    <Calendar size={14} className="text-brand-accent-violet" />
                    Date Range
                  </label>
                  
                  {/* Quick Select Chips */}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleQuickSelect('this-month')}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all border ${
                        isThisMonthActive 
                          ? 'bg-brand-accent-violet/10 text-brand-accent-teal border-brand-accent-teal/40' 
                          : 'bg-white/[0.05] text-slate-400 border-transparent hover:bg-white/[0.1]'
                      }`}
                    >
                      This Month
                    </button>
                    <button 
                      onClick={() => handleQuickSelect('next-month')}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all border ${
                        isNextMonthActive 
                          ? 'bg-brand-accent-violet/10 text-brand-accent-teal border-brand-accent-teal/40' 
                          : 'bg-white/[0.05] text-slate-400 border-transparent hover:bg-white/[0.1]'
                      }`}
                    >
                      Next Month
                    </button>
                    <button 
                      onClick={() => handleQuickSelect('next-90-days')}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all border ${
                        isNext90DaysActive 
                          ? 'bg-brand-accent-violet/10 text-brand-accent-teal border-brand-accent-teal/40' 
                          : 'bg-white/[0.05] text-slate-400 border-transparent hover:bg-white/[0.1]'
                      }`}
                    >
                      Next 90 Days
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <CustomDatePicker 
                    label="Start Date"
                    value={startDate}
                    onChange={setStartDate}
                    startDate={startDate}
                    endDate={endDate}
                  />
                  <CustomDatePicker 
                    label="End Date"
                    value={endDate}
                    onChange={setEndDate}
                    startDate={startDate}
                    endDate={endDate}
                  />
                </div>
              </div>

              {/* Session Category Selection */}
              <div className="space-y-5">
                <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 flex items-center gap-2.5">
                  <Layers size={14} className="text-brand-accent-violet" />
                  Session Category
                </label>
                <div className="flex bg-white/[0.05] p-1 rounded-2xl border border-brand-border relative overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setIncludeLiveSessions(true);
                      setIncludeQnaSessions(false);
                      setIncludeFfaSessions(false);
                    }}
                    className={`relative z-10 flex-1 py-3 rounded-xl text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
                      includeLiveSessions && !includeQnaSessions && !includeFfaSessions
                        ? 'text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {includeLiveSessions && !includeQnaSessions && !includeFfaSessions && (
                      <motion.div 
                        layoutId="categoryOptionBg"
                        className="absolute inset-0 bg-brand-accent-violet text-white rounded-xl -z-10 shadow-lg"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                    <Database size={14} />
                    <span>Live Sessions (Curriculum Manager)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIncludeLiveSessions(false);
                      setIncludeQnaSessions(true);
                      setIncludeFfaSessions(false);
                    }}
                    className={`relative z-10 flex-1 py-3 rounded-xl text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
                      !includeLiveSessions && includeQnaSessions && !includeFfaSessions
                        ? 'text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {!includeLiveSessions && includeQnaSessions && !includeFfaSessions && (
                      <motion.div 
                        layoutId="categoryOptionBg"
                        className="absolute inset-0 bg-brand-accent-violet text-white rounded-xl -z-10 shadow-lg"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                    <Clock size={14} />
                    <span>Q&A Sessions (Time Slots)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIncludeLiveSessions(false);
                      setIncludeQnaSessions(false);
                      setIncludeFfaSessions(true);
                    }}
                    className={`relative z-10 flex-1 py-3 rounded-xl text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
                      !includeLiveSessions && !includeQnaSessions && includeFfaSessions
                        ? 'text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {!includeLiveSessions && !includeQnaSessions && includeFfaSessions && (
                      <motion.div 
                        layoutId="categoryOptionBg"
                        className="absolute inset-0 bg-brand-accent-violet text-white rounded-xl -z-10 shadow-lg"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                    <Calendar size={14} />
                    <span>FFA Sessions</span>
                  </button>
                </div>
              </div>

              {includeLiveSessions && !includeQnaSessions && (
                <div className="bg-white/5 rounded-3xl shadow-sm border border-brand-border overflow-hidden mb-8">
                <div className="p-6 border-b border-brand-border flex items-center justify-between bg-white/[0.03] flex-wrap gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-brand-accent-violet/10 flex items-center justify-center text-brand-accent-teal">
                      <Database size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">Curriculum Manager</h2>
                      <p className="text-xs text-slate-400">Edit sessions, phases, and map Course IDs</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className={`flex items-center gap-2 px-4 py-2 ${isParsingImage ? 'bg-brand-accent-violet/50 cursor-not-allowed' : 'bg-brand-accent-violet hover:bg-brand-accent-violet/80 cursor-pointer'} text-white rounded-xl text-xs font-bold transition-colors`}>
                      {isParsingImage ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <ImageIcon size={14} />
                      )}
                      <span>{isParsingImage ? 'Parsing Curriculum...' : 'Upload Image'}</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleImageUpload}
                        disabled={isParsingImage}
                      />
                    </label>

                    <div className="flex items-center gap-3 bg-white/5 pl-4 pr-1 py-1 rounded-xl border border-white/10 flex-wrap">
                      <label className="flex items-center gap-2 text-[11px] font-bold text-slate-300 cursor-pointer hover:text-white transition-colors">
                        <input
                          type="checkbox"
                          checked={generateMultiSlots}
                          onChange={(e) => setGenerateMultiSlots(e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-brand-accent-teal border-white/20 focus:ring-brand-accent-teal/50 bg-white/5"
                        />
                        Generate Slot A & B Variants
                      </label>
                      <label className="flex items-center gap-2 px-3 py-2 bg-brand-accent-teal hover:bg-brand-accent-teal/80 cursor-pointer text-white rounded-lg text-xs font-bold transition-colors shadow-sm">
                        <FileSpreadsheet size={14} />
                        <span>Upload CSV</span>
                        <input 
                          type="file" 
                          accept=".csv" 
                          className="hidden" 
                          onChange={handleCSVUpload}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setBlueprint(DEFAULT_CURRICULUM_BLUEPRINT);
                          setMainBatchInput('');
                          setAdditionalBatchesInput('');
                          setShowAdditionalBatches(false);
                          setAdditionalCourseInputs({});
                          setExpandedAdditionalCoursePhases({});
                          setLiveValidationError(null);
                          setCsvError(null);
                          setCsvSuccess(null);
                          localStorage.setItem('curriculum_blueprint', JSON.stringify(DEFAULT_CURRICULUM_BLUEPRINT));
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-semibold border border-white/10 transition-colors cursor-pointer"
                        title="Reset all phases and session names to standard default curriculum"
                      >
                        <RotateCcw size={12} className="text-slate-400" />
                        <span>Reset Defaults</span>
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="p-6 space-y-8">
                  {/* CSV Error Banner / Toast */}
                  <AnimatePresence>
                    {csvError && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="p-4 bg-rose-500/15 border border-rose-500/30 rounded-2xl flex items-start justify-between gap-3 text-rose-300 text-xs shadow-lg"
                      >
                        <div className="flex items-start gap-2.5">
                          <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p className="font-bold text-rose-200">CSV Upload Error</p>
                            <p className="text-rose-300/90 font-medium">{csvError}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setCsvError(null)}
                          className="text-rose-400 hover:text-rose-200 p-1 rounded-lg hover:bg-rose-500/20 transition-colors cursor-pointer"
                          title="Dismiss error"
                        >
                          <X size={14} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* CSV Success Banner */}
                  <AnimatePresence>
                    {csvSuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="p-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl flex items-start justify-between gap-3 text-emerald-300 text-xs shadow-lg"
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                          <p className="font-semibold text-emerald-200">{csvSuccess}</p>
                        </div>
                        <button
                          onClick={() => setCsvSuccess(null)}
                          className="text-emerald-400 hover:text-emerald-200 p-1 rounded-lg hover:bg-emerald-500/20 transition-colors cursor-pointer"
                          title="Dismiss message"
                        >
                          <X size={14} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Live Validation Error Banner */}
                  <AnimatePresence>
                    {liveValidationError && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="p-4 bg-amber-500/15 border border-amber-500/30 rounded-2xl flex items-start justify-between gap-3 text-amber-200 text-xs shadow-lg"
                      >
                        <div className="flex items-start gap-2.5">
                          <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <p className="font-bold text-amber-100">Action Required</p>
                            <p className="text-amber-200/90 font-medium">{liveValidationError}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setLiveValidationError(null)}
                          className="text-amber-400 hover:text-amber-200 p-1 rounded-lg hover:bg-amber-500/20 transition-colors cursor-pointer"
                          title="Dismiss message"
                        >
                          <X size={14} />
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Global Live Session Settings (Batches, Instructor, Description, Course Group & Links) */}
                  <div className="space-y-4 bg-white/[0.02] p-5 rounded-2xl border border-brand-border shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/5">
                      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Users size={16} className="text-brand-accent-violet" />
                        Global Live Session Settings
                      </h3>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {liveBatches.length} {liveBatches.length === 1 ? 'Batch' : 'Batches'} Active
                      </span>
                    </div>

                    {/* Row 1: Main Batch ID (+ Optional Additional Batches) & Global Instructor ID */}
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                      <div className="lg:col-span-3 space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[10px] text-slate-300 uppercase font-bold tracking-wide flex items-center gap-1.5">
                              <Users size={12} className="text-brand-accent-violet" />
                              Main Batch ID (For Live Sessions) *
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowAdditionalBatches(prev => !prev)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-accent-teal hover:text-white transition-colors cursor-pointer"
                            >
                              {showAdditionalBatches ? (
                                <>
                                  <X size={11} />
                                  Hide Additional
                                </>
                              ) : (
                                <>
                                  <Plus size={11} />
                                  Add Additional Batch IDs{additionalBatches.length > 0 ? ` (${additionalBatches.length})` : ''}
                                </>
                              )}
                            </button>
                          </div>
                          <input
                            type="text"
                            value={mainBatchInput}
                            onChange={(e) => handleMainBatchChange(e.target.value)}
                            placeholder="Enter main batch ID (e.g. batch_id_1)"
                            className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                          />
                        </div>

                        <AnimatePresence>
                          {showAdditionalBatches && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-2 p-3.5 rounded-xl bg-black/25 border border-brand-accent-violet/25">
                                <div className="flex items-center justify-between gap-2">
                                  <label className="text-[10px] text-brand-accent-teal uppercase font-bold tracking-wide">
                                    Additional Batch IDs (Optional)
                                  </label>
                                  {additionalBatches.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={clearAdditionalBatches}
                                      className="text-[10px] font-bold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                                    >
                                      Clear additional
                                    </button>
                                  )}
                                </div>
                                <textarea
                                  rows={2}
                                  value={additionalBatchesInput}
                                  onChange={(e) => handleAdditionalBatchesChange(e.target.value)}
                                  placeholder="Paste additional batch IDs separated by commas, semicolons, or new lines (e.g. batch_id_2, batch_id_3)"
                                  className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-accent-teal/30 focus:border-brand-accent-teal/60 transition-all text-slate-200 placeholder:text-slate-500 resize-y"
                                />
                                {duplicateBatchIds.length > 0 && (
                                  <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200">
                                    <AlertCircle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                                    <p className="leading-snug">
                                      Duplicate Batch ID{duplicateBatchIds.length === 1 ? '' : 's'} ignored:{' '}
                                      <span className="font-mono font-semibold break-all">{duplicateBatchIds.join(', ')}</span>
                                      . Paste different Batch IDs to add more.
                                    </p>
                                  </div>
                                )}
                                {additionalBatches.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5">
                                    {additionalBatches.map((batch, idx) => (
                                      <span
                                        key={batch}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-accent-violet/15 border border-brand-accent-violet/30 text-[11px] font-semibold text-slate-100"
                                      >
                                        <span className="text-[10px] font-mono text-brand-accent-teal">#{idx + 2}</span>
                                        <span className="break-all">{batch}</span>
                                        <button
                                          type="button"
                                          onClick={() => removeAdditionalBatch(batch)}
                                          className="text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                                          title={`Remove ${batch}`}
                                        >
                                          <X size={12} />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {liveBatches.length > 1 && (
                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/30 border border-white/5 text-[11px]">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent-teal shrink-0">
                              CSV Batch Cell:
                            </span>
                            <span className="font-mono text-slate-300 break-all">
                              {liveBatches.join(', ')}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-2 space-y-2">
                        <label className="text-[10px] text-slate-300 uppercase font-bold tracking-wide flex items-center gap-1.5">
                          <Users size={12} className="text-brand-accent-violet" />
                          Instructor ID (Global)
                        </label>
                        <InstructorSelect 
                          value={(blueprint.globalInstructors || [])[0] || '7baceb31-cf1d-497e-b6b2-5bccedb9567e'}
                          onChange={(val) => updateBlueprintState(prev => ({
                            ...prev,
                            globalInstructors: val ? [val] : []
                          }))}
                        />
                      </div>
                    </div>

                    {/* Row 1.5: Global Description & Global Course Group for CSV File */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/5">
                      <div className="space-y-2">
                        <label className="text-[10px] text-brand-accent-teal uppercase font-bold tracking-wide flex items-center gap-1.5">
                          <FileText size={12} />
                          Global Description (All Live Session Dates)
                        </label>
                        <input 
                          type="text" 
                          value={blueprint.globalDescription || ''}
                          onChange={(e) => updateLiveDescription(e.target.value)}
                          placeholder="e.g. Live Cohort Sessions — Team AI Career accelerator"
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-teal/20 focus:border-brand-accent-teal/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                        />
                        <p className="text-[10px] text-slate-500">
                          This single description is applied to every live session date in the preview, copy, and CSV export.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] text-brand-accent-teal uppercase font-bold tracking-wide flex items-center gap-1.5">
                          <Layers size={12} />
                          Course Group (For CSV File)
                        </label>
                        <input 
                          type="text" 
                          value={blueprint.globalCourseGroup || ''}
                          onChange={(e) => updateBlueprintState(prev => ({ 
                            ...prev, 
                            globalCourseGroup: e.target.value 
                          }))}
                          placeholder="Leave empty or enter Course Group name..."
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-teal/20 focus:border-brand-accent-teal/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                        />
                        <p className="text-[10px] text-slate-500 italic">
                          Roadmap/phase names will not be used under Course Group in the CSV.
                        </p>
                      </div>
                    </div>

                    {/* Row 2: Flexible Session Links by Day */}
                      <div className="pt-3 border-t border-white/5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <label className="text-[10px] text-brand-accent-teal uppercase font-bold tracking-wide flex items-center gap-1.5">
                              <LinkIcon size={12} />
                              Flexible Session Links (By Day)
                            </label>
                            <span className="text-[10px] text-slate-500">
                              (Adapts to your phase days, or click any day to configure)
                            </span>
                          </div>

                          {/* Quick Day Selector Pills */}
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-slate-400 font-semibold mr-1">Configure Days:</span>
                            {ALL_WEEKDAYS_CONFIG.map(d => {
                              const isVisible = visibleLinkDayValues.includes(d.value);
                              const hasLink = Boolean(
                                (d.value === 6 ? blueprint.globalSaturdayLink : d.value === 0 ? blueprint.globalSundayLink : '') ||
                                blueprint.globalDayLinks?.[d.value]
                              );
                              const isPhaseDay = blueprint.phases.some(p => 
                                p.daysOfWeek?.includes(d.value) || (p.dayOfWeek !== undefined && p.dayOfWeek === d.value)
                              );

                              return (
                                <button
                                  key={d.value}
                                  type="button"
                                  onClick={() => {
                                    if (isVisible) {
                                      setExtraLinkDays(prev => prev.filter(x => x !== d.value));
                                    } else {
                                      setExtraLinkDays(prev => [...prev, d.value]);
                                    }
                                  }}
                                  title={`${d.label} ${isPhaseDay ? '(Active in Phase)' : ''} ${hasLink ? '(Link configured)' : ''}`}
                                  className={`relative w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center transition-all ${
                                    isVisible
                                      ? 'bg-brand-accent-teal/20 text-brand-accent-teal border border-brand-accent-teal/50 shadow-sm'
                                      : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200 border border-transparent'
                                  } ${isPhaseDay ? 'ring-1 ring-brand-accent-violet/60' : ''}`}
                                >
                                  {d.letter}
                                  {hasLink && (
                                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-400 rounded-full ring-1 ring-black" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Link Inputs Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                          {visibleLinkDayValues.map(dayVal => {
                            const dayConfig = ALL_WEEKDAYS_CONFIG.find(d => d.value === dayVal) || { label: `Day ${dayVal}`, short: `D${dayVal}`, letter: 'D', value: dayVal };
                            const currentLink = 
                              dayVal === 6 
                                ? (blueprint.globalDayLinks?.[6] || blueprint.globalSaturdayLink || '')
                                : dayVal === 0 
                                ? (blueprint.globalDayLinks?.[0] || blueprint.globalSundayLink || '')
                                : (blueprint.globalDayLinks?.[dayVal] || '');

                            const isPhaseDay = blueprint.phases.some(p => 
                              p.daysOfWeek?.includes(dayVal) || (p.dayOfWeek !== undefined && p.dayOfWeek === dayVal)
                            );

                            return (
                              <div key={dayVal} className="space-y-1.5 bg-white/[0.02] p-2.5 rounded-xl border border-brand-border/60 hover:border-brand-accent-teal/30 transition-all">
                                <div className="flex items-center justify-between">
                                  <label className="text-[10px] text-slate-300 font-bold tracking-wide flex items-center gap-1.5">
                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                      isPhaseDay ? 'bg-brand-accent-teal/20 text-brand-accent-teal' : 'bg-white/10 text-slate-300'
                                    }`}>
                                      {dayConfig.short}
                                    </span>
                                    {dayConfig.label} Link
                                  </label>
                                  {currentLink.trim() !== '' ? (
                                    <span className="text-[9px] text-emerald-400 font-semibold flex items-center gap-0.5">
                                      <Check size={10} /> Saved
                                    </span>
                                  ) : isPhaseDay ? (
                                    <span className="text-[9px] text-brand-accent-violet font-semibold">Active</span>
                                  ) : null}
                                </div>
                                <input 
                                  type="text" 
                                  value={currentLink}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    updateBlueprintState(prev => {
                                      const updatedDayLinks = { ...(prev.globalDayLinks || {}), [dayVal]: val };
                                      const updated: CurriculumBlueprint = {
                                        ...prev,
                                        globalDayLinks: updatedDayLinks
                                      };
                                      if (dayVal === 6) updated.globalSaturdayLink = val;
                                      if (dayVal === 0) updated.globalSundayLink = val;
                                      return updated;
                                    });
                                  }}
                                  placeholder={`https://zoom.us/${dayConfig.short.toLowerCase()}...`}
                                  className="w-full bg-white/5 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-accent-teal/30 focus:border-brand-accent-teal/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                />
                              </div>
                            );
                          })}

                          {/* Default / Fallback Link */}
                          <div className="space-y-1.5 bg-white/[0.02] p-2.5 rounded-xl border border-brand-border/60 hover:border-brand-accent-violet/30 transition-all">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] text-slate-400 font-bold tracking-wide flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-brand-accent-violet/20 text-brand-accent-violet text-[9px] font-extrabold uppercase">
                                  All
                                </span>
                                Default / Fallback Link
                              </label>
                              {blueprint.globalSessionLink?.trim() ? (
                                <span className="text-[9px] text-emerald-400 font-semibold flex items-center gap-0.5">
                                  <Check size={10} /> Saved
                                </span>
                              ) : null}
                            </div>
                            <input 
                              type="text" 
                              value={blueprint.globalSessionLink || ''}
                              onChange={(e) => updateBlueprintState(prev => ({
                                ...prev,
                                globalSessionLink: e.target.value
                              }))}
                              placeholder="Fallback for any unlisted day"
                              className="w-full bg-white/5 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-accent-violet/30 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                  {/* Phase-Wise Course ID Mapping (Main + Optional Additional) */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                          <Sparkles size={16} className="text-brand-accent-violet" />
                          Phase-Wise Course ID Mapping
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Enter 1 Course ID per phase (shared across batches), or click &ldquo;+ Add Additional Course IDs&rdquo; on any phase to include more separated by comma and space (<code className="font-mono text-slate-300">, </code>).
                        </p>
                      </div>
                      {liveBatches.length > 0 && blueprint.phases.length > 0 && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300 shrink-0">
                          {liveBatches.length} Batch{liveBatches.length === 1 ? '' : 'es'}
                        </span>
                      )}
                    </div>

                    {liveBatches.length === 0 ? (
                      <div className="text-center py-6 bg-white/[0.04] rounded-2xl border border-dashed border-brand-border">
                        <p className="text-xs text-slate-400">Enter a Main Batch ID above to map Course IDs for each phase.</p>
                      </div>
                    ) : blueprint.phases.length === 0 ? (
                      <div className="text-center py-6 bg-white/[0.04] rounded-2xl border border-dashed border-brand-border">
                        <p className="text-xs text-slate-400">Upload a CSV or click &ldquo;Add Phase&rdquo; below to start mapping Course IDs.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {blueprint.phases.map(phase => {
                          const resolvedIds = resolvePhaseCourseIds(phase, liveBatches, blueprint.batchPhaseIds);
                          const mainCourseVal = resolvedIds[0] ?? '';
                          const extraResolvedIds =
                            additionalBatches.length > 0
                              ? resolvedIds.slice(1)
                              : parseIdList(phase.courseId || '').slice(1);
                          const additionalBoxValue =
                            phase.id in additionalCourseInputs
                              ? additionalCourseInputs[phase.id]
                              : extraResolvedIds.filter(Boolean).join(', ');
                          const isAdditionalOpen =
                            Boolean(expandedAdditionalCoursePhases[phase.id]) ||
                            extraResolvedIds.filter(Boolean).length > 0;
                          const previewCourseIds = [
                            mainCourseVal,
                            ...extraResolvedIds.filter(Boolean)
                          ].filter(Boolean);
                          const hasAtLeastOneCourseId = previewCourseIds.length > 0;

                          return (
                            <div
                              key={phase.id}
                              className={`space-y-3 bg-white/[0.03] p-4 rounded-2xl border transition-colors ${
                                hasAtLeastOneCourseId ? 'border-emerald-500/25' : 'border-amber-500/30'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-xs font-bold text-slate-100 flex items-center gap-2">
                                    <Layers size={14} className="text-brand-accent-violet" />
                                    {phase.name}
                                  </h4>
                                  <span className="text-[10px] font-semibold text-slate-400 bg-white/5 px-2 py-0.5 rounded-md">
                                    {phase.sessions.length} session{phase.sessions.length === 1 ? '' : 's'}
                                  </span>
                                </div>
                                <span
                                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                                    hasAtLeastOneCourseId
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  }`}
                                >
                                  {hasAtLeastOneCourseId
                                    ? `${previewCourseIds.length} Course ID${previewCourseIds.length === 1 ? '' : 's'} set`
                                    : 'Course ID missing'}
                                </span>
                              </div>

                              {/* Main Course ID */}
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <label
                                    className="text-[10px] text-slate-300 uppercase font-bold tracking-wide flex items-center gap-1.5"
                                    title={mainBatch ? `Main Batch: ${mainBatch}` : 'Main Batch'}
                                  >
                                    <span>Main Course ID *</span>
                                    {mainBatch && (
                                      <span className="font-mono normal-case text-brand-accent-teal font-semibold">
                                        · {mainBatch}
                                      </span>
                                    )}
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedAdditionalCoursePhases(prev => ({
                                        ...prev,
                                        [phase.id]: !isAdditionalOpen
                                      }))
                                    }
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-accent-teal hover:text-white transition-colors cursor-pointer"
                                  >
                                    {isAdditionalOpen && extraResolvedIds.filter(Boolean).length === 0 ? (
                                      <>
                                        <X size={11} />
                                        Hide Additional
                                      </>
                                    ) : (
                                      <>
                                        <Plus size={11} />
                                        Add Additional Course IDs (Optional)
                                      </>
                                    )}
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={mainCourseVal}
                                  onChange={(e) => updatePhaseMainCourseId(phase.id, e.target.value)}
                                  placeholder={`Enter main Course ID for ${phase.name}`}
                                  className={`w-full bg-white/5 border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm ${
                                    !hasAtLeastOneCourseId
                                      ? 'border-amber-500/40 focus:ring-amber-500/15 focus:border-amber-400'
                                      : 'border-brand-border focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50'
                                  }`}
                                />
                              </div>

                              {/* Optional / Additional Course IDs Box */}
                              {isAdditionalOpen && (
                                <div className="space-y-3 p-3.5 rounded-xl bg-black/25 border border-brand-accent-teal/25">
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="text-[10px] text-brand-accent-teal uppercase font-bold tracking-wide">
                                      Additional Course IDs (Optional)
                                    </label>
                                    {extraResolvedIds.filter(Boolean).length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => clearPhaseAdditionalCourseIds(phase.id)}
                                        className="text-[10px] font-bold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                                      >
                                        Clear additional
                                      </button>
                                    )}
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={additionalBoxValue}
                                    onChange={(e) => updatePhaseAdditionalCourseIds(phase.id, e.target.value)}
                                    onBlur={() => {
                                      setAdditionalCourseInputs(prev => {
                                        if (!(phase.id in prev)) return prev;
                                        const next = { ...prev };
                                        delete next[phase.id];
                                        return next;
                                      });
                                    }}
                                    placeholder={
                                      additionalBatches.length > 0
                                        ? `Optional: paste additional Course IDs separated by commas or new lines (e.g. ${additionalBatches.map((_, i) => `course_id_${i + 2}`).join(', ')})`
                                        : 'Paste additional Course IDs separated by commas, semicolons, or new lines'
                                    }
                                    className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-accent-teal/30 focus:border-brand-accent-teal/60 transition-all resize-y"
                                  />

                                  {/* Removable Additional Course ID Chips */}
                                  {(() => {
                                    const nonEmptyExtras = extraResolvedIds.filter(Boolean);
                                    if (nonEmptyExtras.length === 0) return null;
                                    return (
                                      <div className="flex flex-wrap gap-1.5">
                                        {nonEmptyExtras.map((cid, idx) => (
                                          <span
                                            key={`${phase.id}_extra_chip_${idx}_${cid}`}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-accent-teal/15 border border-brand-accent-teal/30 text-[11px] font-mono text-slate-100"
                                          >
                                            <span className="text-[10px] text-brand-accent-teal font-bold">#{idx + 2}</span>
                                            <span className="break-all">{cid}</span>
                                            <button
                                              type="button"
                                              onClick={() => removePhaseAdditionalCourseIdAt(phase.id, nonEmptyExtras, idx)}
                                              className="ml-0.5 p-0.5 rounded text-rose-300/80 hover:text-rose-200 hover:bg-rose-500/20 transition-colors cursor-pointer"
                                              title={`Delete Course ID ${cid}`}
                                            >
                                              <Trash2 size={11} />
                                            </button>
                                          </span>
                                        ))}
                                      </div>
                                    );
                                  })()}

                                  {additionalBatches.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                      {additionalBatches.map((batch, idx) => {
                                        const cellVal = resolvedIds[idx + 1] ?? '';
                                        return (
                                          <div key={`${phase.id}_${batch}`} className="space-y-1">
                                            <label
                                              className="text-[10px] text-slate-400 font-bold tracking-wide flex items-center gap-1.5 truncate"
                                              title={`Additional Batch #${idx + 2}: ${batch}`}
                                            >
                                              <span className="text-brand-accent-teal font-mono shrink-0">#{idx + 2}</span>
                                              <span className="truncate">{batch}</span>
                                            </label>
                                            <div className="flex items-center gap-1.5">
                                              <input
                                                type="text"
                                                value={cellVal}
                                                onChange={(e) => updatePhaseCourseIdForBatch(batch, phase.id, e.target.value)}
                                                placeholder="Optional (leave blank if shared)"
                                                className="w-full min-w-0 bg-white/5 border border-brand-border rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500"
                                              />
                                              {cellVal && (
                                                <button
                                                  type="button"
                                                  onClick={() => updatePhaseCourseIdForBatch(batch, phase.id, '')}
                                                  className="shrink-0 p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/25 text-rose-300 hover:text-rose-200 transition-colors cursor-pointer"
                                                  title={`Delete Course ID for ${batch}`}
                                                >
                                                  <Trash2 size={13} />
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-[10px] text-slate-400">
                                      Tip: Click &ldquo;+ Add Additional Batch IDs&rdquo; above if you also want these paired with extra batches.
                                    </p>
                                  )}
                                </div>
                              )}

                              {previewCourseIds.length > 1 && (
                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/30 border border-white/5 text-[11px]">
                                  <span className="text-[10px] uppercase font-bold tracking-wider text-brand-accent-teal shrink-0">
                                    CSV Course Cell:
                                  </span>
                                  <span className="font-mono text-slate-300 break-all">
                                    {previewCourseIds.join(', ')}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Editable Titles & Drag-and-Drop Grouping */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Layers size={16} className="text-brand-accent-violet" />
                        Session Titles & Phase Grouping
                      </h3>
                      <button
                        onClick={addPhase}
                        className="flex items-center gap-1.5 text-xs font-bold text-brand-accent-teal hover:text-white transition-colors border border-brand-accent-teal/40 hover:bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal border-none shadow-glow text-white px-3 py-1.5 rounded-lg shadow-sm cursor-pointer"
                      >
                        <Plus size={14} />
                        Add Phase
                      </button>
                    </div>

                    <DndContext 
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={onDragEnd}
                    >
                      <SortableContext items={blueprint.phases.map(p => p.id)} strategy={rectSortingStrategy}>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3 gap-6">
                          {blueprint.phases.map(phase => (
                            <SortablePhase 
                              key={phase.id} 
                              phase={phase}
                              onRenameSession={renameSession}
                              onDeleteSession={deleteSession}
                              onAddSession={addSession}
                              onDeletePhase={deletePhase}
                              onRenamePhase={renamePhase}
                              onUpdatePhase={updatePhase}
                              onUpdatePhaseTiming={(phaseId, dayVal, key, val, isPeriod) => updatePhaseDayConfigWithPopup(phaseId, dayVal, key, val, isPeriod)}
                              onOpenDaysPopup={(phaseId, days) => setPhaseDaysPopup({ isOpen: true, phaseId, days })}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  </div>
                </div>
              </div>
              )}

              {includeQnaSessions && !includeLiveSessions && (
                <div className="space-y-8">
                  {/* Time Slots Selection */}
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-400 flex items-center gap-2.5">
                    <Clock size={14} className="text-brand-accent-violet" />
                    Time Slots (IST)
                  </label>
                  <button 
                    onClick={addTimeSlot}
                    className="p-2 bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal border-none shadow-glow text-white rounded-xl hover:bg-indigo-700 hover:scale-110 active:scale-95 transition-all shadow-md shadow-indigo-200"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                
                <div className="flex flex-wrap gap-3">
                  <AnimatePresence initial={false}>
                    {timeSlots.map((slot, index) => (
                      <motion.div
                        key={slot.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="relative group"
                      >
                        <button
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`px-4 py-3 rounded-2xl text-xs font-bold transition-all border-2 flex items-center gap-3 ${
                            selectedSlotId === slot.id
                              ? 'bg-brand-accent-violet/10 border-indigo-500 text-brand-accent-teal shadow-sm'
                              : 'bg-white/5 border-brand-border text-slate-400 hover:border-brand-border'
                          }`}
                        >
                          <div className={`w-2 h-2 rounded-full ${selectedSlotId === slot.id ? 'bg-brand-accent-violet animate-pulse' : 'bg-white/20'}`} />
                          Slot {index + 1}: {slot.startTime}
                        </button>
                        {timeSlots.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeTimeSlot(slot.id);
                            }}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-white/5 border border-brand-border text-slate-400 rounded-full flex items-center justify-center hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 transition-all opacity-0 group-hover:opacity-100 shadow-sm z-20"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>

              {/* Slot Configuration Panel */}
              <AnimatePresence mode="wait">
                {selectedSlotId && timeSlots.find(s => s.id === selectedSlotId) && (
                  <motion.div
                    key={selectedSlotId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    {(() => {
                      const slot = timeSlots.find(s => s.id === selectedSlotId)!;
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {dayOption === 'custom' && (
                            <>
                              {customDays.length === 0 ? (
                                <div className="col-span-2 text-center py-6 px-4 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-2xl text-xs font-semibold">
                                  Please select at least one day in the "Day Selection" panel above to customize timing.
                                </div>
                              ) : (
                                DAYS_OF_WEEK.filter(d => customDays.includes(d.value)).map((day) => {
                                  const dayConfig = getCustomDayConfig(slot, day.value);
                                  return (
                                    <div key={day.value} className="col-span-2 space-y-3 p-4 bg-white/[0.03] rounded-2xl border border-brand-border/40">
                                      <div className="flex items-center justify-between border-b border-white/[0.05] pb-2">
                                        <span className="text-[11px] text-brand-accent-teal uppercase font-bold tracking-wider flex items-center gap-1.5">
                                          <Calendar size={12} className="text-brand-accent-violet" />
                                          {day.label} Custom Settings
                                        </span>
                                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">
                                          Active
                                        </span>
                                      </div>
                                      <div className="space-y-4">

                                        <div className="grid grid-cols-2 gap-4">
                                          <TimeInput12h 
                                            label="Start Time"
                                            value={dayConfig.startTime}
                                            onChange={(val) => updateCustomDayConfig(slot.id, day.value, 'startTime', val)}
                                          />
                                          <TimeInput12h 
                                            label="End Time"
                                            value={dayConfig.endTime}
                                            onChange={(val) => updateCustomDayConfig(slot.id, day.value, 'endTime', val)}
                                          />
                                        </div>
                                        <div className="space-y-1.5">
                                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Session Name / Title</span>
                                          <input 
                                            type="text" 
                                            value={dayConfig.title}
                                            onChange={(e) => updateCustomDayConfig(slot.id, day.value, 'title', e.target.value)}
                                            placeholder={`Enter session name for ${day.label}...`}
                                            className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                          />
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                          <div className="space-y-1.5">
                                            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Category</span>
                                            <div className="flex bg-white/5 border border-brand-border rounded-xl p-1 relative shadow-sm">
                                              {(['qna-sessions-aig', 'qna-sessions-bsiai'] as string[]).map((c) => (
                                                <button
                                                  key={c}
                                                  type="button"
                                                  onClick={() => updateCustomDayConfig(slot.id, day.value, 'category', c)}
                                                  className={`relative z-10 flex-1 py-1.5 text-[9px] font-bold rounded-lg transition-all duration-300 ${
                                                    dayConfig.category === c 
                                                      ? 'text-white bg-brand-accent-violet animate-pulse-subtle' 
                                                      : 'text-slate-400 hover:text-slate-200'
                                                  }`}
                                                >
                                                  {c === 'qna-sessions-aig' ? 'Q&A' : c === 'qna-sessions-bsiai' ? 'BSIAI Q&A' : c}
                                                </button>
                                              ))}
                                              <button type="button" onClick={() => setShowCategoryModal(true)} className="relative z-10 px-2 py-1.5 text-[9px] font-bold rounded-lg text-slate-400 hover:text-white transition-all flex items-center justify-center bg-white/5 ml-1">+ Add</button>
                                            </div>
                                          </div>
                                          <div className="space-y-1.5">
                                            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1">
                                              <ExternalLink size={10} />
                                              {day.label} Link *
                                            </span>
                                            <input 
                                              type="text" 
                                              value={dayConfig.link || ''}
                                              onChange={(e) => updateCustomDayConfig(slot.id, day.value, 'link', e.target.value)}
                                              placeholder="https://..."
                                              className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                            />
                                          </div>
                                        </div>

                                        {/* Custom day Instructors */}
                                        <div className="space-y-2 pt-3 border-t border-white/[0.05]">
                                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                            <Users size={10} />
                                            {day.label} Instructor IDs *
                                          </span>
                                          <input 
                                            type="text" 
                                            value={(dayConfig.instructors || []).join(', ')}
                                            onChange={(e) => updateCustomDayConfig(slot.id, day.value, 'instructors', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                                            placeholder="e.g. instructor_1, instructor_2"
                                            className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </>
                          )}

                          {/* Platform and Category moved to Filter Days section */}

                          {dayOption !== 'custom' && (
                            <div className="col-span-2">
                              <AnimatePresence mode="wait">
                                {slot.category.startsWith('qna-sessions') ? (
                                  <motion.div 
                                    key="single-link"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="space-y-1.5"
                                  >
                                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                      <ExternalLink size={10} />
                                      Session Link *
                                    </span>
                                    <input 
                                      type="text" 
                                      value={slot.sessionLink}
                                      onChange={(e) => updateTimeSlot(slot.id, 'sessionLink', e.target.value)}
                                      placeholder="https://..."
                                      className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                    />
                                  </motion.div>
                                ) : (
                                  <motion.div 
                                    key="split-links"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="grid grid-cols-2 gap-4"
                                  >
                                    <div className="space-y-1.5">
                                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                        <ExternalLink size={10} />
                                        Saturday Link *
                                      </span>
                                      <input 
                                        type="text" 
                                        value={slot.saturdayLink}
                                        onChange={(e) => updateTimeSlot(slot.id, 'saturdayLink', e.target.value)}
                                        placeholder="https://..."
                                        className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                      />
                                    </div>
                                    <div className="space-y-1.5">
                                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                        <ExternalLink size={10} />
                                        Sunday Link *
                                      </span>
                                      <input 
                                        type="text" 
                                        value={slot.sundayLink}
                                        onChange={(e) => updateTimeSlot(slot.id, 'sundayLink', e.target.value)}
                                        placeholder="https://..."
                                        className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                      />
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}

                          {dayOption !== 'custom' && (
                            <div className="col-span-2 space-y-4">
                              {/* Filter Days & Settings for Q&A Generation */}
                              <div className="space-y-4 bg-white/[0.02] p-4 rounded-2xl border border-brand-border">
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                  <CalendarDays size={12} className="text-brand-accent-teal" />
                                  Filter Days & Settings for Q&A Generation
                                </span>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-1.5">
                                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Platform</span>
                                    <div className="flex bg-white/5 border border-brand-border rounded-xl p-1 relative shadow-sm">
                                      {(['ZOOM', 'MEET'] as const).map((p) => (
                                        <button
                                          key={p}
                                          type="button"
                                          onClick={() => updateTimeSlot(slot.id, 'sessionPlatform', p)}
                                          className={`relative z-10 flex-1 py-2 text-[10px] font-bold rounded-lg transition-all duration-300 ${
                                            slot.sessionPlatform === p 
                                              ? 'text-white bg-brand-accent-violet' 
                                              : 'text-slate-400 hover:text-slate-500'
                                          }`}
                                        >
                                          {p}
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Category</span>
                                    <div className="flex bg-white/5 border border-brand-border rounded-xl p-1 relative shadow-sm">
                                      {(['qna-sessions-aig', 'qna-sessions-bsiai'] as string[]).map((c) => (
                                        <button
                                          key={c}
                                          type="button"
                                          onClick={() => updateTimeSlot(slot.id, 'category', c)}
                                          className={`relative z-10 flex-1 py-2 text-[9px] font-bold rounded-lg transition-all duration-300 ${
                                            slot.category === c 
                                              ? 'text-white bg-brand-accent-violet' 
                                              : 'text-slate-400 hover:text-slate-500'
                                          }`}
                                        >
                                          {c === 'qna-sessions-aig' ? 'Q&A' : c === 'qna-sessions-bsiai' ? 'BSIAI Q&A' : c}
                                        </button>
                                      ))}
                                      <button type="button" onClick={() => setShowCategoryModal(true)} className="relative z-10 px-2 py-2 text-[9px] font-bold rounded-lg text-slate-400 hover:text-white transition-all flex items-center justify-center bg-white/5 ml-1">+ Add</button>
                                    </div>
                                  </div>
                                </div>

                                <div className="space-y-2 pt-2 border-t border-white/[0.05]">
                                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide block">Active Days</span>
                                  <div className="flex flex-wrap gap-2">
                                    {DAYS_LIST.map((d) => {
                                      const currentFilter = slot.qnaDayFilter || activeDaysList.map(item => item.value);
                                      const isSelected = currentFilter.includes(d.value);
                                      return (
                                        <button
                                          key={`qna-filter-${d.value}`}
                                          type="button"
                                          onClick={() => {
                                            const current = slot.qnaDayFilter || activeDaysList.map(item => item.value);
                                            const updated = current.includes(d.value)
                                              ? current.filter(v => v !== d.value)
                                              : [...current, d.value];
                                            setTimeSlots(timeSlots.map(s => s.id === slot.id ? { ...s, qnaDayFilter: updated } : s));
                                          }}
                                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                                            isSelected
                                              ? 'bg-brand-accent-violet/20 border-brand-accent-violet text-brand-accent-teal shadow-sm'
                                              : 'bg-white/5 border-brand-border text-slate-400 hover:border-slate-500'
                                          }`}
                                        >
                                          {d.label.slice(0, 3)}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                              {(
                                /* Q&A Days Configuration for Filtered Days */
                                <div className="space-y-4">
                                  <div className="border-b border-white/[0.05] pb-2">
                                    <h4 className="text-xs font-bold text-slate-200 tracking-wide uppercase flex items-center gap-1.5">
                                      <CalendarDays size={12} className="text-brand-accent-teal" />
                                      Q&A Category & Day Configuration
                                    </h4>
                                    <p className="text-[10px] text-slate-500 mt-1">
                                      Configure Normal Q&A vs Open Mic Q&A, titles, and instructor IDs for your selected filter days.
                                    </p>
                                  </div>

                                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                                    {DAYS_LIST.filter(d => (slot.qnaDayFilter || activeDaysList.map(item => item.value)).includes(d.value)).map((day) => {
                                      const qnaConfig = getQnaDayConfig(slot, day.value);
                                      const isOpenMic = qnaConfig.type === 'open-mic';

                                      return (
                                        <div 
                                          key={`filtered-qna-day-${day.value}`}
                                          className={`p-4 rounded-2xl border transition-all duration-300 ${
                                            isOpenMic 
                                              ? 'bg-brand-accent-teal/10 border-brand-accent-teal/20' 
                                              : 'bg-white/[0.02] border-brand-border'
                                          }`}
                                        >
                                          {/* Day Name & Category Toggle (Normal Q&A / Open Mic Q&A) */}
                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                                            <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                                              isOpenMic ? 'text-brand-accent-teal' : 'text-slate-300'
                                            }`}>
                                              <Clock size={12} />
                                              {day.label}
                                            </span>

                                            <div className="flex bg-white/5 border border-brand-border rounded-xl p-1 relative w-full sm:w-64 shadow-sm">
                                              {(['normal', 'open-mic'] as const).map((t) => {
                                                const isSelected = qnaConfig.type === t;
                                                return (
                                                  <button
                                                    key={t}
                                                    type="button"
                                                    onClick={() => updateQnaDayConfig(slot.id, day.value, 'type', t)}
                                                    className={`relative z-10 flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all duration-300 ${
                                                      isSelected 
                                                        ? 'text-white' 
                                                        : 'text-slate-400 hover:text-slate-500'
                                                    }`}
                                                  >
                                                    {isSelected && (
                                                      <motion.div 
                                                        layoutId={`qnaTypeBg-${slot.id}-${day.value}`}
                                                        className={`absolute inset-0 rounded-lg -z-10 shadow-md ${
                                                          isOpenMic ? 'bg-brand-accent-teal' : 'bg-brand-accent-violet'
                                                        }`}
                                                        transition={{ type: "spring", bounce: 0.1, duration: 0.4 }}
                                                      />
                                                    )}
                                                    {t === 'normal' ? 'Normal Q&A' : 'Open Mic Q&A'}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>

                                          {/* Time and Title Config */}
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3 pt-3 border-t border-white/[0.05]">
                                            <div className="space-y-1.5">
                                              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Start Time</span>
                                              <TimeInput12h 
                                                value={qnaConfig.startTime || slot.startTime}
                                                onChange={(val) => updateQnaDayConfigWithPopup(slot.id, day.value, 'startTime', val)}
                                              />
                                            </div>
                                            <div className="space-y-1.5">
                                              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">End Time</span>
                                              <TimeInput12h 
                                                value={qnaConfig.endTime || slot.endTime}
                                                onChange={(val) => updateQnaDayConfigWithPopup(slot.id, day.value, 'endTime', val)}
                                              />
                                            </div>
                                            <div className="col-span-1 md:col-span-2 space-y-1.5">
                                              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Session Title</span>
                                              <input 
                                                type="text" 
                                                value={qnaConfig.title || ''}
                                                onChange={(e) => updateQnaDayConfig(slot.id, day.value, 'title', e.target.value)}
                                                placeholder={isOpenMic ? "Open Mic Q&A" : "Q&A session"}
                                                className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                              />
                                            </div>
                                          </div>

                                          {/* Instructor IDs */}
                                          <div className="pt-3 border-t border-white/[0.05]">
                                            <div className="space-y-2">
                                              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                                <Users size={10} />
                                                Instructor IDs *
                                              </span>
                                              <input 
                                                type="text" 
                                                value={(qnaConfig.instructors || []).join(', ')}
                                                onChange={(e) => updateQnaDayConfig(slot.id, day.value, 'instructors', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                                                placeholder="e.g. instructor_1"
                                                className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="col-span-2 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                <Users size={10} />
                                Batch IDs
                              </span>
                              <button 
                                onClick={() => addBatch(slot.id)}
                                className="flex items-center gap-1 text-[10px] font-bold text-brand-accent-violet hover:text-brand-accent-teal transition-colors"
                              >
                                <Plus size={10} />
                                Add Batch ID
                              </button>
                            </div>
                            <div className="space-y-3">
                              {slot.batch.map((b, idx) => (
                                <SearchableInput 
                                  key={idx}
                                  value={b}
                                  onChange={(val) => updateBatch(slot.id, idx, val)}
                                  recentOptions={recentBatches}
                                  isMandatory={false}
                                  showRemove={idx > 0}
                                  onRemove={() => removeBatch(slot.id, idx)}
                                  placeholder="Batch ID"
                                />
                              ))}
                            </div>
                          </div>

                          {slot.category.startsWith('qna-sessions') && (
                            <div className="col-span-2 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                                  <Users size={10} />
                                  Course ID
                                </span>
                                <button 
                                  onClick={() => addCourse(slot.id)}
                                  className="flex items-center gap-1 text-[10px] font-bold text-brand-accent-violet hover:text-brand-accent-teal transition-colors"
                                >
                                  <Plus size={10} />
                                  Add Course
                                </button>
                              </div>
                              <div className="space-y-3">
                                {slot.course.map((c, idx) => (
                                  <SearchableInput 
                                    key={`course-${idx}`}
                                    value={c}
                                    onChange={(val) => updateCourse(slot.id, idx, val)}
                                    recentOptions={recentCourses}
                                    isMandatory={false}
                                    showRemove={idx > 0}
                                    onRemove={() => removeCourse(slot.id, idx)}
                                    placeholder="Course ID"
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="col-span-2 space-y-1.5">
                            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Course Group</span>
                            <input 
                              type="text" 
                              value={slot.courseGroup}
                              onChange={(e) => updateTimeSlot(slot.id, 'courseGroup', e.target.value)}
                              placeholder="Group Name..."
                              className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20 focus:border-brand-accent-violet/50 transition-all text-slate-200 placeholder:text-slate-500 shadow-sm"
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
              )}

              {!includeLiveSessions && !includeQnaSessions && includeFfaSessions && (
                <div className="bg-white/5 rounded-3xl shadow-sm border border-brand-border p-6 space-y-6 mb-8">
                  <div className="flex items-center gap-3 border-b border-brand-border pb-4">
                    <div className="w-10 h-10 rounded-2xl bg-brand-accent-violet/10 flex items-center justify-center text-brand-accent-teal">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">FFA Session Configuration</h2>
                      <p className="text-xs text-slate-400">Configure custom days (Mon-Sun), independent times, session link, instructors, and course ID mapping</p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Day Selection (Mon-Sun) */}
                    <div className="space-y-3">
                      <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1.5">
                        <CalendarDays size={12} className="text-brand-accent-teal" />
                        Select Active Days for FFA
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_LIST.map((d) => {
                          const isSelected = ffaSettings.days.includes(d.value);
                          return (
                            <button
                              key={`ffa-day-${d.value}`}
                              type="button"
                              onClick={() => {
                                const updated = isSelected
                                  ? ffaSettings.days.filter(v => v !== d.value)
                                  : [...ffaSettings.days, d.value];
                                setFfaSettings({ ...ffaSettings, days: updated });
                              }}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                                isSelected
                                  ? 'bg-brand-accent-violet/20 border-brand-accent-violet text-brand-accent-teal shadow-sm'
                                  : 'bg-white/5 border-brand-border text-slate-400 hover:border-slate-500'
                              }`}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Default Settings & Base Link / Instructor / Course */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/[0.05]">
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Session Title</span>
                        <input
                          type="text"
                          value={ffaSettings.title}
                          onChange={(e) => setFfaSettings({ ...ffaSettings, title: e.target.value })}
                          placeholder="FFA Session"
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1">
                          <ExternalLink size={10} />
                          Session Link *
                        </span>
                        <input
                          type="text"
                          value={ffaSettings.sessionLink}
                          onChange={(e) => setFfaSettings({ ...ffaSettings, sessionLink: e.target.value })}
                          placeholder="https://..."
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide flex items-center gap-1">
                          <Users size={10} />
                          Instructor ID(s) *
                        </span>
                        <input
                          type="text"
                          value={ffaSettings.instructors.join(', ')}
                          onChange={(e) => setFfaSettings({ ...ffaSettings, instructors: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                          placeholder="e.g. instructor_1"
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Course ID Mapping *</span>
                        <input
                          type="text"
                          value={ffaSettings.course.join(', ')}
                          onChange={(e) => setFfaSettings({ ...ffaSettings, course: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                          placeholder="e.g. 64cbc49c-2fda-4873-9825-cbfafa3fabd6"
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Batch ID Mapping *</span>
                        <input
                          type="text"
                          value={ffaSettings.batch.join(', ')}
                          onChange={(e) => setFfaSettings({ ...ffaSettings, batch: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                          placeholder="e.g. d2f53a0d-3577-40d2-aea3-eebc2b7a7cae"
                          className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-4 focus:ring-brand-accent-violet/20"
                        />
                      </div>
                    </div>

                    {/* Independent Time per Selected Day */}
                    <div className="space-y-4 pt-4 border-t border-white/[0.05]">
                      <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wide">Independent Timings per Active Day</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {DAYS_LIST.filter(d => ffaSettings.days.includes(d.value)).map(day => {
                          const dayConfig = ffaSettings.dayConfigs[day.value] || {
                            startTime: ffaSettings.startTime,
                            endTime: ffaSettings.endTime,
                            title: ffaSettings.title,
                            link: ffaSettings.sessionLink,
                            instructors: ffaSettings.instructors
                          };
                          return (
                            <div key={`ffa-timing-${day.value}`} className="bg-white/[0.03] p-4 rounded-2xl border border-brand-border space-y-3">
                              <div className="flex items-center justify-between border-b border-white/[0.05] pb-2">
                                <span className="text-xs font-bold text-brand-accent-teal">{day.label} Timing</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <TimeInput12h
                                  label="Start Time"
                                  value={dayConfig.startTime}
                                  onChange={(val) => {
                                    const updatedConfigs = {
                                      ...ffaSettings.dayConfigs,
                                      [day.value]: { ...dayConfig, startTime: val }
                                    };
                                    setFfaSettings({ ...ffaSettings, dayConfigs: updatedConfigs });
                                    setFfaTimingPopup({
                                      isOpen: true,
                                      dayValue: day.value,
                                      startTime: val,
                                      endTime: dayConfig.endTime,
                                      key: 'startTime'
                                    });
                                  }}
                                />
                                <TimeInput12h
                                  label="End Time"
                                  value={dayConfig.endTime}
                                  onChange={(val) => {
                                    const updatedConfigs = {
                                      ...ffaSettings.dayConfigs,
                                      [day.value]: { ...dayConfig, endTime: val }
                                    };
                                    setFfaSettings({ ...ffaSettings, dayConfigs: updatedConfigs });
                                    setFfaTimingPopup({
                                      isOpen: true,
                                      dayValue: day.value,
                                      startTime: dayConfig.startTime,
                                      endTime: val,
                                      key: 'endTime'
                                    });
                                  }}
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Day Title</span>
                                <input
                                  type="text"
                                  value={dayConfig.title}
                                  onChange={(e) => {
                                    const updatedConfigs = {
                                      ...ffaSettings.dayConfigs,
                                      [day.value]: { ...dayConfig, title: e.target.value }
                                    };
                                    setFfaSettings({ ...ffaSettings, dayConfigs: updatedConfigs });
                                  }}
                                  className="w-full bg-white/5 border border-brand-border rounded-xl px-3 py-2 text-xs font-semibold text-slate-200"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {liveValidationError && (
                  <div className="p-3.5 bg-amber-500/15 border border-amber-500/30 rounded-xl flex items-start justify-between gap-2.5 text-amber-200 text-xs">
                    <div className="flex items-start gap-2">
                      <AlertCircle size={15} className="text-amber-400 shrink-0 mt-0.5" />
                      <span className="font-medium leading-relaxed">{liveValidationError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLiveValidationError(null)}
                      className="text-amber-400 hover:text-amber-200 cursor-pointer shrink-0"
                      title="Dismiss"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}
                <div className="text-center">
                  <p className="text-xs text-slate-400 font-medium">
                    This will generate <span className={`font-bold ${sessionCount === 0 ? 'text-red-500' : 'text-slate-500'}`}>{sessionCount}</span> total sessions based on your current settings.
                  </p>
                </div>
                <button 
                  onClick={generateSchedule}
                  disabled={isGenerating}
                  className="w-full bg-brand-accent-violet text-white py-5 rounded-2xl font-bold text-sm shadow-glow hover:bg-black hover:-translate-y-1 hover:shadow-glow-hover active:translate-y-0 transition-all flex items-center justify-center gap-3 group relative overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed"
                >
                {isGenerating ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={18} className="text-brand-accent-teal group-hover:rotate-12 transition-transform" />
                    <span>Generate Schedule</span>
                    <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
                {isGenerating && (
                  <motion.div 
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                  />
                )}
              </button>

              <AnimatePresence>
                {showClearConfirm ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="mt-4 p-5 bg-rose-500/10 border border-rose-100 rounded-2xl flex flex-col gap-4 shadow-sm"
                  >
                    <div className="flex items-center gap-3 text-rose-800">
                      <div className="w-8 h-8 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-400">
                        <AlertCircle size={18} />
                      </div>
                      <div>
                        <p className="text-xs font-bold">Reset everything?</p>
                        <p className="text-[10px] text-rose-400/70 font-medium">All inputs and generated data will be lost.</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={clearAll}
                        className="flex-1 bg-rose-500/100 hover:bg-rose-600 text-white py-2.5 rounded-xl text-[10px] font-bold transition-all shadow-sm active:scale-95"
                      >
                        Yes, Clear All
                      </button>
                      <button 
                        onClick={() => setShowClearConfirm(false)}
                        className="flex-1 bg-white/5 border border-rose-500/30 text-rose-400 py-2.5 rounded-xl text-[10px] font-bold hover:bg-rose-500/20 transition-all active:scale-95"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-brand-border text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 hover:border-rose-100 transition-all text-xs font-bold group"
                  >
                    <Trash2 size={14} className="group-hover:scale-110 transition-transform" />
                    Clear All Inputs
                  </button>
                )}
              </AnimatePresence>
            </div>
            </section>
          </div>

          {/* Output Panel */}
          <div className="space-y-8">
            <section className="glass-card p-8 border border-white/10 h-full flex flex-col min-h-[600px]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-bold text-white font-display">Generated Schedule</h2>
                      {hasSavedData && !isGenerated && (
                        <button 
                          onClick={restoreLastSchedule}
                          className="p-1.5 text-slate-400 hover:text-brand-accent-teal hover:bg-brand-accent-violet/10 rounded-lg transition-all"
                          title="Restore Last Generated"
                        >
                          <History size={18} />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-sm font-medium text-slate-400">
                        {generatedSchedule.length} sessions found for the selected criteria.
                      </p>
                      {lastGeneratedTime && isGenerated && (
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <Clock3 size={10} />
                          {lastGeneratedTime}
                        </div>
                      )}
                    </div>
                  </div>
                {isGenerated && generatedSchedule.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
                    {/* Option for Global Description for CSV File */}
                    <div className="flex items-center gap-2 bg-white/[0.04] border border-white/10 px-3 py-2 rounded-xl">
                      <FileText size={14} className="text-brand-accent-teal shrink-0" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide shrink-0">CSV Description:</span>
                      <input 
                        type="text"
                        value={blueprint.globalDescription || ''}
                        onChange={(e) => updateLiveDescription(e.target.value)}
                        placeholder="Enter description..."
                        className="bg-transparent border-none text-xs font-semibold text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-0 p-0 w-44 md:w-52"
                        title="Applied to all live session rows in the preview, copy, and CSV export"
                      />
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={handleOpenEditDates}
                        className={`flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold transition-all border cursor-pointer ${
                          isEditingDates
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30 shadow-sm'
                            : 'bg-white/[0.08] text-slate-200 border-brand-border hover:bg-white/15 hover:-translate-y-0.5'
                        }`}
                        title="Edit session dates (Sat & Sun) and skip holiday dates"
                      >
                        <CalendarDays size={16} className={isEditingDates ? 'text-emerald-300' : 'text-brand-accent-teal'} />
                        <span>{isEditingDates ? 'Done Editing Dates' : 'Edit Dates'}</span>
                        {skippedDates.length > 0 && !isEditingDates && (
                          <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            {skippedDates.length} skipped
                          </span>
                        )}
                      </button>
                      <button 
                        onClick={copyToClipboard}
                        className="flex items-center justify-center gap-2.5 bg-white/[0.1] text-slate-300 px-5 py-3 rounded-2xl text-xs font-bold hover:bg-white/20 hover:-translate-y-1 hover:shadow-glow-hover active:translate-y-0 transition-all border border-brand-border cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check size={16} className="text-emerald-500" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Clipboard size={16} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button 
                        onClick={downloadCSV}
                        className="flex items-center justify-center gap-2.5 bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal border-none shadow-glow text-white px-5 py-3 rounded-2xl text-xs font-bold hover:bg-indigo-700 hover:-translate-y-1 hover:shadow-glow-hover active:translate-y-0 transition-all shadow-lg shadow-indigo-100 cursor-pointer"
                      >
                        <Download size={16} />
                        <span>Download CSV</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {isGenerated && generatedSchedule.length > 0 && (
                <div className="space-y-3 mb-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 bg-white/[0.03] p-1.5 rounded-2xl border border-brand-border w-fit">
                      <button
                        onClick={() => setScheduleCategoryFilter('all')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          scheduleCategoryFilter === 'all'
                            ? 'bg-brand-accent-violet text-white shadow-md'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        All ({generatedSchedule.length})
                      </button>
                      <button
                        onClick={() => setScheduleCategoryFilter('live')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          scheduleCategoryFilter === 'live'
                            ? 'bg-brand-accent-violet text-white shadow-md'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Live Sessions ({generatedSchedule.filter(i => i.category === 'live-sessions-aig' || customLiveCategories.some(c => c.slug === i.category)).length})
                      </button>
                      <button
                        onClick={() => setScheduleCategoryFilter('qna')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          scheduleCategoryFilter === 'qna'
                            ? 'bg-brand-accent-violet text-white shadow-md'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Q&A Sessions ({generatedSchedule.filter(i => i.category.startsWith('qna-sessions') || (!i.category.startsWith('live') && i.category !== 'live-sessions-aig')).length})
                      </button>
                    </div>
                  </div>

                  {/* Inline Edit Dates & Skip Holidays Bar */}
                  <AnimatePresence>
                    {isEditingDates && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="p-4 rounded-2xl bg-brand-accent-violet/[0.08] border border-brand-accent-violet/30 space-y-3"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-white flex items-center gap-2">
                              <CalendarDays size={14} className="text-brand-accent-teal" />
                              Edit Dates &amp; Skip Days
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Change any session date inline, or click <span className="text-amber-300 font-semibold">Skip</span> on a row (or add a skip date below) to shift sessions forward automatically.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={handleSortScheduleNow}
                              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-200 transition-colors cursor-pointer"
                            >
                              Sort by Date
                            </button>
                            <button
                              type="button"
                              onClick={handleResetEditedDates}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-[11px] font-bold text-slate-200 hover:text-rose-200 transition-colors cursor-pointer"
                            >
                              <RotateCcw size={12} />
                              Reset Dates
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col xl:flex-row xl:items-center gap-3 pt-2 border-t border-white/10">
                          {/* Add Skip Date */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              Skip Date:
                            </span>
                            <input
                              type="date"
                              value={skipDateDraft}
                              onChange={(e) => setSkipDateDraft(e.target.value)}
                              className="bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-accent-teal/40 [color-scheme:dark]"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddSkipDate()}
                              disabled={!skipDateDraft}
                              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 disabled:cursor-not-allowed border border-amber-500/30 text-amber-200 text-xs font-bold transition-colors cursor-pointer"
                            >
                              Skip &amp; Shift
                            </button>
                          </div>

                          {/* Shift Options */}
                          <div className="flex items-center gap-4 flex-wrap xl:ml-auto">
                            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-300 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={weekendShiftOnly}
                                onChange={(e) => setWeekendShiftOnly(e.target.checked)}
                                className="rounded border-white/20 bg-white/10 text-brand-accent-teal focus:ring-brand-accent-teal/30"
                              />
                              Shift onto Sat &amp; Sun only
                            </label>
                            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-300 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={cascadeDateEdits}
                                onChange={(e) => setCascadeDateEdits(e.target.checked)}
                                className="rounded border-white/20 bg-white/10 text-brand-accent-violet focus:ring-brand-accent-violet/30"
                              />
                              Shift following sessions on edit
                            </label>
                          </div>
                        </div>

                        {/* Active Skipped Dates Chips */}
                        {skippedDates.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/10">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Skipped:
                            </span>
                            {skippedDates.map(d => {
                              const parsed = parse(d, 'yyyy-MM-dd', new Date());
                              const label = isValid(parsed) ? format(parsed, 'EEE, d MMM yyyy') : d;
                              return (
                                <span
                                  key={d}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] font-semibold text-amber-200"
                                >
                                  <span>{label}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSkipDate(d)}
                                    className="text-amber-300/70 hover:text-white transition-colors cursor-pointer"
                                    title={`Restore ${label}`}
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
              <div className="flex-1 overflow-hidden border border-brand-border rounded-3xl bg-white/[0.03]">
                {!isGenerated ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-6">
                    <div className="w-24 h-24 bg-white/5 rounded-3xl shadow-soft flex items-center justify-center text-slate-200">
                      <Calendar size={40} />
                    </div>
                    <div className="space-y-2 max-w-xs">
                      <p className="text-lg font-bold text-slate-200">Ready to generate</p>
                      <p className="text-sm font-medium text-slate-400 leading-relaxed">Adjust your settings and click the generate button to see your schedule here.</p>
                    </div>
                  </div>
                ) : generatedSchedule.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-6">
                    <div className="w-24 h-24 bg-rose-500/10 rounded-3xl flex items-center justify-center text-rose-400">
                      <AlertCircle size={40} />
                    </div>
                    <div className="space-y-2 max-w-xs">
                      <p className="text-lg font-bold text-slate-200 text-rose-400">No sessions found</p>
                      <p className="text-sm font-medium text-slate-400 leading-relaxed">Try expanding your date range or changing your day selection filters.</p>
                    </div>
                  </div>
                ) : (() => {
                  const filteredList = generatedSchedule
                    .map((item, realIndex) => ({ item, realIndex }))
                    .filter(({ item }) => {
                      if (scheduleCategoryFilter === 'all') return true;
                      if (scheduleCategoryFilter === 'live') {
                        return item.category === 'live-sessions-aig' || customLiveCategories.some(c => c.slug === item.category);
                      }
                      if (scheduleCategoryFilter === 'qna') {
                        return item.category.startsWith('qna-sessions') || (!item.category.startsWith('live') && item.category !== 'live-sessions-aig');
                      }
                      return true;
                    });
                  return filteredList.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-12 space-y-6">
                      <div className="space-y-2 max-w-xs">
                        <p className="text-lg font-bold text-slate-200">No sessions found in this category</p>
                        <p className="text-sm font-medium text-slate-400 leading-relaxed">Try selecting a different category filter.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="h-full overflow-y-auto overflow-x-auto custom-scrollbar">
                      <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 bg-black/40 border-b border-brand-border z-10">
                          <tr>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">#</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 min-w-[240px]">Session Title</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 min-w-[160px]">Description</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Category</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 min-w-[150px]">Course</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 min-w-[150px]">Batch</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 min-w-[220px]">Start Time (IST)</th>
                            <th className="px-5 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">End Time (IST)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {filteredList.map(({ item, realIndex }, index) => {
                            const isLive = isLiveScheduleRow(item);
                            const effectiveDesc = getEffectiveDescription(item);
                            const parsedStart = parseScheduleDateTime(item.startTime);
                            const dateInputVal = parsedStart ? format(parsedStart, 'yyyy-MM-dd') : '';
                            const dayShort = parsedStart ? format(parsedStart, 'EEE') : '';
                            const timeLabel = parsedStart ? format(parsedStart, 'hh:mm a') + ' IST' : '';
                            const isSat = parsedStart ? getDay(parsedStart) === 6 : false;
                            const isSun = parsedStart ? getDay(parsedStart) === 0 : false;
                            return (
                              <tr key={`${realIndex}_${item.title}`} className="hover:bg-white/5 transition-colors group">
                                <td className="px-5 py-4 text-[11px] font-mono text-slate-500">{index + 1}</td>
                                <td className="px-5 py-4 min-w-[240px] max-w-[420px]" title={item.title}>
                                  <div className="text-sm font-semibold text-slate-100 leading-snug break-words">
                                    {item.title || '(Untitled Session)'}
                                  </div>
                                </td>
                                <td className="px-5 py-4 min-w-[160px] max-w-[260px]" title={effectiveDesc}>
                                  <div className={`text-xs leading-snug truncate ${effectiveDesc ? 'text-slate-300 font-medium' : 'text-slate-600 italic'}`}>
                                    {effectiveDesc || '—'}
                                  </div>
                                </td>
                                <td className="px-5 py-4 whitespace-nowrap">
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                    isLive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                  }`}>
                                    {isLive ? 'Live Session' : 'Q&A'}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-xs font-mono text-slate-300 min-w-[150px] max-w-[260px] break-words">{item.course}</td>
                                <td className="px-5 py-4 text-xs font-mono text-slate-300 min-w-[150px] max-w-[260px] break-words">{item.batch}</td>
                                <td className="px-5 py-4 text-sm font-medium text-slate-500 whitespace-nowrap">
                                  {isEditingDates && parsedStart ? (
                                    <div className="flex flex-col gap-1.5">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                            isSat
                                              ? 'bg-brand-accent-teal/20 text-brand-accent-teal'
                                              : isSun
                                              ? 'bg-brand-accent-violet/25 text-violet-200'
                                              : 'bg-white/10 text-slate-300'
                                          }`}
                                        >
                                          {dayShort}
                                        </span>
                                        <input
                                          type="date"
                                          value={dateInputVal}
                                          onChange={(e) => handleEditRowDate(realIndex, e.target.value)}
                                          className="bg-black/40 border border-white/15 rounded-lg px-2 py-1 text-xs font-semibold text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-accent-teal/40 [color-scheme:dark]"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleSkipRowDate(realIndex)}
                                          className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-[10px] font-bold text-amber-200 transition-colors cursor-pointer"
                                          title={`Skip ${format(parsedStart, 'EEE, d MMM yyyy')} and shift sessions forward`}
                                        >
                                          Skip
                                        </button>
                                      </div>
                                      <span className="text-[11px] font-mono text-slate-400">{timeLabel}</span>
                                    </div>
                                  ) : (
                                    item.startTime
                                  )}
                                </td>
                                <td className="px-5 py-4 text-sm font-medium text-slate-500 whitespace-nowrap">{item.endTime}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            </section>
          </div>
        </div>

        {/* Footer */}
        <footer className="pt-12 border-t border-brand-border flex flex-col md:flex-row justify-between items-center gap-6 text-[11px] text-slate-400 uppercase font-bold tracking-[0.2em]">
          <div className="flex items-center gap-6">
            <span>© 2026 Scheduler SaaS</span>
            <span className="w-1.5 h-1.5 bg-white/20 rounded-full"></span>
            <span>Asia/Kolkata Standard Time</span>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-2 bg-emerald-500/10 text-emerald-400 rounded-full">
            <CheckCircle2 size={14} />
            <span>All Systems Operational</span>
          </div>
        </footer>

        <AnimatePresence>
          {showCategoryModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-brand-surface w-full max-w-md rounded-3xl p-6 border border-brand-border shadow-2xl relative"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Plus size={20} className="text-brand-accent-violet" />
                    Add Custom Category
                  </h3>
                  <button 
                    onClick={() => setShowCategoryModal(false)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Label (e.g. Masterclass)</label>
                    <input 
                      type="text"
                      value={newCatLabel}
                      onChange={(e) => setNewCatLabel(e.target.value)}
                      placeholder="Category Name"
                      className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-accent-violet/50 text-slate-200 placeholder:text-slate-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Slug (e.g. live-sessions-mc)</label>
                    <input 
                      type="text"
                      value={newCatSlug}
                      onChange={(e) => setNewCatSlug(e.target.value)}
                      placeholder="live-sessions-xyz"
                      className="w-full bg-white/5 border border-brand-border rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-accent-violet/50 text-slate-200 placeholder:text-slate-500"
                    />
                  </div>
                  <button 
                    onClick={handleAddCustomCategory}
                    disabled={!newCatLabel.trim() || !newCatSlug.trim()}
                    className="w-full mt-4 bg-brand-accent-violet hover:bg-brand-accent-violet/80 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl text-sm font-bold transition-all shadow-glow"
                  >
                    Add Category
                  </button>

                  {customLiveCategories.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-brand-border space-y-3">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Custom Categories</h4>
                      {customLiveCategories.map((cat, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white/5 px-4 py-2.5 rounded-xl border border-brand-border">
                          <div>
                            <p className="text-sm font-bold text-white">{cat.label}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{cat.slug}</p>
                          </div>
                          <button
                            onClick={() => {
                              const updated = customLiveCategories.filter((_, i) => i !== idx);
                              setCustomLiveCategories(updated);
                              localStorage.setItem('custom_live_categories', JSON.stringify(updated));
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-white/5"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {timingPopup?.isOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-brand-surface w-full max-w-md rounded-3xl p-6 border border-brand-border shadow-2xl relative space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Clock size={20} className="text-brand-accent-teal" />
                    Apply Timings to All Days?
                  </h3>
                  <button 
                    onClick={() => setTimingPopup(null)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <p className="text-xs text-slate-300">
                  Would you like to apply these timings (<span className="text-brand-accent-teal font-bold">{timingPopup.startTime} - {timingPopup.endTime}</span>) to all upcoming active days for this generation of Q&A sessions?
                </p>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setTimingPopup(null)}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 py-3 rounded-xl text-xs font-bold transition-all border border-brand-border"
                  >
                    Only This Day
                  </button>
                  <button 
                    onClick={handleApplyTimingToAll}
                    className="flex-1 bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal hover:opacity-90 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-glow"
                  >
                    Apply to All Days
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {ffaTimingPopup?.isOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-brand-surface w-full max-w-md rounded-3xl p-6 border border-brand-border shadow-2xl relative space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Clock size={20} className="text-brand-accent-teal" />
                    Apply Timings to All Days?
                  </h3>
                  <button 
                    onClick={() => setFfaTimingPopup(null)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <p className="text-xs text-slate-300">
                  Would you like to apply these timings (<span className="text-brand-accent-teal font-bold">{ffaTimingPopup.startTime} - {ffaTimingPopup.endTime}</span>) to all upcoming active days for FFA sessions?
                </p>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setFfaTimingPopup(null)}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 py-3 rounded-xl text-xs font-bold transition-all border border-brand-border"
                  >
                    Only This Day
                  </button>
                  <button 
                    onClick={handleApplyFfaTimingToAll}
                    className="flex-1 bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal hover:opacity-90 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-glow"
                  >
                    Apply to All Days
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phaseTimingPopup?.isOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-brand-surface w-full max-w-md rounded-3xl p-6 border border-brand-border shadow-2xl relative space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Clock size={20} className="text-brand-accent-teal" />
                    Apply Timings to All Phases?
                  </h3>
                  <button 
                    onClick={() => setPhaseTimingPopup(null)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <p className="text-xs text-slate-300">
                  Would you like to apply these timings (<span className="text-brand-accent-teal font-bold">{phaseTimingPopup.startTime} - {phaseTimingPopup.endTime}</span>) to all active days across all Live Session phases?
                </p>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setPhaseTimingPopup(null)}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 py-3 rounded-xl text-xs font-bold transition-all border border-brand-border"
                  >
                    Only This Phase
                  </button>
                  <button 
                    onClick={handleApplyPhaseTimingToAll}
                    className="flex-1 bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal hover:opacity-90 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-glow"
                  >
                    Apply to All Phases
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {phaseDaysPopup?.isOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-brand-surface w-full max-w-md rounded-3xl p-6 border border-brand-border shadow-2xl relative space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <CalendarDays size={20} className="text-brand-accent-teal" />
                    Apply Days to All Phases?
                  </h3>
                  <button 
                    onClick={() => setPhaseDaysPopup(null)}
                    className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <p className="text-xs text-slate-300">
                  Would you like to apply these active days to all Live Session phases?
                </p>

                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setPhaseDaysPopup(null)}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-slate-300 py-3 rounded-xl text-xs font-bold transition-all border border-brand-border"
                  >
                    Only This Phase
                  </button>
                  <button 
                    onClick={handleApplyDaysToAll}
                    className="flex-1 bg-gradient-to-r from-brand-accent-violet to-brand-accent-teal hover:opacity-90 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-glow"
                  >
                    Apply to All Phases
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #E2E8F0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #CBD5E1;
        }
      `}</style>
    </div>
  );
}

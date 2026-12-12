
import { UserSettings, WorkSession } from '../types';

const FIXED_HOLIDAYS = new Set([
  '01-01', '06-01', '25-04', '01-05', '02-06', '15-08', '01-11', '08-12', '25-12', '26-12',
]);

const getEasterSunday = (year: number): Date => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
};

export const isHoliday = (date: Date): boolean => {
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const dayMonth = `${d}-${m}`;
  if (FIXED_HOLIDAYS.has(dayMonth)) return true;

  // Lunedì dell'Angelo (Pasquetta)
  const easter = getEasterSunday(date.getFullYear());
  const easterMonday = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 1);
  return (
    date.getFullYear() === easterMonday.getFullYear() &&
    date.getMonth() === easterMonday.getMonth() &&
    date.getDate() === easterMonday.getDate()
  );
};

export const isBusinessDay = (date: Date): boolean => {
  const day = date.getDay();
  return day !== 0 && day !== 6 && !isHoliday(date);
};

export const formatLocalIsoDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getPayPeriodStart = (year: number, monthIndex: number): Date => {
  const d = new Date(year, monthIndex, 23);
  while (!isBusinessDay(d)) {
    d.setDate(d.getDate() + 1);
  }
  return d;
};

export const getPayPeriodRange = (year: number, monthIndex: number) => {
  const start = getPayPeriodStart(year, monthIndex);
  const nextMonth = new Date(year, monthIndex + 1, 1);
  const nextStart = getPayPeriodStart(nextMonth.getFullYear(), nextMonth.getMonth());
  const end = new Date(nextStart.getFullYear(), nextStart.getMonth(), nextStart.getDate() - 1);

  return {
    start,
    end,
    startIso: formatLocalIsoDate(start),
    endIso: formatLocalIsoDate(end),
    startShifted: start.getDate() !== 23,
  };
};

export const getPayPeriodKeyForDate = (dateInput: Date | string): string => {
  let d: Date;
  if (typeof dateInput === 'string') {
    if (dateInput.includes('T')) {
      d = new Date(dateInput);
    } else {
      const [y, m, day] = dateInput.split('-').map(Number);
      d = new Date(y, m - 1, day);
    }
  } else {
    d = new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
  }

  const y = d.getFullYear();
  const m = d.getMonth();
  const dateIso = formatLocalIsoDate(d);
  const currentMonthStartIso = formatLocalIsoDate(getPayPeriodStart(y, m));

  if (dateIso >= currentMonthStartIso) {
    return `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  const prev = new Date(y, m - 1, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
};

export const getTargetHoursForDate = (dateString: string, settings: UserSettings): number => {
  let date: Date;
  if (dateString.includes('T')) {
    date = new Date(dateString);
  } else {
    const [y, m, d] = dateString.split('-').map(Number);
    date = new Date(y, m - 1, d);
  }
  const day = date.getDay();
  if (isHoliday(date) || day === 0 || day === 6) return settings.schedule.satSun;
  if (day === 5) return settings.schedule.fri;
  return settings.schedule.monThu;
};

export const calculateTotalBalance = (sessions: WorkSession[], settings: UserSettings): number => {
  const sessionsByDay = new Map<string, WorkSession[]>();
  sessions.forEach(session => {
    const dateKey = new Date(session.startTime).toLocaleDateString('sv-SE'); 
    if (!sessionsByDay.has(dateKey)) sessionsByDay.set(dateKey, []);
    sessionsByDay.get(dateKey)!.push(session);
  });

  let balance = settings.leaveBalances?.rec_comp || 0;

  sessionsByDay.forEach((daySessions, dateStr) => {
    const target = getTargetHoursForDate(dateStr, settings);
    const hasFullDayLeave = daySessions.some(s => s.type.startsWith('ord_') || ['lic_937', 'rec_fest'].includes(s.type));
    const hasRecComp = daySessions.some(s => s.type === 'rec_comp');
    const hasOperation = daySessions.some(s => s.type === 'operation');

    if (hasFullDayLeave || hasOperation) {
      balance += 0; 
    } else if (hasRecComp) {
      balance -= target;
    } else {
      let workHours = 0;
      daySessions.forEach(s => {
        if (s.endTime) {
          const hours = (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / (1000 * 60 * 60);
          if (s.type === 'work' || s.type === 'servizio') {
            workHours += hours;
          }
        }
      });
      
      const hasOrdinaryOrPaidWork = daySessions.some(s => s.type === 'work' || s.type === 'servizio' || s.type === 'com_log');
      if (hasOrdinaryOrPaidWork) {
         balance += (workHours - target);
      }
    }
  });

  return balance;
};

export const calculateUsedLeave = (sessions: WorkSession[]) => {
  const usage: Record<string, number> = {};

  sessions.forEach(s => {
    if (['work', 'servizio', 'rec_comp', 'operation', 'com_log'].includes(s.type)) return;
    
    usage[s.type] = (usage[s.type] || 0) + 1;
  });

  return usage;
};

export const calculateEarnedDays = (sessions: WorkSession[], settings: UserSettings) => {
  const uniqueWorkHolidays = new Set<string>();
  
  const sessionsByDay = new Map<string, WorkSession[]>();
  
  sessions.forEach(s => {
    const date = new Date(s.startTime);
    const day = date.getDay();
    if ((s.type === 'work' || s.type === 'servizio') && (isHoliday(date) || day === 0 || day === 6)) {
      uniqueWorkHolidays.add(date.toLocaleDateString('it-IT'));
    }
    
    const dateKey = date.toLocaleDateString('sv-SE'); 
    if (!sessionsByDay.has(dateKey)) sessionsByDay.set(dateKey, []);
    sessionsByDay.get(dateKey)!.push(s);
  });

  let earnedComLog = 0;
  sessionsByDay.forEach((daySessions, dateStr) => {
    const hasFullDayLeave = daySessions.some(s => s.type.startsWith('ord_') || ['lic_937', 'rec_fest', 'operation', 'rec_comp'].includes(s.type));
    
    if (hasFullDayLeave) return;

    let comLogHours = 0;
    daySessions.forEach(s => {
      if (s.endTime && s.type === 'com_log') {
        const hours = (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / (1000 * 60 * 60);
        comLogHours += hours;
      }
    });
    
    earnedComLog += comLogHours;
  });

  return { rec_fest: uniqueWorkHolidays.size, com_log: earnedComLog };
};

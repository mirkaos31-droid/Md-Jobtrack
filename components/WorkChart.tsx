import React, { useMemo, useState, useEffect } from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { WorkSession, UserSettings } from '../types';
import { getTargetHoursForDate } from '../services/dateService';

interface WorkChartProps {
  sessions: WorkSession[];
  settings: UserSettings;
}

// High-contrast, distinct palette that reads crisply on both Day Porcelain (#f4f7fc) and Evening Indigo (#161f3b)
const BASE_COLORS: Record<string, string> = {
  work: '#0ea5e9',      // Sky-500 (Lavoro normale)
  servizio: '#8b5cf6',  // Violet-500 (Servizio)
  rec_comp: '#10b981',  // Emerald-500 (Rec. Comp.)
  lic_937: '#d946ef',   // Fuchsia-500 (Lic. 937)
  rec_fest: '#f97316',  // Orange-500 (Rec. Fest.)
  com_log: '#f43f5e',   // Rose-500 (Com. Log.)
  operation: '#eab308', // Yellow-500 (Operazione)
};

const BASE_LABELS: Record<string, string> = {
  work: 'Lavoro',
  servizio: 'Servizio',
  rec_comp: 'Rec. Comp.',
  lic_937: 'Lic. 937',
  rec_fest: 'Rec. Fest.',
  com_log: 'Com. Log.',
  operation: 'Operazione',
};

const YEAR_ORD_COLORS: Record<string, string> = {
  ord_2023: '#0d9488', // Teal-600
  ord_2024: '#14b8a6', // Teal-500
  ord_2025: '#06b6d4', // Cyan-500
  ord_2026: '#3b82f6', // Blue-500
  ord_2027: '#6366f1', // Indigo-500
  ord_2028: '#60a5fa', // Blue-400
  ord_2029: '#818cf8', // Indigo-400
  ord_2030: '#a78bfa', // Purple-400
};

const FALLBACK_ORD_COLORS = [
  '#06b6d4',
  '#3b82f6',
  '#14b8a6',
  '#6366f1',
  '#0284c7',
  '#2dd4bf',
];

const WorkChart: React.FC<WorkChartProps> = ({ sessions, settings }) => {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains('dark'));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const targetColor = isDark ? '#e2e8f0' : '#475569';
  const targetDotFill = isDark ? '#161f3b' : '#f4f7fc';
  const gridStroke = isDark ? 'rgba(199, 210, 254, 0.1)' : 'rgba(15, 23, 42, 0.08)';
  const axisLineStroke = isDark ? 'rgba(199, 210, 254, 0.16)' : 'rgba(15, 23, 42, 0.12)';
  const yTickColor = isDark ? '#94a3b8' : '#64748b';
  const cursorFill = isDark ? 'rgba(199, 210, 254, 0.08)' : 'rgba(99, 102, 241, 0.06)';

  // Dynamic colors and labels including all configured ord_YYYY keys and any keys present in sessions
  const dynamicConfig = useMemo(() => {
    const colors: Record<string, string> = { ...BASE_COLORS };
    const labels: Record<string, string> = { ...BASE_LABELS };

    const ordKeysSet = new Set<string>(
      Object.keys(settings.leaveBalances).filter((k) => k.startsWith('ord_'))
    );
    sessions.forEach((s) => {
      if (s.type.startsWith('ord_')) {
        ordKeysSet.add(s.type);
      }
    });

    const ordKeys = Array.from(ordKeysSet).sort();
    ordKeys.forEach((key, index) => {
      const year = key.split('_')[1] || '';
      colors[key] =
        YEAR_ORD_COLORS[key] || FALLBACK_ORD_COLORS[index % FALLBACK_ORD_COLORS.length];
      labels[key] = `Ord. ${year.slice(-2)}`;
    });

    return { colors, labels, ordKeys };
  }, [settings.leaveBalances, sessions]);

  const { colors: TYPE_COLORS, labels: TYPE_LABELS, ordKeys } = dynamicConfig;

  const data = useMemo(() => {
    const dayMap = new Map<string, any>();
    const today = new Date();
    const todayIso = today.toLocaleDateString('sv-SE');

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const isoKey = d.toLocaleDateString('sv-SE');
      const shortDate = d.toLocaleDateString('it-IT', {
        day: '2-digit',
        month: '2-digit',
      });
      const weekday = d
        .toLocaleDateString('it-IT', { weekday: 'short' })
        .replace('.', '')
        .replace(/^\w/, (c) => c.toUpperCase());
      const fullLabel = d
        .toLocaleDateString('it-IT', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
        })
        .replace(/^\w/, (c) => c.toUpperCase());

      const dayData: any = {
        isoKey,
        date: shortDate,
        axisLabel: `${weekday} ${d.getDate()}`,
        weekday,
        fullLabel,
        isToday: isoKey === todayIso,
        total: 0,
      };

      Object.keys(TYPE_COLORS).forEach((k) => {
        dayData[k] = 0;
      });

      dayMap.set(isoKey, dayData);
    }

    const sortedSessions = [...sessions].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );

    sortedSessions.forEach((session) => {
      const sessionDate = new Date(session.startTime);
      const isoKey = sessionDate.toLocaleDateString('sv-SE');

      if (!dayMap.has(isoKey)) return;

      const current = dayMap.get(isoKey);
      let durationHours = 0;

      if (session.endTime) {
        durationHours = Math.max(
          0,
          (new Date(session.endTime).getTime() - sessionDate.getTime()) /
            (1000 * 60 * 60)
        );
      }

      const isLeaveOrComp =
        session.type === 'rec_comp' ||
        session.type.startsWith('ord_') ||
        ['lic_937', 'rec_fest', 'operation'].includes(session.type);

      if (durationHours <= 0 && isLeaveOrComp) {
        durationHours = getTargetHoursForDate(isoKey, settings);
      }

      if (durationHours > 0) {
        if (current[session.type] === undefined) {
          current[session.type] = 0;
        }
        current[session.type] += durationHours;
        current.total += durationHours;
      }
    });

    return Array.from(dayMap.values()).map((day) => {
      const target = getTargetHoursForDate(day.isoKey, settings);
      const roundedDay: any = { ...day, target };

      Object.keys(TYPE_COLORS).forEach((key) => {
        roundedDay[key] = parseFloat((roundedDay[key] || 0).toFixed(2));
      });
      roundedDay.total = parseFloat(roundedDay.total.toFixed(2));

      return roundedDay;
    });
  }, [sessions, settings, TYPE_COLORS]);

  const activeKeys = useMemo(
    () => Object.keys(TYPE_COLORS).filter((key) => data.some((d) => (d[key] || 0) > 0)),
    [TYPE_COLORS, data]
  );

  const weeklyTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    Object.keys(TYPE_COLORS).forEach((k) => {
      totals[k] = parseFloat(
        data.reduce((sum, d) => sum + (d[k] || 0), 0).toFixed(1)
      );
    });
    return totals;
  }, [TYPE_COLORS, data]);

  const legendKeys = useMemo(() => {
    const coreOrder = ['work', 'servizio', 'rec_comp', ...ordKeys, 'lic_937', 'rec_fest', 'com_log', 'operation'];
    return Array.from(new Set(coreOrder)).filter((k) => TYPE_COLORS[k]);
  }, [ordKeys, TYPE_COLORS]);

  const CustomXAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const item = data[payload.index];
    if (!item) return null;
    const isToday = item.isToday;
    const isFriday = item.weekday === 'Ven';

    const weekdayColor = isToday
      ? isDark
        ? '#7dd3fc'
        : '#0284c7'
      : isFriday
      ? isDark
        ? '#e2e8f0'
        : '#1e293b'
      : isDark
      ? '#94a3b8'
      : '#64748b';

    const dateColor = isToday
      ? isDark
        ? '#38bdf8'
        : '#0369a1'
      : isDark
      ? '#64748b'
      : '#94a3b8';

    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={11}
          textAnchor="middle"
          fill={weekdayColor}
          fontSize={10}
          fontWeight={isToday ? 700 : 600}
        >
          {item.weekday}
        </text>
        <text
          x={0}
          y={0}
          dy={23}
          textAnchor="middle"
          fill={dateColor}
          fontSize={9}
          fontWeight={500}
        >
          {item.date}
        </text>
      </g>
    );
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const day = payload[0]?.payload;
    if (!day) return null;

    const barEntries = activeKeys
      .map((key) => ({
        key,
        label: TYPE_LABELS[key] || key,
        value: day[key] || 0,
        color: TYPE_COLORS[key],
      }))
      .filter((e) => e.value > 0);

    const delta = parseFloat((day.total - day.target).toFixed(2));

    return (
      <div className="rounded-2xl border border-[#d0dced] dark:border-indigo-200/[0.14] bg-[#f7f9fe]/95 dark:bg-[#0e1529]/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl text-xs min-w-[175px]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-1.5 mb-2">
          <span className="font-bold text-slate-900 dark:text-slate-100">{day.fullLabel}</span>
          {day.isToday && (
            <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
              Oggi
            </span>
          )}
        </div>

        {barEntries.length > 0 ? (
          <div className="space-y-1 mb-2">
            {barEntries.map((entry) => (
              <div key={entry.key} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{entry.label}</span>
                </div>
                <span className="tabular-nums font-bold text-slate-900 dark:text-white">{entry.value}h</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-slate-500 italic mb-2">Nessuna attività</div>
        )}

        <div className="border-t border-slate-200 dark:border-white/10 pt-1.5 flex items-center justify-between gap-4 text-[11px]">
          <span className="text-slate-500 dark:text-slate-400">
            Obiettivo: <strong className="text-slate-900 dark:text-slate-200 tabular-nums">{day.target}h</strong>
          </span>
          <span
            className={`tabular-nums font-bold ${
              delta >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
            }`}
          >
            {delta > 0 ? `+${delta}h` : `${delta}h`}
          </span>
        </div>
      </div>
    );
  };

  if (data.length === 0) {
    return <div className="text-center text-slate-500 dark:text-slate-400 py-10">Nessun dato disponibile.</div>;
  }

  return (
    <div className="w-full mt-1">
      <div className="h-60 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 12, right: 8, left: -12, bottom: 14 }}
          >
            <defs>
              {Object.entries(TYPE_COLORS).map(([key, color]) => (
                <linearGradient
                  key={`grad-${key}`}
                  id={`barGrad-${key}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={color} stopOpacity={1} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.76} />
                </linearGradient>
              ))}
            </defs>

            <CartesianGrid
              strokeDasharray="3 4"
              stroke={gridStroke}
              vertical={false}
            />

            <XAxis
              dataKey="axisLabel"
              tick={<CustomXAxisTick />}
              axisLine={{ stroke: axisLineStroke }}
              tickLine={false}
              interval={0}
              height={34}
            />

            <YAxis
              tick={{ fontSize: 10, fill: yTickColor }}
              tickFormatter={(v) => `${v}h`}
              axisLine={false}
              tickLine={false}
              width={40}
              domain={[0, (dataMax: number) => Math.max(10, Math.ceil(dataMax + 1))]}
            />

            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: cursorFill, radius: 6 }}
            />

            {/* Stacked Bars with vertical gradients & sleek rounded edges */}
            {activeKeys.map((key) => (
              <Bar
                key={key}
                dataKey={key}
                name={TYPE_LABELS[key] || key}
                stackId="a"
                fill={`url(#barGrad-${key})`}
                maxBarSize={26}
                radius={[5, 5, 2, 2]}
              />
            ))}

            {/* Clean Target Trend Line */}
            <Line
              type="monotone"
              dataKey="target"
              name="Obiettivo"
              stroke={targetColor}
              strokeWidth={2}
              strokeOpacity={0.78}
              strokeDasharray="5 4"
              dot={{
                r: 2.5,
                fill: targetDotFill,
                stroke: targetColor,
                strokeWidth: 1.5,
              }}
              activeDot={{
                r: 4.5,
                fill: targetColor,
                stroke: targetDotFill,
                strokeWidth: 1.5,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Compact, Modern Color Legend for Every Activity Type */}
      <div className="mt-2 pt-2.5 border-t border-slate-200/90 dark:border-indigo-200/[0.08] flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
        {legendKeys.map((key) => {
          const hrs = weeklyTotals[key] || 0;
          const isActive = hrs > 0;
          return (
            <div
              key={key}
              className={`flex items-center gap-1.5 text-[10px] sm:text-[11px] transition-opacity ${
                isActive
                  ? 'opacity-100 text-slate-800 dark:text-slate-200 font-semibold'
                  : 'opacity-65 text-slate-500 dark:text-slate-400 font-medium'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                style={{ backgroundColor: TYPE_COLORS[key] }}
              />
              <span>{TYPE_LABELS[key]}</span>
              {isActive && (
                <span className="tabular-nums text-[10px] text-slate-500 dark:text-slate-400">
                  {hrs}h
                </span>
              )}
            </div>
          );
        })}

        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-600 dark:text-slate-300 font-medium">
          <span className="w-3.5 border-t-2 border-dashed border-slate-500 dark:border-slate-200/80 inline-block" />
          <span>Obiettivo</span>
        </div>
      </div>
    </div>
  );
};

export default WorkChart;
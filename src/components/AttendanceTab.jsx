import { useMemo, useState } from 'react';
import { generateDates, formatDate, getMonthKey, getMonthLabel } from '../utils/dateUtils';
import { countPresent } from '../utils/statistics';
import PasteAttendance from './PasteAttendance';
import { useLang } from '../i18n';

export default function AttendanceTab({ students, attendance, updateAttendance, updateBoth }) {
  const { t, lang } = useLang();
  const dates = useMemo(() => generateDates(), []);
  const [activeMonth, setActiveMonth] = useState('');

  const monthOptions = useMemo(() => {
    const seen = new Set();
    return dates.reduce((acc, date) => {
      const mk = getMonthKey(date);
      if (!seen.has(mk)) {
        seen.add(mk);
        acc.push({ monthKey: mk, label: getMonthLabel(mk, lang) });
      }
      return acc;
    }, []);
  }, [dates, lang]);

  const visibleDates = useMemo(() =>
    activeMonth ? dates.filter(d => getMonthKey(d) === activeMonth) : dates,
    [dates, activeMonth]
  );

  const toggleAttendance = (date, student) => {
    const newAtt = { ...attendance };
    if (!newAtt[date]) newAtt[date] = {};
    else newAtt[date] = { ...newAtt[date] };
    const current = newAtt[date][student];
    newAtt[date][student] = current === 1 ? 0 : 1;
    updateAttendance(newAtt);
  };

  // One tab stop for the whole grid; arrow keys, Home and End move inside it.
  const [cursor, setCursor] = useState({ row: 0, col: 0 });
  const row = Math.min(cursor.row, Math.max(0, visibleDates.length - 1));
  const col = Math.min(cursor.col, Math.max(0, students.length - 1));

  const onGridKeyDown = (e) => {
    const cell = e.target.closest('[data-cell]');
    if (!cell) return;
    let [r, c] = cell.dataset.cell.split(':').map(Number);
    if (e.key === 'ArrowRight') c += 1;
    else if (e.key === 'ArrowLeft') c -= 1;
    else if (e.key === 'ArrowDown') r += 1;
    else if (e.key === 'ArrowUp') r -= 1;
    else if (e.key === 'Home') c = 0;
    else if (e.key === 'End') c = students.length - 1;
    else return;
    e.preventDefault();
    r = Math.max(0, Math.min(r, visibleDates.length - 1));
    c = Math.max(0, Math.min(c, students.length - 1));
    setCursor({ row: r, col: c });
    e.currentTarget.querySelector(`[data-cell="${r}:${c}"]`)?.focus();
  };

  const statusLabel = (value) =>
    t(value === 1 ? 'att.statusPresent' : value === 0 ? 'att.statusAbsent' : 'att.statusNone');

  const getCellClass = (value) => {
    if (value === 1) return 'cell-present';
    if (value === 0) return 'cell-absent';
    return 'cell-empty';
  };

  return (
    <div>
      <PasteAttendance
        students={students}
        attendance={attendance}
        updateBoth={updateBoth}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 no-print">
        <p className="text-sm text-gidim">
          {t('att.clickHint')} {t('att.keyHint')}
        </p>
        <div className="flex gap-2 items-center">
          <select
            aria-label={t('att.month')}
            value={activeMonth}
            onChange={e => setActiveMonth(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm bg-sumi3 border border-line2 text-gi focus:border-hinomaru focus:outline-none"
          >
            <option value="">{t('att.allMonths')}</option>
            {monthOptions.map(m => (
              <option key={m.monthKey} value={m.monthKey}>{m.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-auto max-h-[75vh] border border-line rounded-lg shadow-sm">
        <table role="grid" aria-label={t('nav.attendance')} onKeyDown={onGridKeyDown} className="min-w-full text-sm">
          <thead>
            <tr className="bg-sumi3 text-gidim">
              <th scope="col" className="px-3 py-2 text-left font-serif sticky left-0 top-0 bg-sumi3 z-30">{t('att.date')}</th>
              <th scope="col" className="px-3 py-2 text-center font-bold font-serif sticky top-0 bg-sumi3 z-20 whitespace-nowrap">{t('att.total')}</th>
              {students.map(s => (
                <th key={s} scope="col" className="px-3 py-2 text-center whitespace-nowrap sticky top-0 bg-sumi3 z-20">{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleDates.map((date, i) => {
              const dayData = attendance[date] || {};
              const total = countPresent(date, attendance);
              const hasData = Object.keys(dayData).length > 0;
              return (
                <tr
                  key={date}
                  className={`border-b border-line ${i % 2 === 0 ? 'bg-sumi2' : 'bg-sumi'}`}
                >
                  <th scope="row" className="px-3 py-2 font-medium text-left text-gi whitespace-nowrap sticky left-0 bg-inherit z-10">
                    {formatDate(date, lang)}
                  </th>
                  <td className="px-3 py-2 text-center font-bold text-gi">
                    {hasData ? total : ''}
                  </td>
                  {students.map((student, j) => {
                    const val = dayData[student];
                    return (
                      <td
                        key={student}
                        className={`p-0 h-px text-center select-none ${getCellClass(val)}`}
                      >
                        <button
                          type="button"
                          data-cell={`${i}:${j}`}
                          tabIndex={i === row && j === col ? 0 : -1}
                          aria-label={`${student}, ${formatDate(date, lang)}: ${statusLabel(val)}`}
                          onFocus={() => setCursor({ row: i, col: j })}
                          onClick={() => toggleAttendance(date, student)}
                          className="block w-full h-full min-h-[36px] px-3 py-2"
                        >
                          {val === 1 ? '1' : val === 0 ? '0' : ''}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

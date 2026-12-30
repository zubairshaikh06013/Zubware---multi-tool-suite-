import { AgeDateInput } from './AgeDateInput';
import { compareAgeDates } from '../../../lib/ageComparison';
import React, { useState } from 'react';
import { calendarAge, calendarAnniversary, calendarDay, parseCalendarDate } from '../../../lib/calendarAge';
import { 
  Calendar, 
  Clock, 
  Gift, 
  Sparkles, 
  Copy, 
  Check, 
  Heart, 
  Moon, 
  Compass, 
  Activity,
  RotateCcw
} from 'lucide-react';

interface AgeCalculatorToolProps {
  onShowToast: (message: string) => void;
}

const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

function readCutoff() {
  if (typeof window === 'undefined') return '';
  const date = new URLSearchParams(window.location.hash.slice(1)).get('cutoff') || '';
  return parseCalendarDate(date) ? date : '';
}

export const AgeCalculatorTool: React.FC<AgeCalculatorToolProps> = ({ onShowToast }) => {
  const [dob, setDob] = useState<string>('');
  const [targetDate, setTargetDate] = useState<string>(() => readCutoff() || getTodayString());
  const [comparisonDates, setComparisonDates] = useState<string[]>(['', '', '']);
  const comparisons = compareAgeDates(dob, comparisonDates);
  const [copied, setCopied] = useState<boolean>(false);

  const calculateAge = () => {
    const birth = parseCalendarDate(dob);
    const target = parseCalendarDate(targetDate);

    if (!birth || !target || isNaN(birth.getTime()) || isNaN(target.getTime()) || birth > target) {
      return null;
    }

    const age = calendarAge(birth, target);
    if (!age) return null;
    const { years, months, days, totalDays } = age;

    const totalWeeks = Math.floor(totalDays / 7);
    const totalMonths = years * 12 + months;
    const totalHours = totalDays * 24;
    const totalMinutes = totalHours * 60;
    const totalSeconds = totalMinutes * 60;

    // Day of birth
    const birthDayOfWeek = birth.toLocaleDateString('en-US', { weekday: 'long' });

    // Next Birthday
    let nextBday = calendarAnniversary(birth, target.getFullYear());
    if (nextBday < target) {
      nextBday = calendarAnniversary(birth, target.getFullYear() + 1);
    }
    const daysToNextBday = calendarDay(nextBday) - calendarDay(target);
    const nextBdayDayOfWeek = nextBday.toLocaleDateString('en-US', { weekday: 'long' });

    // Western Zodiac
    const getZodiac = (month: number, day: number) => {
      // month is 0-indexed
      const dates = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
      const signs = ['Capricorn', 'Aquarius', 'Pisces', 'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn'];
      const elements = ['Earth', 'Air', 'Water', 'Fire', 'Earth', 'Air', 'Water', 'Fire', 'Earth', 'Air', 'Water', 'Fire', 'Earth'];
      const birthstones = ['Garnet', 'Amethyst', 'Aquamarine', 'Diamond', 'Emerald', 'Pearl', 'Ruby', 'Peridot', 'Sapphire', 'Opal', 'Topaz', 'Turquoise'];

      const signIdx = day < dates[month] ? month : (month + 1) % 12;
      return {
        sign: signs[signIdx],
        element: elements[signIdx],
        stone: birthstones[month]
      };
    };

    const zodiacInfo = getZodiac(birth.getMonth(), birth.getDate());

    // Chinese Zodiac
    const chineseZodiacAnimals = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
    const birthYear = birth.getFullYear();
    const chineseAnimal = chineseZodiacAnimals[((birthYear - 4) % 12 + 12) % 12];

    // Estimated life stats
    const estimatedHeartbeats = Math.floor(totalDays * 24 * 60 * 80); // 80 bpm
    const estimatedBreaths = Math.floor(totalDays * 24 * 60 * 16); // 16 bpm
    const estimatedSleepHours = Math.floor(totalDays * 8);

    return {
      years,
      months,
      days,
      totalMonths,
      totalWeeks,
      totalDays,
      totalHours,
      totalMinutes,
      totalSeconds,
      birthDayOfWeek,
      daysToNextBday,
      nextBdayDayOfWeek,
      nextBirthdayDate: nextBday.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }),
      zodiacInfo,
      chineseAnimal,
      estimatedHeartbeats,
      estimatedBreaths,
      estimatedSleepHours
    };
  };

  const result = calculateAge();
  const today = getTodayString();
  const referenceLabel = parseCalendarDate(targetDate)?.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  const dateError = dob && !result ? 'Enter valid dates. The reference date must be on or after your date of birth.' : '';
  const setReference = (value: string) => { setTargetDate(value); setCopied(false); };
  const cutoffYear = /^[0-9]{4}$/.test(targetDate.split('-')[0]) && !targetDate.startsWith('0000')
    ? targetDate.slice(0, 4) : today.slice(0, 4);
  const nextYear = Number(today.slice(0, 4)) + 1;
  const cutoffLink = parseCalendarDate(targetDate)
    ? 'https://www.zubware.com/age-calculator#cutoff=' + targetDate : '';
  React.useEffect(() => {
    const onHashChange = () => {
      const date = readCutoff();
      if (date) { setTargetDate(date); setCopied(false); }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const loadExample = () => {
    setDob('1997-05-13');
    setReference('2026-12-31');
    setComparisonDates(['2026-05-12', '2026-05-13', '2026-12-31']);
    onShowToast('Example loaded: 13 May 1997 to 31 December 2026');
  };

  const loadLeapExample = () => {
    setDob('2004-02-29'); setReference('2026-03-01');
    setComparisonDates(['2026-02-27','2026-02-28','2026-03-01']);
    onShowToast('Leap-day example loaded');
  };
  const copyAgeSummary = async () => {
    if (!result) return;
    const comparisonText = comparisons.filter(row => row.age).map(row => `Age on ${row.date}: ${row.age!.years} years, ${row.age!.months} months, ${row.age!.days} days; completed years: ${row.age!.years}`).join(' | ');
    const text = `Date of birth: ${dob} | Age at date: ${targetDate} | Calendar age: ${result.years} years, ${result.months} months, ${result.days} days | Total elapsed days: ${result.totalDays} | Born on a ${result.birthDayOfWeek} | Birthday on or after reference date: ${result.nextBirthdayDate} (${result.daysToNextBday} days away)${comparisonText ? ` | Date comparisons: ${comparisonText}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onShowToast('Copied age summary to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      onShowToast('Could not copy. Please select and copy the displayed age.');
    }
  };

  return (
    <div className="p-4 sm:p-8 space-y-6">
      {/* Title Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            Age Calculator on Any Date
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Enter your date of birth, then choose today or the cutoff date on your form. Your age updates in years, months and days.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDob('');
              setComparisonDates(['', '', '']);
              setTargetDate(getTodayString());
              setCopied(false);
              onShowToast('Dates cleared; reference date set to today');
            }}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
            title="Reset to default dates"
            aria-label="Reset dates"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          {result && (
            <button
              onClick={copyAgeSummary}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Copy Age Card</span>
            </button>
          )}
        </div>
      </div>

      {/* Date Pickers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card p-5 rounded-3xl space-y-2">
          <label htmlFor="age-birth-date-day" className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-indigo-500" />
            <span>Date of Birth</span>
          </label>
          <AgeDateInput id="age-birth-date" label="Date of birth" value={dob} invalid={Boolean(dateError)} onChange={value => { setDob(value); setCopied(false); }} />
        </div>

        <div className="glass-card p-5 rounded-3xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="age-reference-date-day" className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span>Age at date</span>
            </label>
            <button
              type="button"
              onClick={() => { setTargetDate(getTodayString()); setCopied(false); }}
              className="min-h-11 px-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Set to Today
            </button>
          </div>
          <AgeDateInput id="age-reference-date" label="Age at date" value={targetDate} invalid={Boolean(dateError)} onChange={value => { setTargetDate(value); setCopied(false); }} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Reference date shortcuts">
        {[
          { label: '1 Jan ' + cutoffYear, value: cutoffYear + '-01-01' },
          { label: '1 Jul ' + cutoffYear, value: cutoffYear + '-07-01' },
          { label: '31 Dec ' + cutoffYear, value: cutoffYear + '-12-31' },
          ...(String(nextYear) !== cutoffYear && nextYear <= 9999 ? [{ label: '1 Jan ' + nextYear, value: String(nextYear).padStart(4, '0') + '-01-01' }] : []),
        ].map(preset => (
          <button key={preset.label} type="button" aria-pressed={targetDate === preset.value}
            onClick={() => setReference(preset.value)}
            className="min-h-11 px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-sm font-semibold text-indigo-700 dark:text-indigo-300 aria-pressed:bg-indigo-100 dark:aria-pressed:bg-indigo-950">
            {preset.label}
          </button>
        ))}
        <button type="button" onClick={loadExample} className="min-h-11 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Try an example
        </button>
        <button type="button" className="min-h-11 px-3 rounded-xl border text-sm font-semibold" onClick={loadLeapExample}>Try leap-day example</button>
      </div>
      {cutoffLink && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <button type="button" className="min-h-11 rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(cutoffLink);
                onShowToast('Cutoff link copied for ' + referenceLabel);
              } catch {
                window.prompt('Copy the cutoff link', cutoffLink);
              }
            }}>
            Copy cutoff link
          </button>
          <span>Shares {referenceLabel} only. Your date of birth stays out of the link.</span>
        </div>
      )}
      <p id="age-result-status" role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {dateError || (result ? `Age on ${referenceLabel}: ${result.years} years, ${result.months} months, ${result.days} days.` : 'Enter your date of birth. Results update automatically.')}
      </p>
      <p id="age-date-help" className="text-xs text-slate-600 dark:text-slate-400">
        Select day and month, then type a four-digit year (for example, 1997). Invalid dates such as 31 February are rejected, not changed silently. Results update automatically when both dates are valid. Choose any past or future reference date on or after birth. Month-end dates use the last valid day of the destination month. A February 29 birthday uses February 28 in non-leap years here. Official eligibility rules may differ.
      </p>
      {result ? (
        <div className="space-y-6">
          {/* Main Hero Age Display */}
          <div className="glass-card p-6 sm:p-8 rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-50/30 to-purple-50/20 dark:from-slate-900/60 dark:to-indigo-950/20 space-y-4">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
              {targetDate === today ? 'Your age today' : `Your age on ${referenceLabel}`}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[{ label: 'Years', value: result.years }, { label: 'Months', value: result.months }, { label: 'Days', value: result.days }].map(unit => (
                <div key={unit.label} className="rounded-2xl bg-white/70 dark:bg-slate-950/50 p-2 sm:p-4 text-center">
                  <p className="text-2xl sm:text-4xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">{unit.value}</p>
                  <p className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">{unit.label}</p>
                </div>
              ))}
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200">
              <strong>Completed age: {result.years} years.</strong> If a form asks for completed years only, use this number for the selected reference date.
            </p>
            <div className="border-t border-indigo-200/60 dark:border-indigo-900/60 pt-4 space-y-1">
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">How many days old am I?</h3>
              <p className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 break-words">
                {result.totalDays.toLocaleString()} days old
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                From <time dateTime={dob}>{dob}</time> to <time dateTime={targetDate}>{targetDate}</time> (YYYY-MM-DD). The birth date is day zero; leap days are included.
              </p>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              You were born on a <span className="font-bold text-slate-900 dark:text-white">{result.birthDayOfWeek}</span>.
            </p>
          </div>

      <section className="glass-card p-5 sm:p-6 rounded-3xl border border-indigo-200 dark:border-indigo-900 space-y-4" aria-labelledby="age-comparison-title">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h3 id="age-comparison-title" className="text-lg font-bold text-slate-900 dark:text-white">Compare age on three dates</h3>
          <button type="button" onClick={() => { setComparisonDates(['', '', '']); setCopied(false); }} className="min-h-11 px-3 text-sm font-bold text-indigo-600 dark:text-indigo-400">Clear comparison dates</button>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">Use one date of birth with up to three reference or cutoff dates. Enter dates from your own form; these comparisons calculate age, not eligibility.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {comparisons.map((row, index) => <div key={index} className="space-y-2">
            <label htmlFor={`age-compare-${index}`} className="block text-sm font-bold text-slate-700 dark:text-slate-200">Compare date {index + 1}</label>
            <input id={`age-compare-${index}`} type="date" min="0001-01-01" max="9999-12-31" value={row.date} aria-invalid={Boolean(row.error)} aria-describedby={row.error ? `age-compare-error-${index}` : undefined} onChange={e => { const nextValue = e.currentTarget.value; setComparisonDates(values => values.map((value, i) => i === index ? nextValue : value)); setCopied(false); }} className="w-full px-3 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
            {row.error && <p id={`age-compare-error-${index}`} role="alert" className="text-xs text-rose-600 dark:text-rose-400">{row.error}</p>}
          </div>)}
        </div>
        {comparisons.some(row => row.age) && <div className="overflow-x-auto"><table className="w-full text-sm text-left">
          <caption className="text-left py-2 text-slate-600 dark:text-slate-300">Age comparison for date of birth {dob} (YYYY-MM-DD)</caption>
          <thead><tr className="border-b border-slate-200 dark:border-slate-700"><th scope="col" className="p-2">Reference date</th><th scope="col" className="p-2">Calendar age</th><th scope="col" className="p-2">Completed years</th></tr></thead>
          <tbody>{comparisons.filter(row => row.age).map((row,index) => <tr key={index} className="border-b border-slate-100 dark:border-slate-800"><th scope="row" className="p-2 font-semibold"><time dateTime={row.date}>{row.date}</time></th><td className="p-2">{row.age!.years} years, {row.age!.months} months, {row.age!.days} days</td><td className="p-2 font-bold">{row.age!.years}</td></tr>)}</tbody>
        </table></div>}
        <p className="text-xs text-slate-500">Completed years are not rounded up. The same month-end and February 29 convention applies to all rows. <a className="underline text-indigo-600 dark:text-indigo-400" href="/blog/calculate-age-on-cutoff-date">Read the age on cutoff date guide</a>.</p>
      </section>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Months and weeks below are completed units, with the remaining days shown separately. Hours, minutes and seconds use 24 hours per calendar day; they do not account for your birth time or daylight-saving clock changes.
          </p>

          {/* Quick Metrics Breakdown Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Completed Months</span>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                {result.totalMonths.toLocaleString()}
              </div>
              <p className="text-xs text-slate-500">and {result.days} days</p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Completed Weeks</span>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                {result.totalWeeks.toLocaleString()}
              </div>
              <p className="text-xs text-slate-500">and {result.totalDays % 7} days</p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Days</span>
              <div className="text-lg font-black text-indigo-600 dark:text-indigo-400 font-mono">
                {result.totalDays.toLocaleString()}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Hours</span>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                {result.totalHours.toLocaleString()}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Minutes</span>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono break-all">
                {result.totalMinutes.toLocaleString()}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Seconds</span>
              <div className="text-lg font-black text-slate-900 dark:text-white font-mono break-all">
                {result.totalSeconds.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Next Birthday & Astrology Highlights */}
          <div>
            {/* Birthday Countdown */}
            <div className="glass-card p-6 rounded-3xl space-y-3 flex items-center justify-between border border-pink-500/20 bg-pink-50/20 dark:bg-slate-900/60">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Gift className="w-5 h-5 text-pink-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    Birthday Countdown from Reference Date
                  </span>
                </div>
                <div className="text-2xl font-black text-pink-600 dark:text-pink-400 font-mono">
                  {result.daysToNextBday === 0 ? 'Birthday on this date!' : `${result.daysToNextBday} days away`}
                </div>
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{result.nextBirthdayDate}</span> ({result.nextBdayDayOfWeek})
                </p>
              </div>
            </div>

          </div>
          <details className="rounded-3xl border border-slate-200 dark:border-slate-800 p-5">
            <summary className="cursor-pointer min-h-11 text-sm font-bold text-slate-800 dark:text-slate-200">Optional extras: zodiac, birthstone and fun estimates</summary>
            <p className="text-xs text-slate-500 mb-4">For entertainment only. Life statistics are rough estimates over the selected date range, not measurements. The Chinese zodiac below uses the calendar year and does not adjust for Lunar New Year.</p>
            {/* Zodiac & Astrological Signs */}
            <div className="glass-card p-6 rounded-3xl space-y-2 border border-indigo-500/20 bg-indigo-50/20 dark:bg-slate-900/60">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Zodiac & Birthstone
                </span>
              </div>
              <div className="flex flex-wrap gap-4 items-center justify-between pt-1 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Sun Sign</span>
                  <span className="font-black text-base text-slate-900 dark:text-white">
                    {result.zodiacInfo.sign} ({result.zodiacInfo.element})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Chinese Zodiac</span>
                  <span className="font-black text-base text-slate-900 dark:text-white">
                    Year of the {result.chineseAnimal}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Birthstone</span>
                  <span className="font-black text-base text-indigo-600 dark:text-indigo-400">
                    {result.zodiacInfo.stone}
                  </span>
                </div>
              </div>
            </div>

          {/* Biological / Fun Stats */}
          <div className="glass-card p-6 rounded-3xl space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-500" />
              <span>Biological Journey Since Birth</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-rose-500 font-bold">
                  <Heart className="w-4 h-4" />
                  <span>Estimated Heartbeats</span>
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
                  ~{(result.estimatedHeartbeats / 1000000).toFixed(1)} Million
                </div>
                <p className="text-[10px] text-slate-400">Based on resting ~80 beats/min</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-cyan-500 font-bold">
                  <Compass className="w-4 h-4" />
                  <span>Estimated Breaths</span>
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
                  ~{(result.estimatedBreaths / 1000000).toFixed(1)} Million
                </div>
                <p className="text-[10px] text-slate-400">Based on ~16 breaths/min</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex items-center gap-1.5 text-indigo-500 font-bold">
                  <Moon className="w-4 h-4" />
                  <span>Time Spent Sleeping</span>
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
                  ~{Math.round(result.estimatedSleepHours / 24).toLocaleString()} Days
                </div>
                <p className="text-[10px] text-slate-400">Approx. 1/3 of your entire life</p>
              </div>
            </div>
          </div>
          </details>
        </div>
      ) : !dob ? (
        <div role="status" className="p-8 text-center text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-slate-800">
          Select your date of birth above to see your age in years, months, days, and total days old.
        </div>
      ) : (
        <div role="alert" className="p-8 text-center text-xs text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/20 rounded-3xl border border-rose-200 dark:border-rose-900">
          Enter valid dates. The reference date must be on or after your date of birth.
        </div>
      )}
    </div>
  );
};

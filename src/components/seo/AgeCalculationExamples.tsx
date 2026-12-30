import React from 'react';

/** Shared by the interactive page and its build-time HTML. Fixed dates never imply today's age. */
export const AGE_EXAMPLES = [
  { birth: '2000-01-01', target: '2025-01-01', age: '25 years, 0 months, 0 days', days: 9132 },
  { birth: '1995-05-15', target: '2024-10-20', age: '29 years, 5 months, 5 days', days: 10751 },
  { birth: '2004-02-29', target: '2024-03-01', age: '20 years, 0 months, 1 day', days: 7306 },
  { birth: '2000-01-31', target: '2026-03-01', age: '26 years, 1 month, 1 day', days: 9526 },
];

export function AgeCalculationExamples() {
  return (
    <section className="glass-card p-6 sm:p-8 rounded-3xl space-y-4 border border-indigo-200/60 dark:border-indigo-900/60">
      <h2 className="text-lg font-bold">Age Calculator from Date of Birth: Age as on Today or Any Date</h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">Use this free age calculator with DOB to find out your age today, or calculate your age till a date you choose. Enter your full date of birth, then set Age at Date to today, a past milestone or a future cutoff. The result separates completed years, months and days from total elapsed days and weeks.</p>
      <h3 className="text-lg font-bold">How do I share a cutoff date with other applicants?</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Set the year under Age at date, then choose 1 January, 1 July or 31 December, or enter any date from the application notice. Choose Copy cutoff link. For example, <a className="underline text-indigo-600 dark:text-indigo-400" href="/age-calculator#cutoff=2027-07-01">calculate age on 1 July 2027</a> opens with that date selected. Each person enters their own date of birth. The link contains only the cutoff date.</p>
      <h3 className="text-lg font-bold">Age as on 1 January, 1 July or 31 December 2027</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">For a date of birth of 13 May 1997, the age on <a className="underline text-indigo-600 dark:text-indigo-400" href="/age-calculator#cutoff=2027-01-01">1 January 2027</a> is 29 years, 7 months and 19 days. On <a className="underline text-indigo-600 dark:text-indigo-400" href="/age-calculator#cutoff=2027-07-01">1 July 2027</a> it is 30 years, 1 month and 18 days; on <a className="underline text-indigo-600 dark:text-indigo-400" href="/age-calculator#cutoff=2027-12-31">31 December 2027</a> it is 30 years, 7 months and 18 days. Open a date and enter your own birth date to calculate your result. These are examples, not official application deadlines.</p>
      <h3 className="text-lg font-bold">Compare age on three reference dates</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Enter your DOB once, then use Compare age on three dates to check up to three reference dates side by side. For DOB 1997-05-13, the age on 2026-05-12 is 28 years, 11 months and 29 days; on 2026-05-13 it becomes 29 years, 0 months and 0 days. On 2026-12-31 it is 29 years, 7 months and 18 days. Completed years are 28, 29 and 29, without rounding up. Try an example loads these dates.</p>
      <p className="text-sm text-slate-600 dark:text-slate-300">Copy Age Card includes valid comparison rows. Empty or invalid rows are omitted. Dates before birth are flagged. Try leap-day example loads February 29, 2004 and compares February 27, February 28, and March 1, 2026. Under this calculator’s February 28 convention, the completed years are 21, 22, and 22. For form examples and date-entry tips, read the <a className="underline text-indigo-600 dark:text-indigo-400" href="/blog/calculate-age-on-cutoff-date">age on cutoff date guide</a>. Comparison dates are entered by you; they are not official exam presets or eligibility decisions.</p>
      <h3 className="text-lg font-bold">Entering your date of birth in India</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">If your document shows DD/MM/YYYY, 13/05/1997 means 13 May 1997. The date picker follows your browser or device format, so check its day, month and year labels before entering a date. For an age as on a particular date, enter that date in Age at Date; Set to Today uses your device's current date. The examples below use YYYY-MM-DD to avoid confusing the day and month.</p>
      <h3 className="text-lg font-bold">Age calculator formula: completed years, not just year subtraction</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">For completed years, subtract your birth year from the reference year, then subtract one if your birthday has not yet occurred by the reference date. For example, someone born on May 13, 1997 is 28 on May 12, 2026 and turns 29 on May 13, 2026. For months and days, use calendar anniversaries rather than assuming every month has 30 days. The month-end and February 29 conventions used here are explained below.</p>
      <h3 className="text-lg font-bold">Age completed in years as on 31st December</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Choose December 31 of the required year in Age at Date, then read the completed years in the result. For a birth date of May 13, 1997 and a reference date of December 31, 2026, the result is 29 years, 7 months and 18 days: enter 29 if a form asks for completed years only. A reference date is not always today; use the date stated on the form.</p>
      <h3 className="text-lg font-bold">What does age as on 1st January of the current year mean?</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">It means your age on January 1 of the stated year, even if you fill in the form later. Set Age at Date to that January 1. For a birth date of May 13, 1997, the age on January 1, 2026 is 28 years, 7 months and 19 days, or 28 completed years. Do not use today's age when the form specifies a different reference date.</p>
      <h3 className="text-lg font-bold">How old are you if born in 2007?</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">A person born in 2007 turns 19 during 2026. Before their birthday in 2026 they are 18; on and after it they are 19. The birth year alone cannot tell you which applies. Enter the full birth date and the date you want to check for a precise calendar-age breakdown.</p>
      <h3 className="text-lg font-bold">Age calculator by year: born in 1992 or 2002?</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Someone born in 1992 turns 34 during 2026, but is still 33 before their birthday. Someone born in 2002 turns 24 during 2026 and is 23 before their birthday. A birth year alone cannot give an exact age in months and days. Enter the full date of birth and reference date for that breakdown.</p>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">Days and Weeks Old Calculator by Date of Birth</h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">To find how many days old you are, enter your date of birth and select Set to Today in the calculator. For your age on a past or future date, change the reference date. The result shows total elapsed calendar days alongside your age in years, months, and days.</p>
      <p className="text-sm text-slate-600 dark:text-slate-300">Your birth date counts as day zero and the following date as day one. Leap days count automatically. For example, February 28 to March 1 is 2 days in 2024, but 1 day in 2025. This is a date-only count, not an exact elapsed-time measurement from your birth hour.</p>
      <h3 className="text-lg font-bold text-slate-900 dark:text-white">Age on a Specific Date: Worked Examples</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Enter both the date of birth and reference date shown below to reproduce each result. Dates use YYYY-MM-DD. These fixed examples are not ages as of today.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {AGE_EXAMPLES.map(example => (
          <div key={example.birth} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-sm space-y-2">
            <p><strong>Date of birth:</strong> <time dateTime={example.birth}>{example.birth}</time></p>
            <p><strong>Reference date:</strong> <time dateTime={example.target}>{example.target}</time></p>
            <p><strong>Age:</strong> {example.age}</p>
            <p><strong>Total elapsed days:</strong> {example.days}</p>
          </div>
        ))}
      </div>
      <h3 className="text-lg font-bold">How month-end and leap-day ages are calculated</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">The calculator counts completed calendar months, then the days since that monthly anniversary. If the birth day does not exist in the destination month, it uses that month's last day. For example, January 31 to February 28 is one month in a non-leap year; January 31 to March 1 is one month and one day. February 29 birthdays use February 28 in non-leap years in this calculator.</p>
      <h3 className="text-lg font-bold">How old will I be on an exam or job application cutoff date?</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Use the date of birth printed on your official documents and enter the cutoff date specified in the exam, recruitment, or application notice as the reference date. For example, someone born on January 1, 2000 is 25 years old on January 1, 2025. The result is a calendar-age calculation, not a decision about eligibility: an authority may use different age limits, inclusive dates, or category-based relaxations.</p>
      <h3 className="text-lg font-bold">What if my birthday is February 29?</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">This tool treats February 28 as the anniversary of a February 29 birth date in non-leap years. Other systems may use March 1, particularly for legal or administrative purposes. Check the applicable official rule before relying on a result for an application.</p>
            <h3 className="text-lg font-bold">Age in days versus age in years</h3>
      <p className="text-sm text-slate-600 dark:text-slate-300">Total elapsed days counts calendar days between the two dates, with the birth date itself at zero. Do not divide this number by 365 to obtain an exact calendar age: leap years and unequal month lengths change the result. For an application cutoff, choose the stated reference date and follow the organisation's own eligibility rules.</p>
    </section>
  );
}

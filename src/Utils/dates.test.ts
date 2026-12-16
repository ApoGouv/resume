import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dateDifferenceInMonths,
  dateFormatOptions,
  getDateFormatIntl,
  replacePlaceholderWithYearDifference,
  toIsoDateString,
} from '@/Utils/dates';

// These tests protect the time-zone fixes for date formatting.
//
// JavaScript reads a date-only text such as "2017-11" as midnight UTC. Without the fix,
// a visitor west of UTC (for example in New York) would see the previous month.
//
// To pretend the visitor's computer is in another time zone, we set the TZ environment
// variable with Vitest's `vi.stubEnv`. Node.js applies a TZ change immediately.
// `vi.unstubAllEnvs()` puts the original value back after every test.

describe('getDateFormatIntl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['Europe/Athens', 'UTC', 'America/New_York'])(
    'shows "Nov 2017" for "2017-11" when the visitor is in %s',
    (timeZone) => {
      // Arrange
      vi.stubEnv('TZ', timeZone);

      // Act
      const result = getDateFormatIntl(
        '2017-11',
        dateFormatOptions.monthYear,
        'en-US'
      );

      // Assert
      expect(result).toBe('Nov 2017');
    }
  );

  it('shows the Greek month "Ιαν 2016" for "2016-01" in New York', () => {
    vi.stubEnv('TZ', 'America/New_York');

    const result = getDateFormatIntl(
      '2016-01',
      dateFormatOptions.monthYear,
      'el-GR'
    );

    expect(result).toBe('Ιαν 2016');
  });

  it('keeps a year-only value "2016" in 2016 in New York', () => {
    vi.stubEnv('TZ', 'America/New_York');

    const result = getDateFormatIntl('2016', dateFormatOptions.year, 'en-US');

    expect(result).toBe('2016');
  });

  it('keeps the full date "2019-01-01" on 1 January 2019 in New York', () => {
    vi.stubEnv('TZ', 'America/New_York');

    const result = getDateFormatIntl(
      '2019-01-01',
      dateFormatOptions.dayMonthYear,
      'en-US'
    );

    expect(result).toBe('Jan 01, 2019');
  });

  it('formats a Date object in the visitor’s local time', () => {
    // Arrange: 31 December 2026 at 23:30 on a computer in New York.
    // In UTC this moment is already 1 January 2027, so formatting it in UTC
    // by mistake would show the wrong year.
    vi.stubEnv('TZ', 'America/New_York');
    const lateOnNewYearsEve = new Date(2026, 11, 31, 23, 30); // months count from 0: 11 = December

    // Act
    const result = getDateFormatIntl(
      lateOnNewYearsEve,
      dateFormatOptions.year,
      'en-US'
    );

    // Assert
    expect(result).toBe('2026');
  });

  it('returns "Invalid Date" for text that is not a date', () => {
    const result = getDateFormatIntl(
      'not a date',
      dateFormatOptions.monthYear,
      'en-US'
    );

    expect(result).toBe('Invalid Date');
  });
});

describe('replacePlaceholderWithYearDifference', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // The résumé's experience starts on "2017-08-01". Both dates are date-only texts,
  // so the result must be the same in every time zone (a server and a visitor may be
  // in different ones).
  it.each(['Europe/Athens', 'UTC', 'America/New_York'])(
    'counts 8 years on "2026-07-31" and 9 years on "2026-08-01" when the computer is in %s',
    (timeZone) => {
      // Arrange
      vi.stubEnv('TZ', timeZone);
      const text = '{{__YEARS_OF_EXPERIENCE__}} years';

      // Act
      const dayBefore = replacePlaceholderWithYearDifference(text, '2017-08-01', '2026-07-31');
      const anniversary = replacePlaceholderWithYearDifference(text, '2017-08-01', '2026-08-01');

      // Assert
      expect(dayBefore).toBe('8 years');
      expect(anniversary).toBe('9 years');
    }
  );
});

describe('dateDifferenceInMonths', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses the local calendar for Date objects', () => {
    // Arrange: 31 Dec 2025 and 1 Jan 2026, both local dates on a computer in New York.
    // In UTC both moments fall in January 2026, so reading them in UTC by mistake would give 0.
    vi.stubEnv('TZ', 'America/New_York');
    const newYearsEve = new Date(2025, 11, 31, 20, 0); // months count from 0: 11 = December
    const newYearsDay = new Date(2026, 0, 1, 20, 0);

    // Act
    const result = dateDifferenceInMonths(newYearsEve, newYearsDay);

    // Assert
    expect(result).toBe(1);
  });
});

describe('toIsoDateString', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns the local calendar date', () => {
    // Arrange: 31 December 2026 at 23:30 in New York (already 1 January 2027 in UTC)
    vi.stubEnv('TZ', 'America/New_York');
    const lateOnNewYearsEve = new Date(2026, 11, 31, 23, 30);

    // Act
    const result = toIsoDateString(lateOnNewYearsEve);

    // Assert
    expect(result).toBe('2026-12-31');
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { dateFormatOptions, getDateFormatIntl } from '@/Utils/dates';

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

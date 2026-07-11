import { FlightsService } from './flights.service';

describe('FlightsService CSV mapping', () => {
  const service = new FlightsService({} as never, {} as never);

  it('maps DJI-style CSV rows', () => {
    const mapped = (service as any).mapCsvRow(
      {
        'Date/Time': '2024-06-01T12:00:00Z',
        'Total Time(s)': '600',
        'Distance(m)': '1500',
        'Max Height(m)': '80',
        Location: 'Test Field',
      },
      { flightType: 'PART_107', purpose: 'Survey' },
    );

    expect(mapped.ok).toBe(true);
    if (mapped.ok) {
      expect(mapped.data.duration).toBe(10);
      expect(mapped.data.distance).toBe(1.5);
      expect(mapped.data.maxAltitude).toBe(80);
      expect(mapped.data.location).toBe('Test Field');
      expect(mapped.data.purpose).toBe('Survey');
    }
  });

  it('rejects rows without duration', () => {
    const mapped = (service as any).mapCsvRow(
      { 'Date/Time': '2024-06-01T12:00:00Z' },
      {},
    );
    expect(mapped.ok).toBe(false);
  });
});

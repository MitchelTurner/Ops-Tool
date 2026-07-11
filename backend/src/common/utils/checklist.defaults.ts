export const DEFAULT_PRE_FLIGHT_CHECKLIST = [
  { id: 'weather', label: 'Weather conditions reviewed and acceptable', required: true },
  { id: 'airspace', label: 'Airspace authorization / NOTAMs checked', required: true },
  { id: 'aircraft', label: 'Aircraft pre-flight inspection completed', required: true },
  { id: 'battery', label: 'Battery charge and health verified', required: true },
  { id: 'remote_id', label: 'Remote ID broadcasting confirmed', required: true },
  { id: 'authorization', label: 'Active waiver/COA/Part 108 authorization verified', required: false },
  { id: 'pilot_currency', label: 'Pilot currency and medical verified', required: true },
  { id: 'emergency', label: 'Emergency procedures briefed', required: true },
];

export const DEFAULT_POST_FLIGHT_CHECKLIST = [
  { id: 'landing', label: 'Safe landing and recovery completed', required: true },
  { id: 'damage', label: 'Aircraft inspected for damage', required: true },
  { id: 'log', label: 'Flight log data recorded', required: true },
  { id: 'incident', label: 'Any anomalies or incidents documented', required: true },
  { id: 'battery_store', label: 'Batteries safely stored / cooled', required: false },
];

export type ChecklistItemState = {
  id: string;
  label: string;
  required: boolean;
  checked: boolean;
};

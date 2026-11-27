import { create } from 'zustand';

export interface ActiveAlarmPayload {
  alarmId: string;
  label: string;
  triggerAt?: string;
}

interface AlarmModalState {
  activeAlarm: ActiveAlarmPayload | null;
  openAlarmModal: (alarm: ActiveAlarmPayload) => void;
  closeAlarmModal: () => void;
}

export const useAlarmModalStore = create<AlarmModalState>((set) => ({
  activeAlarm: null,
  openAlarmModal: (alarm) => set({ activeAlarm: alarm }),
  closeAlarmModal: () => set({ activeAlarm: null }),
}));

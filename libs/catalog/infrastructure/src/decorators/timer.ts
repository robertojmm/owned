import { setTimeout as sleep } from 'node:timers/promises';

export interface Timer {
  now(): number;
  wait(timeInMs: number): Promise<void>;
}

export const SYSTEM_TIMER: Timer = {
  now: () => Date.now(),
  wait: timeInMs => sleep(timeInMs),
};

let requests = 0;
const listeners = new Set<() => void>();
const publish = () => listeners.forEach(listener => listener());
export const adminNetwork = {
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  getSnapshot: () => requests,
  getServerSnapshot: () => 0,
  start() { requests++; publish(); },
  finish() { requests = Math.max(0, requests - 1); publish(); },
};

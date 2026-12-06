import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../store/aml-store';

describe('Real-World Live Banking Simulation Engine', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkspaceData();
  });

  it('streams synthetic real-world transactions and tracks 24h clearing volume', () => {
    const before = useAppStore.getState();
    const initialCleared = before.baselineTier3Cleared;
    const initialAlerts = before.alerts.length;
    const initialVol = before.totalVolumeUsd24h;

    for (let i = 0; i < 6; i++) {
      useAppStore.getState().processSimulatedTick();
    }

    const after = useAppStore.getState();
    expect(after.liveTransactions.length).toBeGreaterThan(0);
    expect(after.totalVolumeUsd24h).toBeGreaterThan(initialVol);
    expect(after.baselineTier3Cleared + after.alerts.length).toBeGreaterThan(
      initialCleared + initialAlerts
    );
  });

  it('triggers overpriced-trade scenario into urgent holds, volume, and bell notifications', () => {
    const before = useAppStore.getState();
    const alertCountBefore = before.alerts.length;
    const notifCountBefore = before.notifications.length;

    useAppStore.getState().triggerScenarioSimulation('overpriced-trade');

    const after = useAppStore.getState();
    expect(after.alerts.length).toBe(alertCountBefore + 1);
    expect(after.alerts[0]?.tierCode).toBe(1);
    expect(after.totalVolumeUsd24h).toBe(before.totalVolumeUsd24h + 48500);
    expect(after.notifications.length).toBeGreaterThanOrEqual(notifCountBefore);
    expect(after.notifications[0]?.title).toContain('Overpriced Trade Bill');
  });

  it('logs CTR structuring entry when simulating split-cash deposits', () => {
    const beforeCtrs = useAppStore.getState().ctrRecords.length;

    useAppStore.getState().triggerScenarioSimulation('split-cash');

    const after = useAppStore.getState();
    expect(after.ctrRecords.length).toBe(beforeCtrs + 1);
    expect(after.ctrRecords[0]?.isStructuringSuspect).toBe(true);
    expect(after.ctrRecords[0]?.amountNative).toBe(954000);
  });

  it('clears clean-payroll scenario without generating false positive alerts', () => {
    const before = useAppStore.getState();

    useAppStore.getState().triggerScenarioSimulation('clean-payroll');

    const after = useAppStore.getState();
    expect(after.baselineTier3Cleared).toBe(before.baselineTier3Cleared + 1);
    expect(after.alerts.length).toBe(before.alerts.length);
  });
});

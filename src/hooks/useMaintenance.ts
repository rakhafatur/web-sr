import { usePengaturanMenu } from './useMenu';
import { INTERVAL_CEK_MAINTENANCE_MS, sedangMaintenance } from '../lib/maintenance';

/** Status mode maintenance (lib/maintenance.ts). `cekBerkala` untuk perangkat
    yang sedang terkunci/terancam terkunci, supaya terbuka sendiri saat admin
    mematikannya. */
export function useMaintenance(cekBerkala = false): boolean {
  const { data } = usePengaturanMenu({ cekUlangMs: cekBerkala ? INTERVAL_CEK_MAINTENANCE_MS : undefined });
  return sedangMaintenance(data);
}

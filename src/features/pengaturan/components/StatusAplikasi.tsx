import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { FiTool } from 'react-icons/fi';

import { supabase } from '../../../lib/supabaseClient';
import { confirmDialog } from '../../../components/ConfirmDialog';
import { KUNCI_PENGATURAN_MENU, usePengaturanMenu, type SaklarMenu } from '../../../hooks/useMenu';
import { KUNCI_MAINTENANCE, sedangMaintenance } from '../../../lib/maintenance';

/**
 * Saklar mode maintenance (khusus admin, berlaku di semua perangkat).
 * Disimpan di pengaturan_menu dengan kunci aplikasi.maintenance — lihat
 * lib/maintenance.ts.
 */
const StatusAplikasi = ({ varian }: { varian: 'tm' | 'dk' }) => {
  const queryClient = useQueryClient();
  const { data: saklar, isError } = usePengaturanMenu();
  const aktif = sedangMaintenance(saklar);
  const [menyimpan, setMenyimpan] = useState(false);

  const ubah = async () => {
    const baru = !aktif;
    if (
      baru &&
      !(await confirmDialog(
        'Nyalakan mode maintenance? Semua ladies & pengawas tidak bisa memakai aplikasi sampai kamu mematikannya lagi.'
      ))
    ) {
      return;
    }

    await queryClient.cancelQueries({ queryKey: KUNCI_PENGATURAN_MENU });
    queryClient.setQueryData<SaklarMenu[]>(KUNCI_PENGATURAN_MENU, (old) => [
      ...(old ?? []).filter((s) => s.kunci !== KUNCI_MAINTENANCE),
      { kunci: KUNCI_MAINTENANCE, aktif: baru },
    ]);

    setMenyimpan(true);
    const { error } = await supabase
      .from('pengaturan_menu')
      .upsert({ kunci: KUNCI_MAINTENANCE, aktif: baru, updated_at: new Date().toISOString() }, { onConflict: 'kunci' });
    setMenyimpan(false);

    if (error) toast.error(`Gagal mengubah mode maintenance: ${error.message}`);
    else toast.success(baru ? 'Mode maintenance dinyalakan' : 'Mode maintenance dimatikan, aplikasi terbuka lagi');

    queryClient.invalidateQueries({ queryKey: KUNCI_PENGATURAN_MENU });
  };

  return (
    <ul className="pg-menu-list">
      <li className={`pg-menu-row ${aktif ? '' : 'is-off'}`}>
        <span className="pg-menu-icon" aria-hidden>
          <FiTool />
        </span>
        <span className="pg-menu-text">
          <span className="pg-menu-label" id="pg-maintenance">
            Mode maintenance
          </span>
          <span className="pg-menu-sub">
            {isError
              ? 'Status tidak bisa dimuat — aplikasi tetap terbuka untuk semua'
              : aktif
                ? 'Aktif: hanya admin yang bisa memakai aplikasi'
                : 'Mati: semua pengguna bisa memakai aplikasi'}
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={aktif}
          aria-labelledby="pg-maintenance"
          className={varian === 'tm' ? 'tm-switch' : 'dk-switch'}
          disabled={menyimpan || !saklar}
          onClick={ubah}
        />
      </li>
    </ul>
  );
};

export default StatusAplikasi;

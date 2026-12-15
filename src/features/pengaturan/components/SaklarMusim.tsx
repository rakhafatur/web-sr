import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { FiGift, FiStar } from 'react-icons/fi';

import { supabase } from '../../../lib/supabaseClient';
import { KUNCI_PENGATURAN_MENU, usePengaturanMenu, type SaklarMenu } from '../../../hooks/useMenu';
import { useMusim } from '../../../hooks/useMusim';
import { KUNCI_MUSIM, type KunciMusim } from '../../../lib/musim';

const JADWAL: Record<KunciMusim, string> = {
  'musim.tema': '1 Des â€“ 6 Jan',
  'musim.recap': '15 Des â€“ 31 Jan',
};

/** Satu baris saklar bergaya daftar menu di Pengaturan (kelas pg-menu-*). */
const Baris = ({
  id,
  ikon,
  label,
  sub,
  aktif,
  sibuk,
  onUbah,
}: {
  id: string;
  ikon: ReactNode;
  label: string;
  sub: string;
  aktif: boolean;
  sibuk?: boolean;
  onUbah: () => void;
}) => (
  <li className={`pg-menu-row ${aktif ? '' : 'is-off'}`}>
    <span className="pg-menu-icon" aria-hidden>
      {ikon}
    </span>
    <span className="pg-menu-text">
      <span className="pg-menu-label" id={id}>
        {label}
      </span>
      <span className="pg-menu-sub">{sub}</span>
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      aria-labelledby={id}
      className="tm-switch"
      disabled={sibuk}
      onClick={onUbah}
    />
  </li>
);

/**
 * Pilihan perangkat: hiasan musim (tema + kartu recap) ikut admin atau
 * dimatikan di HP ini. Hanya tampil selama admin menyalakan salah satunya.
 */
export const HiasanPerangkat = () => {
  const { adminTema, adminRecap, hiasan, setHiasan } = useMusim();
  if (!adminTema && !adminRecap) return null;

  const aktif = hiasan === 'ikut';
  return (
    <ul className="pg-menu-list">
      <Baris
        id="pg-hiasan-perangkat"
        ikon={<FiStar />}
        label="Hiasan Natal & Tahun Baru"
        sub={aktif ? 'Mengikuti pengaturan admin' : 'Dimatikan di HP ini'}
        aktif={aktif}
        onUbah={() => setHiasan(aktif ? 'mati' : 'ikut')}
      />
    </ul>
  );
};

/**
 * Saklar admin (semua pengguna): tema musiman & recap tahunan. Disimpan di
 * tabel pengaturan_menu dengan kunci musim.*. Tanpa baris = ikut jadwal.
 */
export const SaklarMusimAdmin = () => {
  const queryClient = useQueryClient();
  const { data: saklar } = usePengaturanMenu();
  const { adminTema, adminRecap } = useMusim();
  const [menyimpan, setMenyimpan] = useState<KunciMusim | null>(null);

  const sub = (kunci: KunciMusim, aktif: boolean) => {
    const baris = saklar?.find((s) => s.kunci === kunci);
    if (!baris) return `Mengikuti jadwal (${JADWAL[kunci]}): ${aktif ? 'aktif' : 'tidak aktif'}`;
    return aktif ? 'Dinyalakan untuk semua pengguna' : 'Dimatikan untuk semua pengguna';
  };

  const ubah = async (kunci: KunciMusim, nama: string, aktif: boolean) => {
    await queryClient.cancelQueries({ queryKey: KUNCI_PENGATURAN_MENU });
    queryClient.setQueryData<SaklarMenu[]>(KUNCI_PENGATURAN_MENU, (old) => [
      ...(old ?? []).filter((s) => s.kunci !== kunci),
      { kunci, aktif },
    ]);

    setMenyimpan(kunci);
    const { error } = await supabase
      .from('pengaturan_menu')
      .upsert({ kunci, aktif, updated_at: new Date().toISOString() }, { onConflict: 'kunci' });
    setMenyimpan(null);

    if (error) toast.error(`Gagal mengubah ${nama}: ${error.message}`);
    else toast.success(`${nama} ${aktif ? 'dinyalakan' : 'dimatikan'} untuk semua pengguna`);

    queryClient.invalidateQueries({ queryKey: KUNCI_PENGATURAN_MENU });
  };

  return (
    <ul className="pg-menu-list">
      <Baris
        id="pg-musim-tema"
        ikon={<FiStar />}
        label="Tema Natal & Tahun Baru"
        sub={sub(KUNCI_MUSIM.tema, adminTema)}
        aktif={adminTema}
        sibuk={menyimpan !== null || !saklar}
        onUbah={() => ubah(KUNCI_MUSIM.tema, 'Tema musiman', !adminTema)}
      />
      <Baris
        id="pg-musim-recap"
        ikon={<FiGift />}
        label="Recap tahunan"
        sub={sub(KUNCI_MUSIM.recap, adminRecap)}
        aktif={adminRecap}
        sibuk={menyimpan !== null || !saklar}
        onUbah={() => ubah(KUNCI_MUSIM.recap, 'Recap tahunan', !adminRecap)}
      />
    </ul>
  );
};

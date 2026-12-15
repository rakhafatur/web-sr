import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { FiGift, FiSmartphone, FiStar } from 'react-icons/fi';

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
 * Bagian "Tema musiman" di Pengaturan (mobile). Tiap musim satu grup — kini
 * hanya "Natal & Tahun Baru"; musim lain nanti cukup menambah grup baru
 * dengan pola yang sama. Isi grup:
 *  - [admin] Tema & Recap: berlaku untuk semua pengguna, disimpan di
 *    pengaturan_menu dengan kunci musim.*; tanpa baris = ikut jadwal.
 *  - [semua] Hiasan di HP ini: ikut admin atau dimatikan di perangkat ini;
 *    hanya tampil selama admin menyalakan salah satunya.
 * Bagian ini tidak tampil sama sekali untuk non-admin di luar musim.
 */
export const TemaMusiman = ({ isAdmin }: { isAdmin: boolean }) => {
  const queryClient = useQueryClient();
  const { data: saklar } = usePengaturanMenu();
  const { adminTema, adminRecap, hiasan, setHiasan } = useMusim();
  const [menyimpan, setMenyimpan] = useState<KunciMusim | null>(null);

  const musimAktif = adminTema || adminRecap;
  if (!isAdmin && !musimAktif) return null;

  const sub = (kunci: KunciMusim, aktif: boolean) => {
    const baris = saklar?.find((s) => s.kunci === kunci);
    if (!baris) return `Semua pengguna · ikut jadwal ${JADWAL[kunci]} (${aktif ? 'aktif' : 'tidak aktif'})`;
    return aktif ? 'Semua pengguna · dinyalakan' : 'Semua pengguna · dimatikan';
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

  const hiasanAktif = hiasan === 'ikut';
  const sibuk = menyimpan !== null || !saklar;

  return (
    <>
      <h2 className="tm-section-title">Tema musiman</h2>
      <div className="tm-help" style={{ marginTop: 0 }}>
        {isAdmin
          ? 'Saklar bertanda "Semua pengguna" berlaku untuk semua HP. "HP ini" hanya untuk perangkat ini.'
          : 'Hiasan musiman dari admin. Kamu bisa mematikannya di HP ini saja.'}
      </div>

      <div className="pg-menu-bagian">
        <div className="pg-menu-subjudul">Natal & Tahun Baru</div>
        <ul className="pg-menu-list">
          {isAdmin && (
            <>
              <Baris
                id="pg-musim-tema"
                ikon={<FiStar />}
                label="Tema Natal & Tahun Baru"
                sub={sub(KUNCI_MUSIM.tema, adminTema)}
                aktif={adminTema}
                sibuk={sibuk}
                onUbah={() => ubah(KUNCI_MUSIM.tema, 'Tema musiman', !adminTema)}
              />
              <Baris
                id="pg-musim-recap"
                ikon={<FiGift />}
                label="Recap tahunan"
                sub={sub(KUNCI_MUSIM.recap, adminRecap)}
                aktif={adminRecap}
                sibuk={sibuk}
                onUbah={() => ubah(KUNCI_MUSIM.recap, 'Recap tahunan', !adminRecap)}
              />
            </>
          )}
          {musimAktif && (
            <Baris
              id="pg-hiasan-perangkat"
              ikon={<FiSmartphone />}
              label="Hiasan Natal & Tahun Baru"
              sub={hiasanAktif ? 'HP ini · mengikuti admin' : 'HP ini · dimatikan'}
              aktif={hiasanAktif}
              onUbah={() => setHiasan(hiasanAktif ? 'mati' : 'ikut')}
            />
          )}
        </ul>
      </div>
    </>
  );
};
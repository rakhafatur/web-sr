import { useState, useSyncExternalStore } from 'react';
import { useMediaQuery } from 'react-responsive';
import { usePengaturanMenu } from './useMenu';
import {
  cacheTersimpan,
  faseMusim,
  KUNCI_MUSIM,
  saklarEfektif,
  storeHiasan,
  type FaseMusim,
  type PilihanHiasan,
} from '../lib/musim';

/**
 * Keadaan musim akhir tahun untuk tampilan: saklar admin (tabel
 * pengaturan_menu, lewat query yang sama dengan sidebar/navbar) + pilihan
 * perangkat + lebar layar. Hiasan & recap hanya untuk mobile. Lihat lib/musim.ts.
 */
export function useMusim(): {
  /** Fase hiasan yang tampil, atau null kalau tidak ada hiasan. */
  tema: FaseMusim | null;
  /** Kartu recap boleh tampil di Home. */
  recap: boolean;
  /** Saklar admin yang berlaku (sebelum pilihan perangkat). */
  adminTema: boolean;
  adminRecap: boolean;
  hiasan: PilihanHiasan;
  setHiasan: (p: PilihanHiasan) => void;
  hariIni: Date;
} {
  const isMobile = useMediaQuery({ maxWidth: 768 });
  const { data } = usePengaturanMenu();
  const hiasan = useSyncExternalStore(storeHiasan.subscribe, storeHiasan.get);
  // Cukup dibaca sekali per komponen; app jarang terbuka melewati tengah malam.
  const [hariIni] = useState(() => new Date());

  // Selama Supabase belum menjawab, pakai status terakhir yang tersimpan di
  // perangkat — sama dengan yang dipasang mulaiMusim() sebelum splash.
  const cadangan = data ? null : cacheTersimpan();
  const adminTema = saklarEfektif(KUNCI_MUSIM.tema, data, hariIni, cadangan?.tema);
  const adminRecap = saklarEfektif(KUNCI_MUSIM.recap, data, hariIni, cadangan?.recap);
  const tampil = isMobile && hiasan === 'ikut';

  return {
    tema: tampil && adminTema ? faseMusim(hariIni) : null,
    recap: tampil && adminRecap,
    adminTema,
    adminRecap,
    hiasan,
    setHiasan: storeHiasan.set,
    hariIni,
  };
}

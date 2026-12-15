import { useEffect } from 'react';
import { useMusim } from '../../hooks/useMusim';
import { usePengaturanMenu } from '../../hooks/useMenu';
import { cacheDariSaklar, simpanCacheMusim } from '../../lib/musim';
import '../../styles/musim.css';

/**
 * Memasang `data-musim="natal|tahunbaru"` di <html> selama hiasan musim
 * aktif (mobile saja), sehingga token di styles/musim.css menimpa palet Laut.
 * Juga menyimpan status saklar terbaru ke perangkat, yang dipakai
 * mulaiMusim() saat app dibuka berikutnya. Tidak merender apa pun.
 */
const PemasangMusim = () => {
  const { tema } = useMusim();
  const { data } = usePengaturanMenu();

  useEffect(() => {
    if (data) simpanCacheMusim(cacheDariSaklar(data));
  }, [data]);

  useEffect(() => {
    const root = document.documentElement;
    if (tema) root.setAttribute('data-musim', tema);
    else root.removeAttribute('data-musim');
  }, [tema]);

  return null;
};

export default PemasangMusim;

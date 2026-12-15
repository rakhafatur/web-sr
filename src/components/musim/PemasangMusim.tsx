import { useEffect } from 'react';
import { useMusim } from '../../hooks/useMusim';
import '../../styles/musim.css';

/**
 * Memasang `data-musim="natal|tahunbaru"` di <html> selama hiasan musim
 * aktif (mobile saja), sehingga token di styles/musim.css menimpa palet Laut.
 * Tidak merender apa pun.
 */
const PemasangMusim = () => {
  const { tema } = useMusim();

  useEffect(() => {
    const root = document.documentElement;
    if (tema) root.setAttribute('data-musim', tema);
    else root.removeAttribute('data-musim');
    return () => root.removeAttribute('data-musim');
  }, [tema]);

  return null;
};

export default PemasangMusim;

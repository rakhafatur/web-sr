import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiLogOut, FiTool } from 'react-icons/fi';
import Aurora from '../momen/Aurora';
import TandaSR from '../momen/TandaSR';
import { anakMuncul, wadahMuncul } from '../momen/gerak';
import { useLayarTerbuka } from '../../hooks/useMomenMasuk';
import { useAuth } from '../../context/AuthContext';
import { storeMasuk } from '../../lib/momenMasuk';
import '../momen/momen.css';
import './maintenance.css';

/**
 * Pengganti semua halaman untuk ladies & pengawas selama mode maintenance
 * (lib/maintenance.ts). Sesi tidak dihapus: ProtectedRoute mengecek ulang
 * tiap menit, dan halaman kembali sendiri begitu admin mematikannya.
 */
const LayarMaintenance = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const terbuka = useLayarTerbuka();

  // Layar ini adalah "isi" tujuan setelah login — tirai boleh terangkat.
  useEffect(() => {
    storeMasuk.laporIsiSiap();
  }, []);

  const keluar = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <main className="pm">
      <Aurora varian="penuh" />
      <motion.div
        className="pm-isi"
        variants={wadahMuncul}
        initial="sembunyi"
        animate={terbuka ? 'tampil' : 'sembunyi'}
      >
        <motion.div variants={anakMuncul}>
          <TandaSR ukuran={88} />
        </motion.div>
        <motion.div className="pm-lencana" variants={anakMuncul}>
          <FiTool aria-hidden /> Sedang maintenance
        </motion.div>
        <motion.h1 className="pm-judul" variants={anakMuncul}>
          Aplikasi sedang dalam perbaikan
        </motion.h1>
        <motion.p className="pm-teks" variants={anakMuncul} role="status">
          Admin sedang merapikan sistem. Halaman ini akan terbuka lagi dengan sendirinya begitu perbaikan selesai —
          tidak perlu login ulang.
        </motion.p>
        <motion.button type="button" className="pm-keluar" variants={anakMuncul} onClick={keluar}>
          <FiLogOut aria-hidden /> Keluar
        </motion.button>
      </motion.div>
    </main>
  );
};

export default LayarMaintenance;

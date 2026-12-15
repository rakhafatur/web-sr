import { useLocation, useNavigate } from 'react-router-dom';
import { FiTool } from 'react-icons/fi';
import './maintenance.css';

/** Pengingat untuk admin selama mode maintenance menyala — supaya tidak
    lupa mematikannya. Ketuk untuk membuka Pengaturan. */
const PilMaintenance = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (pathname === '/pengaturan') return null;

  return (
    <button type="button" className="pm-pil" onClick={() => navigate('/pengaturan')}>
      <FiTool aria-hidden /> Mode maintenance aktif
    </button>
  );
};

export default PilMaintenance;

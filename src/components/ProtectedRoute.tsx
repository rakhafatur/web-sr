import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { peranDari } from '../layout/peran';
import { useMaintenance } from '../hooks/useMaintenance';
import { terkunciMaintenance } from '../lib/maintenance';
import LayarMaintenance from './maintenance/LayarMaintenance';
import PilMaintenance from './maintenance/PilMaintenance';

/**
 * Rute yang butuh login. Selama mode maintenance (lib/maintenance.ts),
 * ladies & pengawas melihat LayarMaintenance sebagai ganti halaman apa pun —
 * statusnya dicek ulang tiap menit, jadi terbuka sendiri saat dimatikan.
 * Admin tetap masuk, dengan pil pengingat.
 */
const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const peran = peranDari(user);
  const maintenance = useMaintenance(!!user && peran !== 'admin');

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (terkunciMaintenance(peran, maintenance)) {
    return <LayarMaintenance />;
  }

  return (
    <>
      {children}
      {maintenance && <PilMaintenance />}
    </>
  );
};

export default ProtectedRoute;

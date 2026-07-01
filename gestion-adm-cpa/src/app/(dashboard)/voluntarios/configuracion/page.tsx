'use client';

import { Header } from '@/components/layout/header';
import { EquiposSection } from '../components/equipos-section';
import { PuntosSiembraSection } from '../components/puntos-siembra-section';

export default function VoluntariosConfigPage() {
  return (
    <>
      <Header
        title="Configuración"
        subtitle="Equipos y Puntos de Siembra"
      />
      <div className="p-6 space-y-8">
        <EquiposSection />
        <div className="border-t border-dark-700" />
        <PuntosSiembraSection />
      </div>
    </>
  );
}

import { Paisaje } from './Paisaje';
import type { ReactNode } from 'react';
import { useIdentidadDocumental } from '../../contextos/IdentidadDocumental';
import type { Formato } from './tiposPlantilla';

export type Portada = {
  proyecto?: string;
  periodo: string;
  alcance: string;
  resumen?: ReactNode;
};

export default function PortadaInforme({ datos, titulo, formato, emision, version }: {
  datos: Portada; titulo: string; formato?: Formato; emision: string; version?: number;
}) {
  const identidad = useIdentidadDocumental();
  if (!identidad) return null;
  return <div className="documento-portada">
    <div className="portada-marca">
      {formato?.mostrarLogo !== false && identidad.logo && <img src={identidad.logo} alt="Logo institucional"/>}
      <div><strong>{identidad.institucion}</strong>
        {formato?.mostrarLema !== false && identidad.lema && <div>{identidad.lema}</div>}
      </div>
      <span>SEMILLA</span>
    </div>
    <div className={identidad.pdfPortada?'portada-titulo portada-con-foto':'portada-titulo'}>
      {identidad.pdfPortada&&<img className="portada-fondo" src={identidad.pdfPortada} alt=""/>}
      <small>Informe de gestión</small>
      <h1>{formato?.titulo || titulo}</h1>
      {datos.proyecto && <h2>{datos.proyecto}</h2>}
      <p>{datos.periodo}</p>
      {!identidad.pdfPortada&&<Paisaje/>}
    </div>
    {datos.resumen}
    <div className="portada-datos">
      <div><small>Alcance</small>{datos.alcance}</div>
      <div><small>Responsable de emisión</small>{identidad.emisor}</div>
    </div>
    <div className="portada-pie">Emitido el {emision}{version ? ' · Plantilla v' + version : ''}</div>
  </div>;
}

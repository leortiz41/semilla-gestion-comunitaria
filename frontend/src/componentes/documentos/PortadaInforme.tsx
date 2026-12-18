import type { ReactNode } from 'react';
import { useIdentidadDocumental } from '../../contextos/IdentidadDocumental';
import type { Formato } from './tiposPlantilla';

export type Portada = {
  proyecto?: string;
  periodo: string;
  alcance: string;
  resumen?: ReactNode;
};

export function Paisaje() {
  return <svg className="portada-paisaje" aria-hidden="true" viewBox="0 0 720 166" preserveAspectRatio="none">
    <circle cx="578" cy="72" r="52" fill="#ecc36b"/>
    <path fill="#b7d6bf" d="M0 137 Q101 118 220 110 T458 76 Q495 59 532 77 Q590 103 650 51 L720 18 V166 H0Z"/>
    <path fill="#7dae94" d="M0 75 Q80 50 160 85 T330 110 Q421 70 526 100 T720 64 V166 H0Z"/>
    <path fill="#438371" d="M0 109 Q67 76 205 117 T460 121 Q568 109 720 58 V166 H0Z"/>
    <path fill="#17584c" d="M0 105 Q129 95 242 126 T470 133 Q612 94 720 104 V166 H0Z"/>
    <path fill="#103f39" d="M0 116 Q90 112 203 141 T453 143 Q603 110 720 129 V166 H0Z"/>
    <g stroke="#f4d69a" fill="none" strokeWidth="1.2" opacity=".75">
      {[0,1,2,3,4,5].map(i=><path key={i} d={`M${235+i*52} 166 Q${490+i*23} ${76+i*8} 720 ${88+i*10}`}/>)}
    </g>
    <g stroke="#305a51" fill="none" strokeWidth="2" strokeLinecap="round">
      <path d="M439 37q8 -2 14 4q4 -8 13 -8M476 23q6 -2 10 3q4 -6 10 -6"/>
    </g>
  </svg>;
}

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

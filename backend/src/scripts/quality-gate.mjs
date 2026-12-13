import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const reglasBloqueantes=['sqlFueraRepositorio','dominioAcoplado','controladoresConPool','serviciosConPool','dependenciasEntreModulos','referenciasAntiguas','importacionesNoResueltas','adaptadores','ciclos'];
const clave=h=>Array.isArray(h)?JSON.stringify([...h].sort()):JSON.stringify([h.archivo,h.detalle]);

export function evaluarGate(reporte,baseline){
 if(baseline?.version!==1||!baseline.excepciones||!reporte?.hallazgos||!reporte.resumen)throw Error('Reporte o línea base inválidos');
 for(const grupo of Object.keys(baseline.excepciones))if(!reglasBloqueantes.includes(grupo))throw Error('Excepción para regla desconocida: '+grupo);
 const infracciones=[],resueltas=[],vigentes=[];
 for(const grupo of reglasBloqueantes){
  const actuales=reporte.hallazgos[grupo],permitidos=baseline.excepciones[grupo]??[];
  if(!Array.isArray(actuales)||!Array.isArray(permitidos)||reporte.resumen[grupo]!==actuales.length)throw Error('Reporte inválido: '+grupo);
  const restantes=[...permitidos];
  for(const e of restantes)if(!e.archivo||typeof e.detalle!=='string'||!e.motivo||!e.responsable||!e.retiro)throw Error('Excepción incompleta: '+grupo);
  for(const h of actuales){
   const i=restantes.findIndex(e=>clave(e)===clave(h));
   if(i<0)infracciones.push({grupo,hallazgo:h});
   else {vigentes.push({grupo,hallazgo:h});restantes.splice(i,1);}
  }
  for(const e of restantes)resueltas.push({grupo,excepcion:e});
 }
 return {aprobado:infracciones.length===0&&resueltas.length===0,infracciones,resueltas,vigentes};
}

function main(){
 const auditor=fileURLToPath(new URL('./auditar-arquitectura.mjs',import.meta.url));
 const resultado=spawnSync(process.execPath,[auditor,'--json'],{encoding:'utf8',maxBuffer:16*1024*1024});
 if(resultado.error||resultado.status!==0)throw Error('Falló auditoría: '+(resultado.error?.message??resultado.stderr));
 const reporte=JSON.parse(resultado.stdout);
 const baseline=JSON.parse(readFileSync(new URL('../../tools/arquitectura/quality-gate-baseline.json',import.meta.url),'utf8'));
 const gate=evaluarGate(reporte,baseline);
 console.table(reporte.resumen);
 console.log('Excepciones vigentes:',gate.vigentes.length);
 for(const h of gate.infracciones)console.error('NUEVA INFRACCIÓN',JSON.stringify(h));
 for(const e of gate.resueltas)console.error('RETIRAR EXCEPCIÓN RESUELTA',JSON.stringify(e));
 console.log('Referencias dinámicas (informativas):',reporte.resumen.referenciasDinamicas);
 console.log(gate.aprobado?'Architecture Quality Gate: APROBADO':'Architecture Quality Gate: RECHAZADO');
 if(!gate.aprobado)process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{main();}catch(error){console.error(error.message);process.exitCode=1;}
}

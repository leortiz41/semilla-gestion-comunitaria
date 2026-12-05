import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

// Resolver el analizador desde un entorno aislado: no sustituye el tsc del backend.
const cargarParser=createRequire(new URL('../../tools/arquitectura/package.json',import.meta.url));
let ts;
try{
 const ruta=cargarParser.resolve('typescript');
 const directorioParser=fileURLToPath(new URL('../../tools/arquitectura/node_modules/',import.meta.url));
 if(!ruta.startsWith(directorioParser))throw Error('Parser aislado no instalado');
 ts=cargarParser('typescript');
 if(!ts.ScriptTarget||typeof ts.createSourceFile!=='function')throw Error('API AST incompatible');
}catch(error){
 console.error('No se encontró el analizador AST compatible. Desde backend ejecuta: npm ci --prefix tools/arquitectura');
 console.error(error.message);
 process.exit(1);
}

const raiz=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const relativo=f=>path.relative(raiz,f).split(path.sep).join('/');
const ignorar=new Set(['node_modules','dist','generated','.git','coverage']);
function recorrer(dir){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>{
  const p=path.join(dir,e.name);
  return e.isDirectory()&&!ignorar.has(e.name)?recorrer(p):e.isFile()&&/\.[cm]?tsx?$/.test(e.name)&&!e.name.endsWith('.d.ts')?[p]:[];
 });
}
const fuentes=[...recorrer(path.join(raiz,'backend/src')),...recorrer(path.join(raiz,'frontend/src'))];
const pruebas=[...recorrer(path.join(raiz,'backend/tests')),...recorrer(path.join(raiz,'frontend/tests'))];
const archivos=[...fuentes,...pruebas];
const conjunto=new Set(archivos);
const grafo=new Map(fuentes.map(f=>[f,new Set()]));
const consumidores=new Map(archivos.map(f=>[f,new Set()]));
const hallazgos={sqlFueraRepositorio:[],dominioAcoplado:[],controladoresConPool:[],serviciosConPool:[],dependenciasEntreModulos:[],referenciasAntiguas:[],importacionesNoResueltas:[],referenciasDinamicas:[],adaptadores:[],ciclos:[]};
const modulo=f=>relativo(f).match(/^(backend\/src\/modules|frontend\/src\/modulos)\/([^/]+)\//)?.slice(1).join('/');
function resolver(origen,especificador){
 if(!especificador.startsWith('.'))return;
 const base=path.resolve(path.dirname(origen),especificador);
 const sinJs=base.replace(/\.(?:mjs|cjs|jsx|js)$/,'');
 return [base,sinJs+'.ts',sinJs+'.tsx',sinJs+'.mts',sinJs+'.cts',path.join(base,'index.ts'),path.join(base,'index.tsx')].find(p=>conjunto.has(p));
}
for(const f of archivos){
 const nombre=relativo(f),esFuente=grafo.has(f),backend=nombre.startsWith('backend/src/');
 const texto=fs.readFileSync(f,'utf8');
 const ast=ts.createSourceFile(f,texto,ts.ScriptTarget.Latest,true);
 const refs=[];
 const linea=n=>ast.getLineAndCharacterOfPosition(n.getStart(ast)).line+1;
 const agregar=(grupo,n,detalle)=>hallazgos[grupo].push({archivo:nombre,linea:linea(n),detalle});
 function ref(n,exp,tipo=false){
  if(exp&&ts.isStringLiteralLike(exp))refs.push({n,valor:exp.text,tipo});
  else if(exp)agregar('referenciasDinamicas',n,exp.getText(ast).slice(0,160));
 }
 function visitar(n){
  if(ts.isImportDeclaration(n))ref(n,n.moduleSpecifier,n.importClause?.isTypeOnly===true||Boolean(n.importClause&&!n.importClause.name&&n.importClause.namedBindings&&ts.isNamedImports(n.importClause.namedBindings)&&n.importClause.namedBindings.elements.length&&n.importClause.namedBindings.elements.every(e=>e.isTypeOnly)));
  if(ts.isExportDeclaration(n)&&n.moduleSpecifier)ref(n,n.moduleSpecifier,n.isTypeOnly);
  if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument))ref(n,n.argument.literal,true);
  if(ts.isCallExpression(n)){
   if(n.expression.kind===ts.SyntaxKind.ImportKeyword||n.expression.getText(ast)==='require')ref(n,n.arguments[0]);
   if(backend&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='query'&&n.arguments.length){
    const arg=n.arguments[0];const sql=ts.isStringLiteralLike(arg)?arg.text:ts.isTemplateExpression(arg)?arg.head.text:null;
    if(sql&&/^\s*(SELECT|WITH|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE|MERGE)\b/i.test(sql)&&!nombre.endsWith('.repository.ts'))agregar('sqlFueraRepositorio',n,sql.trim().split(/\s+/).slice(0,4).join(' '));
   }
   if(!esFuente&&/readFileSync$/.test(n.expression.getText(ast))){
    const literal=n.arguments[0];
    if(literal&&ts.isNewExpression(literal)&&literal.expression.getText(ast)==='URL'&&literal.arguments?.length)ref(n,literal.arguments[0],true);
   }
  }
  ts.forEachChild(n,visitar);
 }
 visitar(ast);
 for(const {n,valor,tipo} of refs){
  const destino=resolver(f,valor);
  if(destino){
   consumidores.get(destino)?.add(f);
   if(esFuente&&!tipo&&grafo.has(destino))grafo.get(f).add(destino);
   const m1=modulo(f),m2=modulo(destino);
   if(esFuente&&m1&&m2&&m1!==m2)agregar('dependenciasEntreModulos',n,relativo(destino)+(tipo?' [tipo]':''));
   if(esFuente&&/^backend\/src\/(routes|services)\//.test(relativo(destino)))agregar('referenciasAntiguas',n,relativo(destino));
  }else if(valor.startsWith('.')&&!/\.(css|scss|png|svg|jpg|jpeg|webp|json|sql|woff2?|ico|gif|md)$/.test(valor))agregar('importacionesNoResueltas',n,valor);
  if(backend&&nombre.endsWith('.domain.ts')&&(/^(express|pg|@prisma\/|@aws-sdk\/)/.test(valor)||/\/(config\/database|middleware\/|.*\.repository\.|.*\.controller\.|.*\.service\.)/.test(valor)))agregar('dominioAcoplado',n,valor);
  if(backend&&/config\/database/.test(valor)){
   if(nombre.endsWith('.controller.ts'))agregar('controladoresConPool',n,valor);
   if(nombre.endsWith('.service.ts'))agregar('serviciosConPool',n,valor);
  }
 }
 if(backend&&/^backend\/src\/(routes|services)\//.test(nombre)&&ast.statements.length>0&&ast.statements.every(n=>ts.isExportDeclaration(n)&&n.moduleSpecifier))hallazgos.adaptadores.push({archivo:nombre,consumidores:[]});
}
for(const a of hallazgos.adaptadores){
 const f=path.join(raiz,a.archivo);a.consumidores=[...(consumidores.get(f)||[])].map(relativo).sort();
}
// Tarjan: componentes fuertemente conexos del grafo de imports de runtime.
let indice=0;
const indices=new Map(),bajos=new Map(),pila=[],activos=new Set();
function conectar(v){
 indices.set(v,indice);bajos.set(v,indice++);pila.push(v);activos.add(v);
 for(const w of grafo.get(v)||[]){
  if(!indices.has(w)){conectar(w);bajos.set(v,Math.min(bajos.get(v),bajos.get(w)));}
  else if(activos.has(w))bajos.set(v,Math.min(bajos.get(v),indices.get(w)));
 }
 if(bajos.get(v)===indices.get(v)){
  const componente=[];let w;
  do{w=pila.pop();activos.delete(w);componente.push(w);}while(w!==v);
  if(componente.length>1||grafo.get(v)?.has(v))hallazgos.ciclos.push(componente.map(relativo).sort());
 }
}
for(const f of grafo.keys())if(!indices.has(f))conectar(f);
const reporte={alcance:{fuentes:fuentes.length,pruebas:pruebas.length,backend:fuentes.filter(f=>relativo(f).startsWith('backend/')).length,frontend:fuentes.filter(f=>relativo(f).startsWith('frontend/')).length},resumen:Object.fromEntries(Object.entries(hallazgos).map(([k,v])=>[k,v.length])),hallazgos};
const salida=process.argv.indexOf('--out');
if(salida>=0){
 if(!process.argv[salida+1])throw Error('Indica un archivo después de --out');
 fs.writeFileSync(path.resolve(process.argv[salida+1]),JSON.stringify(reporte,null,2)+'\n');
}
if(process.argv.includes('--json'))console.log(JSON.stringify(reporte,null,2));
else {
 console.log('SEMILLA — auditoría arquitectónica (solo lectura de código)');
 console.table(reporte.alcance);console.table(reporte.resumen);
 for(const [grupo,items] of Object.entries(hallazgos))if(items.length){console.log('\n'+grupo+':');for(const item of items.slice(0,12))console.log(JSON.stringify(item));if(items.length>12)console.log('... '+(items.length-12)+' más; usar --json o --out.');}
}

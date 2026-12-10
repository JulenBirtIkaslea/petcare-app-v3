import { ServicioDemoLocal } from './servicio-demo-local';
import { Dosis, Evento, fechaLocal, MascotaApi, RegistroSanitario } from '../../shared/models/api';
import { DatosEstadisticas, sumarDias } from '../../shared/models/estadisticas';
import { AnimalRefugio, presenteEn, VistaRefugio } from '../../shared/models/refugio';

describe('Flujos locales de PetCare V2', () => {
  let demo: ServicioDemoLocal;
  const hoy = fechaLocal();
  const entrar = (correo = 'prueba') => demo.enviar('POST', 'inicio-sesion', { correo, contrasena: 'Birtlh123.' });
  const consulta = (motivo: string) => ({ motivo, fecha_consulta: hoy });
  const movimiento = (tipo: string) => ({ tipo, fecha: hoy, procedencia_destino: 'Centro ficticio', motivo: 'Ejemplo' });

  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear(); demo = new ServicioDemoLocal();
  });
  afterEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it('aplica las casillas invitadas, permite cambiarlas y retira el acceso completo', async () => {
    await entrar();
    const { codigo } = await demo.enviar<{ codigo: string }>('POST', 'mascotas/1/codigos', {
      permiso: 'ayudante', permisos: ['historial', 'no_valido'], contrasena_actual: 'Birtlh123.',
    });
    await entrar('cuidador');
    expect(await demo.enviar('POST', 'compartir/consultar', { codigo })).toMatchObject({ permisos: ['historial'] });
    await demo.enviar('POST', 'compartir/aceptar', { codigo });
    await demo.enviar('POST', 'mascotas/1/historial/consultas', consulta('Primera consulta'));
    await expect(demo.enviar('PATCH', 'mascotas/1', { nombre: 'Otro nombre' })).rejects.toMatchObject({ status: 403 });
    await expect(demo.enviar('PATCH', 'mascotas/1/colaboradores/2', { permisos: ['ficha'] })).rejects.toMatchObject({ status: 403 });
    await entrar();
    const hora = new Date(`${hoy}T12:00`).toISOString();
    const tarea=await demo.enviar<{id:number}>('POST', 'mascotas/1/agenda/tareas', { titulo: 'Tarea demo', fecha_hora_programada: hora,responsable_id:2 });
    await demo.enviar('PATCH', 'mascotas/1/colaboradores/2', { permisos: ['agenda'] });
    await entrar('cuidador');
    await expect(demo.enviar('PATCH', 'mascotas/1', { nombre: 'Luna revisada' })).rejects.toMatchObject({status:403});
    await expect(demo.enviar('POST','mascotas/1/agenda/tareas',{titulo:'No autorizada',fecha_hora_programada:hora})).rejects.toMatchObject({status:403});
    const resolver=`mascotas/1/agenda/tareas/${tarea.id}/resolver`;
    expect(await demo.enviar('POST',resolver,{estado:'completada'})).toMatchObject({estado:'pendiente_confirmacion',realizado_por_ayudante_id:2});
    await expect(demo.enviar('POST',resolver,{estado:'completada'})).rejects.toMatchObject({status:403});
    await expect(demo.enviar('POST', 'mascotas/1/historial/consultas', consulta('No autorizada'))).rejects.toMatchObject({ status: 403 });
    await expect(demo.enviar('DELETE', 'mascotas/1')).rejects.toMatchObject({ status: 403 });
    await entrar();
    expect(await demo.enviar('POST',resolver,{estado:'pendiente'})).toMatchObject({estado:'pendiente'});
    expect(await demo.enviar('POST',resolver,{estado:'completada'})).toMatchObject({estado:'completada',completado_por_id:1});
    await demo.enviar('DELETE', 'mascotas/1/colaboradores/2');
    await entrar('cuidador');
    await expect(demo.get('mascotas/1')).rejects.toMatchObject({ status: 404 });
  });

  it('mantiene separado el refugio, aplica asignaciones y no deja que el cuidador se autopromueva', async () => {
    await entrar();
    const { animales } = await demo.get<VistaRefugio>('refugio');
    expect(animales.length).toBeGreaterThan(12);
    const mascotas=await demo.get<MascotaApi[]>('mascotas');
    expect(mascotas.map(m=>m.nombre)).toEqual(expect.arrayContaining(['Luna','Milo','Ámbar']));
    expect(animales.every(a=>!mascotas.some(m=>m.id===a.mascota.id))).toBe(true);
    const [brisa, , coco] = animales.map(a => `refugio/animales/${a.mascota.id}`);
    await entrar('cuidador');
    expect((await demo.get<VistaRefugio>('refugio')).animales.map(a => a.mascota.nombre)).toEqual(['Brisa', 'Nala']);
    await demo.enviar('POST', `${brisa}/historial/consultas`, consulta('Control de prueba'));
    await expect(demo.enviar('POST', `${brisa}/movimientos`, movimiento('salida'))).rejects.toMatchObject({ status: 403 });
    await expect(demo.get(`${coco}/historial`)).rejects.toMatchObject({ status: 404 });
    await expect(demo.enviar('PATCH', 'refugio/cuidadores/2', { todos: true })).rejects.toMatchObject({ status: 403 });
    await demo.enviar('POST', 'registro', { nombre: 'Otro usuario', correo: 'otro@example.test', contrasena: 'OtroAcceso123.', contrasena_confirmation: 'OtroAcceso123.' });
    expect((await demo.get<VistaRefugio>('refugio')).animales).toEqual([]);
    await entrar();
    await demo.enviar('PATCH', 'refugio/cuidadores/2', { todos: true, permisos: [] });
    await entrar('cuidador');
    expect((await demo.get<VistaRefugio>('refugio')).animales).toHaveLength(animales.length);
    await expect(demo.enviar('POST', `${brisa}/historial/consultas`, consulta('Otra consulta'))).rejects.toMatchObject({ status: 403 });
    await entrar();
    await demo.enviar('DELETE', 'refugio/cuidadores/2');
    await entrar('cuidador');
    expect((await demo.get<VistaRefugio>('refugio')).animales).toEqual([]);
  });

  it('conserva historia y dosis al salir y reingresar sin mezclar animales con mascotas', async () => {
    await entrar();
    const animal = await demo.enviar<AnimalRefugio>('POST', 'refugio/animales', { ...movimiento('entrada'), nombre: 'Tilo', especie_id: 1 });
    const ruta = `refugio/animales/${animal.mascota.id}`;
    await demo.enviar('POST', `${ruta}/historial/consultas`, consulta('Ingreso de Tilo'));
    const t = await demo.enviar<{ id: number }>('POST', `${ruta}/tratamientos`, {
      nombre: 'Cuidado ficticio', tipo: 'cuidado', indicaciones: 'Ejemplo', fecha_inicio: hoy, fecha_fin: hoy, tipo_frecuencia: 'unica', horarios: ['10:00'],
    });
    const dosisRuta = `${ruta}/tratamientos/${t.id}/dosis`;
    const [d] = await demo.get<Dosis[]>(`${dosisRuta}?desde=${hoy}&hasta=${hoy}`);
    await demo.enviar('POST', dosisRuta, { estado: 'omitida', version_tratamiento_id: d.version_tratamiento_id, fecha_hora_programada: d.fecha_hora_programada });
    const archivado = await demo.enviar<AnimalRefugio>('POST', `${ruta}/movimientos`, movimiento('salida'));
    expect(presenteEn(archivado)).toBe(false);
    expect((await demo.get<{ eventos: Evento[] }>(`refugio/agenda?desde=${hoy}&hasta=${hoy}`)).eventos.some(e => e.mascota_id === animal.mascota.id)).toBe(false);
    await expect(demo.enviar('POST', `${ruta}/historial/consultas`, consulta('Durante la salida'))).rejects.toMatchObject({ status: 422 });
    await expect(demo.enviar('POST', `${ruta}/movimientos`, movimiento('salida'))).rejects.toMatchObject({ status: 422 });
    const activo = await demo.enviar<AnimalRefugio>('POST', `${ruta}/movimientos`, movimiento('entrada'));
    expect(activo.movimientos.map(m => m.tipo)).toEqual(['entrada', 'salida', 'entrada']);
    expect((await demo.get<RegistroSanitario[]>(`${ruta}/historial`)).map(r => r.titulo)).toEqual(['Ingreso de Tilo']);
    expect((await demo.get<Dosis[]>(`${dosisRuta}?desde=${hoy}&hasta=${hoy}`))[0].estado).toBe('omitida');
    await expect(demo.get(`mascotas/${animal.mascota.id}`)).rejects.toMatchObject({ status: 404 });
  });

  it('calcula el activo histórico por fecha y no agrega animales del refugio a las estadísticas personales', async () => {
    await entrar();
    const { animales } = await demo.get<VistaRefugio>('refugio');
    const trasladado = animales.find(a => !presenteEn(a))!;
    expect(presenteEn(trasladado, trasladado.movimientos[0].fecha)).toBe(true);
    const datos = await demo.get<DatosEstadisticas>(`estadisticas?desde=${sumarDias(hoy, -29)}&hasta=${hoy}`);
    expect(datos.registros.map(r => r.tipo)).toContain('consulta');
    expect(datos.registros.map(r => r.tipo)).toContain('dosis');
    const personales=new Set((await demo.get<MascotaApi[]>('mascotas')).map(m=>m.id));
    expect([...datos.cuidados, ...datos.registros].every(e => personales.has(e.mascota_id))).toBe(true);
  });
});

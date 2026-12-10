# PetCare V2 · Demo de frontend

Copia independiente del frontend Angular de PetCare. No incluye Laravel, PostgreSQL ni un proxy a la API.

## Arrancar

Desde `petcare-app-v2`, con Node.js compatible con Angular 21:

```powershell
npm ci
npm start
```

Abre [http://127.0.0.1:4201](http://127.0.0.1:4201). La demo usa el puerto 4201 para separar sus datos de los del proyecto original.

- **Gestor y propietario:** `prueba`
- **Cuidador y colaborador:** `cuidador`
- **Contraseña de ambas cuentas:** `Birtlh123.` (incluye el punto final)
- **Emergencia veterinaria:** desde la barra lateral o desde la ficha de una mascota.

## Qué enseñar en la demo

- **Cabecera:** tema claro/oscuro y cambio entre `ES` y `EU`. Ambos se recuerdan en el navegador.
- **Mis mascotas → Dashboard:** gráficos de actividad y cuidados, con filtros por periodo, mascota y tipo de cuidado.
- **Colaboradores:** con `prueba`, abre una ficha → **Compartir** para invitar a un propietario o ayudante. Prueba los permisos existentes de `cuidador` en Ámbar y Nori. El ayudante puede marcar una tarea con permiso; el propietario la confirma o reabre desde Calendario.
- **Calendario:** con `prueba`, filtra por Ámbar para ver una tarea pendiente de confirmación, visitas y el aviso de stock. Con `cuidador`, Nori tiene una tarea que puedes enviar a confirmación.
- **Tratamientos:** Ámbar y Nori tienen catálogos, inventario, tomas administradas y omitidas. En Ámbar, una reposición recalcula el aviso. El agotamiento es una estimación a partir de la pauta, no una recomendación de medicación.
- **Urgencias:** desde la tarjeta de Ámbar, abre **Emergencia veterinaria** y prueba **Imprimir / Guardar PDF**. Los teléfonos, condiciones y productos del ejemplo son ficticios.
- **Modo refugio:** dashboard, listado con filtros, agenda sanitaria y cuidadores. Registra entradas, salidas y reingresos sin borrar el historial. Las consultas, las pautas y las dosis se gestionan por animal. La cuenta `cuidador` empieza con acceso restringido a Brisa y Nala; `prueba` puede cambiar su alcance o retirarle el acceso.
- **Modo refugio → Cuidadores:** para dar de alta a otro cuidador, primero crea una cuenta local desde el acceso y luego asígnale permisos desde `prueba`.
- **Mapa de entidades:** abre [mapa_modulo/index.html](mapa_modulo/index.html) directamente o desde [localhost](http://127.0.0.1:4201/mapa_modulo/index.html). Busca por nombre o campo, filtra por módulo y selecciona una entidad para ver sus relaciones.

## Datos y compilación

Los datos ficticios y los cambios se conservan en el almacenamiento local al recargar y al cerrar sesión. Desde **Mi cuenta** se pueden exportar los registros visibles; la cuenta gestora también puede restablecer la demo. La sesión dura ocho horas, o treinta días al marcar «Recordar». Los permisos son una simulación local: no protegen datos reales ni se sincronizan entre navegadores.

Al entrar, la aplicación añade una sola vez el conjunto ampliado de ejemplos (7 mascotas personales y 12 animales de refugio adicionales), sin sobrescribir fichas ni permisos previos. Los catálogos también se inicializan conservando las razas registradas. El calendario puede consultar hasta 366 días de dosis y la impresión clínica ofrece un resumen acotado: si hay más registros, remite a la vista clínica completa.

`npm run build` también genera una demo sin API. Se puede publicar el contenido de `dist/petcare/browser` en un servidor estático con redirección de las rutas de Angular a `index.html`. Para comprobar el proyecto localmente: `npm test -- --watch=false`.

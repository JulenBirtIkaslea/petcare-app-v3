import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { ServicioDemoLocal } from '../../core/services/servicio-demo-local';

describe('Pantallas V2 con datos ficticios reales del simulador', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient()] });
  });
  afterEach(() => {
    localStorage.clear(); sessionStorage.clear();
    document.documentElement.lang = 'es';
    document.documentElement.classList.remove('tema-oscuro');
  });

  async function abrir(url: string, correo = 'prueba') {
    await TestBed.inject(ServicioDemoLocal).enviar('POST', 'inicio-sesion', { correo, contrasena: 'Birtlh123.' });
    const n = await RouterTestingHarness.create(url);
    await n.fixture.whenStable(); n.detectChanges();
    return n;
  }

  it('muestra los tres gráficos personales, permite filtrar y guarda el tema', async () => {
    const n = await abrir('/mascotas/estadisticas');
    const main = n.routeNativeElement!.querySelector('main')!;
    expect(main.querySelectorAll('app-grafico')).toHaveLength(3);
    expect(main.querySelector('app-grafico svg polyline')).not.toBeNull();
    const [periodo, mascota] = main.querySelectorAll<HTMLSelectElement>('.filtros-superiores select');
    expect(periodo.value).toBe('30');
    mascota.value = '2'; mascota.dispatchEvent(new Event('change'));
    await n.fixture.whenStable(); n.detectChanges();
    expect(main.querySelector('app-grafico:nth-child(2)')?.textContent).not.toContain('Luna');
    n.routeNativeElement!.querySelector<HTMLButtonElement>('#tema')!.click();
    await n.fixture.whenStable(); n.detectChanges();
    expect(document.documentElement.classList.contains('tema-oscuro')).toBe(true);
    expect(localStorage.getItem('petcare.tema')).toBe('oscuro');
  });

  it('muestra al gestor los gráficos de refugio y la edición del equipo', async () => {
    const n = await abrir('/refugio');
    const main = n.routeNativeElement!.querySelector('main')!;
    expect(main.querySelectorAll('app-grafico')).toHaveLength(3);
    expect(main.textContent).toContain('Evolución de animales activos');
    const equipo = [...main.querySelectorAll('nav button')].find(b => b.textContent?.trim() === 'Cuidadores') as HTMLButtonElement;
    equipo.click(); await n.fixture.whenStable(); n.detectChanges();
    expect(main.textContent).toContain('Cuidador de prueba');
    const editar = [...main.querySelectorAll('button')].find(b => b.textContent?.trim() === 'Editar permisos')!;
    editar.click(); await n.fixture.whenStable(); n.detectChanges();
    expect(main.querySelectorAll('input[type="checkbox"]:checked')).toHaveLength(4);
  });

  it('muestra al cuidador solo sus animales y oculta las acciones no autorizadas', async () => {
    const n = await abrir('/refugio', 'cuidador');
    const main = n.routeNativeElement!.querySelector('main')!;
    const botones = [...main.querySelectorAll<HTMLButtonElement>('nav button')];
    expect(botones.some(b => b.textContent?.includes('Cuidadores'))).toBe(false);
    botones.find(b => b.textContent?.trim() === 'Animales')!.click();
    await n.fixture.whenStable(); n.detectChanges();
    expect(main.textContent).toContain('Brisa');
    expect(main.textContent).toContain('Nala');
    expect(main.textContent).not.toContain('Coco');
    expect(main.textContent).not.toContain('Registrar entrada');
    main.querySelector<HTMLButtonElement>('button[aria-label="Ver animal: Brisa"]')!.click();
    await n.fixture.whenStable(); n.detectChanges();
    expect(main.textContent).toContain('Registrar consulta');
    expect(main.textContent).not.toContain('Registrar salida');
    expect(main.textContent).not.toContain('Nuevo tratamiento');
  });
});

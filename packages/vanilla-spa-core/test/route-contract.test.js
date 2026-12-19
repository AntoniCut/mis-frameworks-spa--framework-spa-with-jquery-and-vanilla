/*
    *  ------------------------------------------------------------------------------------------------  *
    *  -----  route-contract.test.js  --  /packages/vanilla-spa-core/test/route-contract.test.js  -----  *
    *  ------------------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner y hooks de node  -----
import test, { after, before } from 'node:test';

//  -----  desmontaje del dom de jsdom compartido por la suite  -----
import { cleanupDom } from './helpers/dom.js';

//  -----  servidor estático efímero de los fixtures  -----
import { createFixtureServer } from './helpers/http-server.js';

//  -----  montaje del motor, dom de layout, eventos y espía del historial  -----
import { createSpaDom, FIXTURE_ROUTE_MODULES_BASE, mountSpa, trackHistoryReplaceState, waitForSpaEvent } from './helpers/spa.js';

//  -----  punto de entrada del paquete bajo caracterización  -----
import { spaLoaderContentHtml } from '../src/start.js';



/** @type {{ baseUrl: string, close: () => Promise<void> }} - `servidor de fixtures de la suite` */
let fixtureServer;



/** @type {VanillaSpaCoreRouteManifest[]} - `manifiesto de prueba de las rutas` */
const TEST_MANIFEST = [

    { id: 'route-a', path: '', file: 'route-a' },
    { id: 'route-b', path: 'vista-b', file: 'route-b' },
    { id: 'route-broken', path: 'roto', file: 'route-broken' },
    { id: '404NotFoundPage', path: '404', file: 'route-404' },
];



/**
 * --------------------------------------
 * -----  `silenceEngineConsole(t)`  ----
 * --------------------------------------
 * - Silencia las salidas de consola del logger del motor durante el test.
 * @param {import('node:test').TestContext} t - Contexto del test, que restaura los espías.
 * @return {void}
 */
const silenceEngineConsole = (t) => {

    //  -----  silenciar las salidas informativas del logger  -----
    t.mock.method(globalThis.console, 'log', () => {});

    //  -----  silenciar los avisos del logger  -----
    t.mock.method(globalThis.console, 'warn', () => {});
};



before(async () => {

    //  -----  levantar el servidor de fixtures en un puerto efímero  -----
    fixtureServer = await createFixtureServer();

    //  -----  publicar la base para los módulos de ruta de los fixtures  -----
    globalThis.__FIXTURE_BASE__ = fixtureServer.baseUrl;
});



after(async () => {

    //  -----  cerrar el servidor de fixtures  -----
    await fixtureServer.close();
});



test('A3 — una ruta con file route-a importa ${routeModulesBase}/route-a.js', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    silenceEngineConsole(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  navegar a la ruta root-a por su path raíz  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

    //  -----  esperar a que la ruta quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  el módulo importado es exactamente ${routeModulesBase}/route-a.js  -----
    assert.equal(globalThis.__loadedRouteModules?.at(-1), `${FIXTURE_ROUTE_MODULES_BASE}/route-a.js`);

    //  -----  la ruta pintada es el export único de route-a.js  -----
    assert.equal(detail.route.id, 'route-a');

    //  -----  el html de la vista A llegó al contenedor principal  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-a"/);
});



test('A3 — con dos exports en route-b.js gana el primer export del módulo', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    silenceEngineConsole(t);

    //  -----  esperar el evento de ruta cargada antes de navegar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  navegar a la ruta cuyo módulo tiene dos exports  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/vista-b' });

    //  -----  esperar a que la ruta quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  el módulo importado es ${routeModulesBase}/route-b.js  -----
    assert.equal(globalThis.__loadedRouteModules?.at(-1), `${FIXTURE_ROUTE_MODULES_BASE}/route-b.js`);

    //  -----  ganó el primer export por orden alfabético de exports (firstExport)  -----
    assert.equal(detail.route.id, 'route-b-first');

    //  -----  el html inyectado es el del primer export  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-b"/);

    //  -----  el html del segundo export no llegó al contenedor  -----
    assert.doesNotMatch(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-a"/);
});



test('A3 — un módulo que falla al importar entrega la 404 y no se reintenta en una segunda navegación', async (t) => {

    //  -----  montar el dom de prueba en la ruta del módulo roto  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/roto` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas informativas del logger del motor  -----
    t.mock.method(globalThis.console, 'log', () => {});

    /** @type {string[]} - `avisos de consola emitidos por el motor` */
    const warnings = [];

    //  -----  capturar los avisos del logger  -----
    t.mock.method(globalThis.console, 'warn', (/** @type {unknown[]} */ ...args) => {

        //  -----  anotar el aviso de consola  -----
        warnings.push(args.map(String).join(' '));
    });

    /** @type {string[]} - `errores de consola emitidos por el motor` */
    const errors = [];

    //  -----  capturar los errores del logger  -----
    t.mock.method(globalThis.console, 'error', (/** @type {unknown[]} */ ...args) => {

        //  -----  anotar el error de consola  -----
        errors.push(args.map(String).join(' '));
    });

    /** @type {() => string[]} - `avisos de módulo previamente roto` */
    const brokenModuleWarnings = () => warnings.filter((line) => line.includes('Módulo de ruta previamente roto'));

    /** @type {() => string[]} - `errores al importar el módulo de ruta` */
    const importErrors = () => errors.filter((line) => line.includes('Error importando módulo de ruta'));

    //  -----  esperar la primera ruta antes de arrancar  -----
    const firstLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar en la ruta cuyo módulo lanza al importarse  -----
    spaLoaderContentHtml({ routeManifest: TEST_MANIFEST, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  observar el replaceState con el que init cierra la ruta  -----
    const { settled } = trackHistoryReplaceState(t);

    //  -----  esperar a que la 404 quede pintada  -----
    const first = await firstLoad;

    //  -----  esperar a que init confirme la ruta  -----
    await settled;

    //  -----  la ruta pintada es la 404 del manifiesto  -----
    assert.equal(first.detail.route.id, '404NotFoundPage');

    //  -----  la vista 404 quedó en el contenedor principal  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-404"/);

    //  -----  el import falló una sola vez y quedó registrado  -----
    assert.equal(importErrors().length, 1);

    //  -----  el error registrado nombra el módulo roto  -----
    assert.match(importErrors()[0], /route-broken/);

    //  -----  el módulo roto se evaluó una sola vez  -----
    assert.equal(globalThis.__brokenRouteImports, 1);

    //  -----  en la primera navegación el módulo aún no estaba marcado como roto  -----
    assert.equal(brokenModuleWarnings().length, 0);

    /** @type {HTMLElement} - `contenedor principal del dom de prueba` */
    const layoutMain = /** @type {HTMLElement} */ (globalThis.document.querySelector('#layoutMain'));

    //  -----  vaciar el contenedor para observar el repintado de la segunda navegación  -----
    layoutMain.replaceChildren();

    /** @type {HTMLAnchorElement} - `enlace interno al módulo roto` */
    const link = globalThis.document.createElement('a');

    //  -----  apuntar el enlace al archivo de ruta roto  -----
    link.dataset.route = 'route-broken';

    //  -----  evitar una url de enlace real en el dom  -----
    link.href = '#';

    //  -----  añadir el enlace al documento activo  -----
    globalThis.document.body.appendChild(link);

    //  -----  esperar la segunda navegación antes de dispararla  -----
    const secondLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  navegar de nuevo a la misma ruta rota  -----
    link.click();

    //  -----  esperar a que la segunda navegación termine  -----
    const second = await secondLoad;

    //  -----  la segunda navegación vuelve a entregar la 404  -----
    assert.equal(second.detail.route.id, '404NotFoundPage');

    //  -----  la vista 404 se volvió a pintar  -----
    assert.match(layoutMain.innerHTML, /id="view-404"/);

    //  -----  el motor no volvió a intentar el import del módulo roto  -----
    assert.equal(importErrors().length, 1);

    //  -----  el módulo roto no se volvió a evaluar  -----
    assert.equal(globalThis.__brokenRouteImports, 1);

    //  -----  el motor avisó del módulo previamente roto una sola vez  -----
    assert.equal(brokenModuleWarnings().length, 1);

    //  -----  el aviso nombra el módulo roto concreto  -----
    assert.match(brokenModuleWarnings()[0], /route-broken/);
});

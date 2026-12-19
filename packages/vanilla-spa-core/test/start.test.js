/*
    *  ------------------------------------------------------------------------------  *
    *  -----  start.test.js  --  /packages/vanilla-spa-core/test/start.test.js  -----  *
    *  ------------------------------------------------------------------------------  *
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
import { spaLoaderContentHtml, start } from '../src/start.js';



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



test('A1 — start({ initSpa }) invoca el callback y no inicializa el motor', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    /** @type {number} - `veces que el motor llamó a fetch` */
    let fetchCalls = 0;

    //  -----  contar las descargas del motor sin salir a la red  -----
    t.mock.method(globalThis, 'fetch', () => {

        //  -----  anotar la descarga inesperada  -----
        fetchCalls += 1;

        //  -----  rechazar para que el fallo quede visible  -----
        return Promise.reject(new Error('fetch inesperado con initSpa'));
    });

    /** @type {string[]} - `salidas que el logger del motor escribió en consola` */
    const engineLogs = [];

    //  -----  capturar la consola: el motor imprime su banner síncrono al inicializarse  -----
    t.mock.method(globalThis.console, 'log', (/** @type {unknown[]} */ ...args) => {

        //  -----  anotar la salida de consola  -----
        engineLogs.push(args.map(String).join(' '));
    });

    /** @type {string[]} - `eventos de ruta que el motor pudiera emitir` */
    const routeEvents = [];

    //  -----  anotar cualquier evento de ruta del motor  -----
    globalThis.document.addEventListener('spa:route-loaded', () => routeEvents.push('spa:route-loaded'));

    //  -----  anotar cualquier error de carga de ruta del motor  -----
    globalThis.document.addEventListener('spa:route-load-error', () => routeEvents.push('spa:route-load-error'));

    /** - `html del documento antes de arrancar` */
    const htmlBefore = globalThis.document.documentElement.outerHTML;

    /** - `url del documento antes de arrancar` */
    const hrefBefore = globalThis.window.location.href;

    /** @type {number} - `veces que start() invocó el callback del sitio` */
    let initSpaCalls = 0;

    //  -----  arrancar con el callback del sitio y opciones de motor  -----
    start({

        /** - `callback del sitio: cuenta la llamada` */
        initSpa: () => { initSpaCalls += 1; },

        //  -----  opciones que, sin initSpa, inicializarían el motor  -----
        routeManifest: TEST_MANIFEST,
        routeModulesBase: FIXTURE_ROUTE_MODULES_BASE,
        base: '',
    });

    //  -----  esperar un turno del bucle de eventos por si el motor arrancara en diferido  -----
    await new Promise((resolve) => setImmediate(resolve));

    //  -----  el callback del sitio se invocó una sola vez  -----
    assert.equal(initSpaCalls, 1);

    //  -----  el motor no pidió nada por la red  -----
    assert.equal(fetchCalls, 0);

    //  -----  el motor no imprimió su banner de arranque  -----
    assert.deepEqual(engineLogs.filter((line) => line.includes('vanilla-spa-core')), []);

    //  -----  el dom quedó intacto  -----
    assert.equal(globalThis.document.documentElement.outerHTML, htmlBefore);

    //  -----  la url no cambió  -----
    assert.equal(globalThis.window.location.href, hrefBefore);

    //  -----  ningún evento de ruta se emitió  -----
    assert.deepEqual(routeEvents, []);
});



test('A1 — start(options) sin initSpa inicializa el motor y pinta la ruta del manifiesto', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    silenceEngineConsole(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor sin callback del sitio  -----
    start({ routeManifest: TEST_MANIFEST, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  esperar a que la ruta inicial quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta resuelta es la entrada del manifiesto para la raíz  -----
    assert.equal(detail.route.id, 'route-a');

    //  -----  el contenedor principal recibió la vista A  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-a"/);

    //  -----  la cabecera del layout recibió su componente  -----
    assert.match(globalThis.document.querySelector('#layoutHeader')?.innerHTML ?? '', /Layout de los fixtures/);

    //  -----  el título de la pestaña salió de la ruta  -----
    assert.equal(globalThis.document.title, 'Fixture — vista A');
});



test('A2 — spaLoaderContentHtml(options) inicializa el motor y pinta la ruta del path pedido', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    silenceEngineConsole(t);

    //  -----  esperar el evento de ruta cargada antes de navegar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor directamente en el path vista-b del manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/vista-b' });

    //  -----  esperar a que la ruta inicial quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta se resolvió por su path en el manifiesto  -----
    assert.equal(detail.route.id, 'route-b-first');

    //  -----  el contenedor principal recibió la vista B  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-b"/);
});



test('A2 — una ruta desconocida en init carga la 404 y confirma la url con replaceState', async (t) => {

    //  -----  montar el dom de prueba en una url fuera del manifiesto  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/no-existe` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    silenceEngineConsole(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor directamente sobre el dom activo  -----
    spaLoaderContentHtml({ routeManifest: TEST_MANIFEST, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  observar el replaceState con el que init cierra la ruta  -----
    const { calls, settled } = trackHistoryReplaceState(t);

    //  -----  esperar a que la 404 quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  esperar a que init confirme la url en el historial  -----
    const replaceArgs = await settled;

    //  -----  la ruta pintada es la 404 del manifiesto  -----
    assert.equal(detail.route.id, '404NotFoundPage');

    //  -----  la vista 404 quedó en el contenedor principal  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-404"/);

    //  -----  el historial recibió un único replaceState  -----
    assert.equal(calls.length, 1);

    //  -----  el state confirma la url desconocida, sin ruta resuelta  -----
    assert.deepEqual(replaceArgs[0], { id: null, path: '/no-existe' });

    //  -----  el replaceState se hizo sobre la misma url desconocida  -----
    assert.equal(replaceArgs[2], '/no-existe');

    //  -----  la url del documento sigue siendo la desconocida, no la de la 404  -----
    assert.equal(globalThis.window.location.pathname, '/no-existe');
});

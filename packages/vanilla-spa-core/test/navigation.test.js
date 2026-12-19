/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  navigation.test.js  --  /packages/vanilla-spa-core/test/navigation.test.js  -----  *
    *  ----------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner y hooks de node  -----
import test, { after, before } from 'node:test';

//  -----  desmontaje del dom de jsdom compartido por la suite  -----
import { cleanupDom } from './helpers/dom.js';

//  -----  servidor estático efímero de los fixtures  -----
import { createFixtureServer } from './helpers/http-server.js';

//  -----  montaje del motor, dom de layout, historial y eventos  -----
import { createSpaDom, FIXTURE_ROUTE_MODULES_BASE, mountSpa, trackHistory, waitForSpaEvent } from './helpers/spa.js';

//  -----  punto de entrada del paquete bajo caracterización  -----
import { spaLoaderContentHtml } from '../src/start.js';



/** @type {{ baseUrl: string, holdNextResponse: (pathname: string) => { requested: Promise<void>, release: () => void }, close: () => Promise<void> }} - `servidor de fixtures de la suite` */
let fixtureServer;



/** - `base de un servidor de loopback ya cerrado, para simular un error de red` */
let deadBaseUrl = '';



/** @type {VanillaSpaCoreRouteManifest[]} - `manifiesto de prueba de las rutas` */
const TEST_MANIFEST = [

    { id: 'route-a', path: '', file: 'route-a' },
    { id: 'route-b', path: 'vista-b', file: 'route-b' },
    { id: 'route-missing', path: 'missing', file: 'route-missing' },
    { id: 'route-dead-network', path: 'red-caida', file: 'route-dead-network' },
    { id: 'route-components', path: 'componentes', file: 'route-components' },
    { id: 'route-broken', path: 'roto', file: 'route-broken' },
    { id: 'route-failing', path: 'fallo', file: 'route-failing' },
    { id: '404NotFoundPage', path: '404', file: 'route-404' },
];



/**
 * --------------------------------------
 * -----  `captureConsole(t)`  ----------
 * --------------------------------------
 * - Silencia y registra las salidas de consola que usa el logger del motor.
 * @param {import('node:test').TestContext} t - Contexto del test, que restaura los espías.
 * @return {Array<{ level: 'log'|'warn'|'error', text: string }>} - `salidas registradas en orden`.
 */
const captureConsole = (t) => {

    /** @type {Array<{ level: 'log'|'warn'|'error', text: string }>} - `salidas registradas por nivel` */
    const lines = [];

    /**
     * --------------------------------
     * -----  `toText(args)`  --------
     * --------------------------------
     * - Convierte los argumentos de una llamada a consola en una línea de texto.
     * @param {unknown[]} args - Argumentos crudos de la llamada a consola.
     * @return {string} - `Línea de texto registrada`.
     */
    const toText = (args) => args.map((arg) => (arg instanceof Error ? `${arg.name}: ${arg.message}` : String(arg))).join(' ');

    //  -----  registrar y silenciar las salidas informativas  -----
    t.mock.method(globalThis.console, 'log', (/** @type {unknown[]} */ ...args) => {

        //  -----  anotar la salida informativa  -----
        lines.push({ level: 'log', text: toText(args) });
    });

    //  -----  registrar y silenciar los avisos  -----
    t.mock.method(globalThis.console, 'warn', (/** @type {unknown[]} */ ...args) => {

        //  -----  anotar el aviso  -----
        lines.push({ level: 'warn', text: toText(args) });
    });

    //  -----  registrar y silenciar los errores  -----
    t.mock.method(globalThis.console, 'error', (/** @type {unknown[]} */ ...args) => {

        //  -----  anotar el error  -----
        lines.push({ level: 'error', text: toText(args) });
    });

    //  -----  devolver las líneas registradas  -----
    return lines;
};



/**
 * ------------------------------------------------
 * -----  `consoleLines(lines, text)`  ------------
 * ------------------------------------------------
 * - Filtra las salidas de consola que contienen un texto.
 * @param {Array<{ level: string, text: string }>} lines - Salidas registradas.
 * @param {string} text - Texto a buscar en cada salida.
 * @return {Array<{ level: string, text: string }>} - `Salidas que contienen el texto`.
 */
const consoleLines = (lines, text) => lines.filter((line) => line.text.includes(text));



/** - `html del contenedor principal del dom vivo` */
const mainHtml = () => globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '';



/**
 * --------------------------------------
 * -----  `clickLink(selector)`  -------
 * --------------------------------------
 * - Dispara el clic real sobre un enlace del dom vivo.
 * @param {string} selector - Selector del enlace a pulsar.
 * @return {void}
 */
const clickLink = (selector) => {

    /** @type {HTMLElement|null} - `enlace de la vista pintada` */
    const link = /** @type {HTMLElement|null} */ (globalThis.document.querySelector(selector));

    //  -----  exigir que el enlace exista en el dom vivo  -----
    assert.ok(link, `falta el enlace ${selector} en la vista pintada`);

    //  -----  disparar el clic que escucha el motor  -----
    link.click();
};



/**
 * ------------------------------------------------
 * -----  `spyRouteLoadErrors()`  ----------------
 * ------------------------------------------------
 * - Anota la fuente de cada `spa:route-load-error` que emita el motor.
 * @return {string[]} - `Fuentes de los errores de carga notificados`.
 */
const spyRouteLoadErrors = () => {

    /** @type {string[]} - `fuentes de los errores de carga notificados` */
    const sources = [];

    //  -----  anotar cualquier error de carga que notificara el motor  -----
    globalThis.document.addEventListener('spa:route-load-error', (event) => {

        //  -----  guardar la fuente del error de carga  -----
        sources.push((/** @type {CustomEvent} */ (event)).detail.source);
    });

    //  -----  devolver el registro de fuentes  -----
    return sources;
};



before(async () => {

    //  -----  levantar el servidor de fixtures en un puerto efímero  -----
    fixtureServer = await createFixtureServer();

    //  -----  levantar un segundo servidor para cerrarlo y simular un error de red  -----
    const deadServer = await createFixtureServer();

    //  -----  guardar su base antes de cerrarlo  -----
    deadBaseUrl = deadServer.baseUrl;

    //  -----  cerrar el segundo servidor para que su puerto quede sin escuchar  -----
    await deadServer.close();

    //  -----  publicar la base del servidor de fixtures para los módulos de ruta  -----
    globalThis.__FIXTURE_BASE__ = fixtureServer.baseUrl;

    //  -----  publicar la base del puerto cerrado para el módulo de error de red  -----
    globalThis.__DEAD_FIXTURE_BASE__ = deadBaseUrl;
});



after(async () => {

    //  -----  cerrar el servidor de fixtures  -----
    await fixtureServer.close();
});



test('A4 — la vista retenida no toca el dom vivo y se inyecta al liberar la respuesta', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    //  -----  retener la respuesta de la vista A hasta que el test la libere  -----
    const hold = fixtureServer.holdNextResponse('/view-a.html');

    /** - `html del dom vivo antes de arrancar el motor` */
    const bodyBefore = globalThis.document.body.innerHTML;

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta raíz del manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

    //  -----  esperar a que la petición de la vista A llegue al servidor  -----
    await hold.requested;

    //  -----  la cabecera del layout sigue vacía mientras la vista está en vuelo  -----
    assert.equal(globalThis.document.querySelector('#layoutHeader')?.innerHTML, '');

    //  -----  el contenedor principal sigue vacío mientras la vista está en vuelo  -----
    assert.equal(globalThis.document.querySelector('#layoutMain')?.innerHTML, '');

    //  -----  el documento vivo quedó intacto durante la fase de descarga  -----
    assert.equal(globalThis.document.body.innerHTML, bodyBefore);

    //  -----  liberar la respuesta retenida  -----
    hold.release();

    //  -----  esperar a que la ruta quede pintada  -----
    await routeLoaded;

    //  -----  el contenedor principal recibió la vista A  -----
    assert.match(globalThis.document.querySelector('#layoutMain')?.innerHTML ?? '', /id="view-a"/);

    //  -----  la cabecera del layout recibió su componente  -----
    assert.match(globalThis.document.querySelector('#layoutHeader')?.innerHTML ?? '', /Layout de los fixtures/);
});



test('A4 — el html inyectado reescribe src, href, poster y srcset y no ejecuta sus scripts', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta raíz del manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

    //  -----  esperar a que la vista A quede pintada  -----
    await routeLoaded;

    //  -----  el src relativo se resolvió contra la url de la vista  -----
    assert.equal(globalThis.document.querySelector('#view-a-asset')?.getAttribute('src'), '/asset.svg');

    //  -----  el href relativo se resolvió contra la url de la vista  -----
    assert.equal(globalThis.document.querySelector('#link-view-b')?.getAttribute('href'), '/view-b.html');

    //  -----  el poster relativo se resolvió contra la url de la vista  -----
    assert.equal(globalThis.document.querySelector('#view-a-video')?.getAttribute('poster'), '/poster.jpg');

    //  -----  cada candidato del srcset se resolvió contra la url de la vista  -----
    assert.equal(globalThis.document.querySelector('#view-a-srcset')?.getAttribute('srcset'), '/asset-1x.svg 1x, /asset-2x.svg 2x');

    //  -----  el script del fragmento llegó al dom vivo como nodo  -----
    assert.ok(globalThis.document.querySelector('#layoutMain #view-a-script'));

    //  -----  el script del fragmento no se ejecutó al parsearlo ni al inyectarlo  -----
    assert.equal(globalThis.__fixtureInlineScriptRan, undefined);
});



test('A5 — una vista que responde 404 pinta el mensaje HTTP y la ruta no rechaza', async (t) => {

    //  -----  montar el dom de prueba en la ruta de la vista ausente  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/missing` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    //  -----  anotar los errores de carga que pudiera notificar el motor  -----
    const loadErrors = spyRouteLoadErrors();

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta de la vista ausente  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/missing' });

    //  -----  esperar a que la ruta de la vista ausente quede cargada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta cargada es la de la vista ausente  -----
    assert.equal(detail.route.id, 'route-missing');

    //  -----  el contenedor pinta el mensaje de error HTTP del motor  -----
    assert.equal(
        globalThis.document.querySelector('#layoutMain')?.textContent,
        'HTTP 404 Not Found — No se pudo cargar el contenido.'
    );

    //  -----  el 404 de la vista no notificó error de carga  -----
    assert.deepEqual(loadErrors, []);

    //  -----  el motor registró el fallo de carga en consola  -----
    assert.equal(consoleLines(lines, '❌ Error al cargar').length, 1);
});



test('A5 — una vista inalcanzable pinta el mensaje de error de red y la ruta no rechaza', async (t) => {

    //  -----  montar el dom de prueba en la ruta del puerto cerrado  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/red-caida` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    //  -----  anotar los errores de carga que pudiera notificar el motor  -----
    const loadErrors = spyRouteLoadErrors();

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta del puerto cerrado  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/red-caida' });

    //  -----  esperar a que la ruta del puerto cerrado quede cargada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta cargada es la del puerto cerrado  -----
    assert.equal(detail.route.id, 'route-dead-network');

    //  -----  el contenedor pinta el mensaje de error de red con la url pedida  -----
    assert.equal(
        globalThis.document.querySelector('#layoutMain')?.textContent,
        `Error de red: no se pudo conectar con ${deadBaseUrl}/view-a.html.`
    );

    //  -----  el error de red no notificó error de carga  -----
    assert.deepEqual(loadErrors, []);

    //  -----  el motor registró el fallo de carga en consola  -----
    assert.equal(consoleLines(lines, '❌ Error al cargar').length, 1);
});



test('A6 — una navegación nueva aborta la anterior, avisa del aborto y gana la última', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    //  -----  anotar los errores de carga que pudiera notificar el motor  -----
    const loadErrors = spyRouteLoadErrors();

    //  -----  esperar la ruta inicial antes de arrancar  -----
    const initialLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta raíz del manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

    //  -----  esperar a que la vista A quede pintada  -----
    await initialLoad;

    //  -----  retener la respuesta de la vista B de la primera navegación  -----
    const hold = fixtureServer.holdNextResponse('/view-b.html');

    //  -----  disparar la navegación lenta hacia la vista B  -----
    clickLink('#link-view-b');

    //  -----  esperar a que la petición lenta llegue al servidor  -----
    await hold.requested;

    //  -----  mientras la vista B está en vuelo, el contenedor sigue con la vista A  -----
    assert.match(mainHtml(), /id="view-a"/);

    //  -----  esperar la ruta de la segunda navegación antes de dispararla  -----
    const secondLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  disparar la segunda navegación con la primera todavía en vuelo  -----
    clickLink('#link-view-a');

    //  -----  esperar a que la última navegación quede pintada  -----
    const second = await secondLoad;

    //  -----  gana la última navegación  -----
    assert.equal(second.detail.route.id, 'route-a');

    //  -----  el contenedor muestra la vista de la última navegación  -----
    assert.match(mainHtml(), /id="view-a"/);

    //  -----  la vista de la navegación abortada no está en el contenedor  -----
    assert.doesNotMatch(mainHtml(), /id="view-b"/);

    //  -----  liberar la respuesta de la navegación abortada  -----
    hold.release();

    //  -----  esperar una vuelta del bucle para que el servidor termine de escribir  -----
    await new Promise((resolve) => setImmediate(resolve));

    //  -----  la respuesta liberada no pinta la vista de la navegación abortada  -----
    assert.doesNotMatch(mainHtml(), /id="view-b"/);

    //  -----  el aborto no pintó el fragmento de error HTTP  -----
    assert.doesNotMatch(mainHtml(), /No se pudo cargar el contenido/);

    //  -----  el aborto no pintó el fragmento de error de red  -----
    assert.doesNotMatch(mainHtml(), /Error de red/);

    //  -----  el motor avisó del aborto nombrando la ruta vieja  -----
    assert.equal(consoleLines(lines, '⏭️ Navegación abortada por una nueva navegación: route-b-first').length, 1);

    //  -----  el aborto no registró error de carga en consola  -----
    assert.equal(consoleLines(lines, '❌ Error al cargar').length, 0);

    //  -----  el aborto no notificó error de carga  -----
    assert.deepEqual(loadErrors, []);
});



test('A7 — init confirma la ruta inicial con replaceState y no hace pushState', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    //  -----  espiar el historial conservando su efecto real  -----
    const history = trackHistory(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  esperar el replaceState de init antes de arrancar  -----
    const replaceDone = history.waitReplace();

    //  -----  arrancar el motor directamente sobre el dom activo  -----
    spaLoaderContentHtml({ routeManifest: TEST_MANIFEST, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  esperar a que la ruta inicial quede pintada  -----
    await routeLoaded;

    //  -----  esperar el replaceState con el que init confirmó la ruta  -----
    const replaceArgs = await replaceDone;

    //  -----  init no empujó historial  -----
    assert.equal(history.pushCalls.length, 0);

    //  -----  init confirmó la ruta inicial con un único replaceState  -----
    assert.equal(history.replaceCalls.length, 1);

    //  -----  el replaceState lleva el state de la ruta inicial y su url  -----
    assert.deepEqual(replaceArgs, [{ id: 'route-a', path: '/', routeFile: 'route-a', favicon: null }, '', '/']);

    //  -----  la url del documento es la de la ruta inicial  -----
    assert.equal(globalThis.window.location.pathname, '/');
});



test('A7 — un click en un enlace inyectado hace pushState y popstate no hace pushState', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    //  -----  espiar el historial conservando su efecto real  -----
    const history = trackHistory(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const initialLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  esperar el replaceState de init antes de arrancar  -----
    const replaceDone = history.waitReplace();

    //  -----  arrancar el motor directamente sobre el dom activo  -----
    spaLoaderContentHtml({ routeManifest: TEST_MANIFEST, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  esperar a que la ruta inicial quede pintada  -----
    await initialLoad;

    //  -----  esperar a que init confirme la ruta inicial  -----
    await replaceDone;

    //  -----  la ruta inicial pintó el enlace inyectado  -----
    assert.ok(globalThis.document.querySelector('#link-view-b'));

    //  -----  init no dejó ningún pushState  -----
    assert.equal(history.pushCalls.length, 0);

    //  -----  esperar la ruta del click antes de dispararlo  -----
    const clickLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  esperar el pushState del click antes de dispararlo  -----
    const pushDone = history.waitPush();

    //  -----  disparar el click sobre el enlace inyectado  -----
    clickLink('#link-view-b');

    //  -----  esperar a que la ruta del enlace quede pintada  -----
    const clicked = await clickLoad;

    //  -----  esperar el pushState de la navegación por click  -----
    const pushArgs = await pushDone;

    //  -----  la ruta pintada es la del enlace  -----
    assert.equal(clicked.detail.route.id, 'route-b-first');

    //  -----  el click empujó una única entrada de historial  -----
    assert.equal(history.pushCalls.length, 1);

    //  -----  el state empujado nombra la ruta y su url  -----
    assert.equal(/** @type {{ id: string }} */ (pushArgs[0]).id, 'route-b-first');

    //  -----  el routeFile queda nulo porque el manifiesto usa el id route-b y el módulo exporta route-b-first  -----
    assert.deepEqual(pushArgs, [{ id: 'route-b-first', path: '/vista-b', routeFile: null, favicon: null }, '', '/vista-b']);

    //  -----  la url del documento es la empujada  -----
    assert.equal(globalThis.window.location.pathname, '/vista-b');

    //  -----  esperar la ruta del popstate antes de dispararlo  -----
    const popstateLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  simular atrás/adelante con el state que dejó init  -----
    globalThis.window.dispatchEvent(new globalThis.window.PopStateEvent('popstate', {
        state: { id: 'route-a', path: '/', routeFile: 'route-a', favicon: null },
    }));

    //  -----  esperar a que la ruta del historial quede pintada  -----
    const popped = await popstateLoad;

    //  -----  la ruta pintada por popstate es la del state  -----
    assert.equal(popped.detail.route.id, 'route-a');

    //  -----  popstate no empujó historial  -----
    assert.equal(history.pushCalls.length, 1);

    //  -----  popstate tampoco reemplazó historial  -----
    assert.equal(history.replaceCalls.length, 1);

    //  -----  la vista A quedó pintada en el contenedor principal  -----
    assert.match(mainHtml(), /id="view-a"/);
});



test('A7 — con un módulo de ruta roto, init termina en /404 con el state de la 404 y el file roto', async (t) => {

    //  -----  montar el dom de prueba en la ruta del módulo roto  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/roto` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    //  -----  espiar el historial conservando su efecto real  -----
    const history = trackHistory(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  esperar el replaceState de init antes de arrancar  -----
    const replaceDone = history.waitReplace();

    //  -----  arrancar el motor en la ruta cuyo módulo lanza al importarse  -----
    spaLoaderContentHtml({ routeManifest: TEST_MANIFEST, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  esperar a que la 404 quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  esperar el replaceState con el que init cerró la ruta  -----
    const replaceArgs = await replaceDone;

    //  -----  la ruta pintada es la 404 del manifiesto  -----
    assert.equal(detail.route.id, '404NotFoundPage');

    //  -----  la vista 404 quedó en el contenedor principal  -----
    assert.match(mainHtml(), /id="view-404"/);

    //  -----  init dejó el pathname de la 404 en la url  -----
    assert.equal(globalThis.window.location.pathname, '/404');

    //  -----  init hizo un único replaceState  -----
    assert.equal(history.replaceCalls.length, 1);

    //  -----  el replaceState lleva la 404 recién cargada y el file roto del manifiesto  -----
    assert.deepEqual(replaceArgs, [{ id: '404NotFoundPage', path: '/404', routeFile: 'route-broken', favicon: null }, '', '/404']);

    //  -----  el historial del navegador quedó con ese mismo state  -----
    assert.deepEqual(globalThis.window.history.state, { id: '404NotFoundPage', path: '/404', routeFile: 'route-broken', favicon: null });
});



test('A8 — spa:route-loaded lleva la ruta y spa:first-route-loaded se emite una sola vez', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    /** @type {unknown[]} - `detalles de cada spa:route-loaded emitido` */
    const loadedDetails = [];

    //  -----  anotar el detalle de cada ruta cargada  -----
    globalThis.document.addEventListener('spa:route-loaded', (event) => {

        //  -----  guardar el detalle del evento de ruta cargada  -----
        loadedDetails.push((/** @type {CustomEvent} */ (event)).detail);
    });

    /** @type {number} - `veces que el motor emitió spa:first-route-loaded` */
    let firstRouteEvents = 0;

    //  -----  contar los eventos de primera ruta  -----
    globalThis.document.addEventListener('spa:first-route-loaded', () => {

        //  -----  sumar un evento de primera ruta  -----
        firstRouteEvents += 1;
    });

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const initialLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta raíz del manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

    //  -----  esperar a que la ruta inicial quede pintada  -----
    const initial = await initialLoad;

    //  -----  el detalle de la ruta cargada solo trae route  -----
    assert.deepEqual(Object.keys(initial.detail), ['route']);

    //  -----  la ruta del detalle solo trae id y path  -----
    assert.deepEqual(Object.keys(initial.detail.route), ['id', 'path']);

    //  -----  el detalle de la ruta inicial trae su id y su path  -----
    assert.deepEqual(initial.detail, { route: { id: 'route-a', path: '/' } });

    //  -----  la primera ruta emitió spa:first-route-loaded una sola vez  -----
    assert.equal(firstRouteEvents, 1);

    //  -----  el motor marcó la primera ruta en la ventana  -----
    assert.equal(globalThis.window.__spaFirstRouteLoaded, true);

    //  -----  esperar la segunda navegación antes de dispararla  -----
    const secondLoad = waitForSpaEvent('spa:route-loaded');

    //  -----  navegar por click a la vista B  -----
    clickLink('#link-view-b');

    //  -----  esperar a que la vista B quede pintada  -----
    const second = await secondLoad;

    //  -----  el detalle de la segunda ruta trae su id y su path declarado  -----
    assert.deepEqual(second.detail, { route: { id: 'route-b-first', path: 'vista-b' } });

    //  -----  la segunda navegación no volvió a emitir spa:first-route-loaded  -----
    assert.equal(firstRouteEvents, 1);

    //  -----  el motor emitió un spa:route-loaded por navegación  -----
    assert.equal(loadedDetails.length, 2);
});



test('A8 — spa:route-load-error lleva id, path, source y message y emite spa:first-route-loaded si fue la primera ruta', async (t) => {

    //  -----  montar el dom de prueba en la ruta que falla  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/fallo` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    /** @type {number} - `veces que el motor emitió spa:first-route-loaded` */
    let firstRouteEvents = 0;

    //  -----  contar los eventos de primera ruta  -----
    globalThis.document.addEventListener('spa:first-route-loaded', () => {

        //  -----  sumar un evento de primera ruta  -----
        firstRouteEvents += 1;
    });

    /** @type {number} - `veces que el motor emitió spa:route-loaded` */
    let loadedEvents = 0;

    //  -----  contar los eventos de ruta cargada  -----
    globalThis.document.addEventListener('spa:route-loaded', () => {

        //  -----  sumar un evento de ruta cargada  -----
        loadedEvents += 1;
    });

    //  -----  esperar el error de carga antes de arrancar  -----
    const loadError = waitForSpaEvent('spa:route-load-error');

    //  -----  esperar el evento de primera ruta antes de arrancar  -----
    const firstRoute = waitForSpaEvent('spa:first-route-loaded');

    //  -----  arrancar el motor en la ruta que falla  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/fallo' });

    //  -----  esperar el detalle del error de carga  -----
    const { detail } = await loadError;

    //  -----  esperar el evento de primera ruta  -----
    await firstRoute;

    //  -----  el detalle del error trae id, path, source y message exactos  -----
    assert.deepEqual(detail, { id: 'route-failing', path: 'fallo', source: 'init', message: 'fixture: components ilegible' });

    //  -----  el fallo de la primera ruta emitió spa:first-route-loaded  -----
    assert.equal(firstRouteEvents, 1);

    //  -----  el motor marcó la primera ruta en la ventana  -----
    assert.equal(globalThis.window.__spaFirstRouteLoaded, true);

    //  -----  la ruta que falló no emitió spa:route-loaded  -----
    assert.equal(loadedEvents, 0);

    //  -----  el motor registró el error de carga en consola  -----
    assert.equal(consoleLines(lines, 'Error cargando ruta SPA').length, 1);
});



test('A9 — una entrada de components con url undefined oculta y vacía su contenedor', async (t) => {

    //  -----  montar el dom de prueba en la ruta con components  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/componentes` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    /** @type {HTMLElement} - `pie del layout del dom de prueba` */
    const footer = /** @type {HTMLElement} */ (globalThis.document.querySelector('#layoutFooter'));

    //  -----  dar contenido previo al contenedor que la ruta va a ocultar  -----
    footer.innerHTML = '<p id="footer-previo">Pie previo de la prueba</p>';

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta con components  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/componentes' });

    //  -----  esperar a que la ruta con components quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta pintada es la de los components  -----
    assert.equal(detail.route.id, 'route-components');

    //  -----  la entrada sin url ocultó su contenedor  -----
    assert.equal(footer.style.display, 'none');

    //  -----  la entrada sin url vació su contenedor  -----
    assert.equal(footer.innerHTML, '');

    //  -----  el contenido previo del contenedor ya no está en el dom  -----
    assert.equal(globalThis.document.querySelector('#footer-previo'), null);

    //  -----  el componente con url real quedó visible  -----
    assert.equal(/** @type {HTMLElement} */ (globalThis.document.querySelector('#layoutHeader')).style.display, '');

    //  -----  el componente con url real inyectó su fragmento  -----
    assert.match(globalThis.document.querySelector('#layoutHeader')?.innerHTML ?? '', /Layout de los fixtures/);

    //  -----  la vista de la ruta quedó pintada  -----
    assert.match(mainHtml(), /id="view-a"/);

    //  -----  el motor avisó del componente ignorado  -----
    assert.equal(consoleLines(lines, '⏭️ Componente "#layoutFooter" ignorado (url undefined). Se ocultará.').length, 1);
});



test('A9 — una ruta sin el elemento navbar pinta la vista y avisa sin romper', async (t) => {

    //  -----  montar el dom de prueba apuntando al servidor de fixtures  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    //  -----  anotar los errores de carga que pudiera notificar el motor  -----
    const loadErrors = spyRouteLoadErrors();

    //  -----  el dom de la prueba no trae navbar  -----
    assert.equal(globalThis.document.querySelector('.navbar__container'), null);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la ruta raíz del manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/' });

    //  -----  esperar a que la ruta quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta terminó sin error aunque faltara el navbar  -----
    assert.equal(detail.route.id, 'route-a');

    //  -----  la vista quedó pintada en el contenedor principal  -----
    assert.match(mainHtml(), /id="view-a"/);

    //  -----  el motor avisó del fallo del navbar  -----
    assert.equal(consoleLines(lines, 'actionsNavbar falló').length, 1);

    //  -----  la falta de navbar no notificó error de carga  -----
    assert.deepEqual(loadErrors, []);
});



test('A10 — sin ruta 404 en el manifiesto, init avisa y no rompe', async (t) => {

    //  -----  montar el dom de prueba en una url fuera del manifiesto  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/no-existe` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar y registrar las salidas del logger del motor  -----
    const lines = captureConsole(t);

    /** @type {VanillaSpaCoreRouteManifest[]} - `manifiesto sin entrada 404` */
    const manifestWithout404 = TEST_MANIFEST.filter((entry) => entry.id !== '404NotFoundPage');

    //  -----  espiar el historial conservando su efecto real  -----
    const history = trackHistory(t);

    //  -----  esperar el replaceState de init antes de arrancar  -----
    const replaceDone = history.waitReplace();

    /** @type {number} - `veces que el motor emitió spa:route-loaded` */
    let loadedEvents = 0;

    //  -----  contar los eventos de ruta cargada  -----
    globalThis.document.addEventListener('spa:route-loaded', () => {

        //  -----  sumar un evento de ruta cargada  -----
        loadedEvents += 1;
    });

    /** @type {number} - `veces que el motor emitió spa:route-load-error` */
    let errorEvents = 0;

    //  -----  contar los eventos de error de carga  -----
    globalThis.document.addEventListener('spa:route-load-error', () => {

        //  -----  sumar un evento de error de carga  -----
        errorEvents += 1;
    });

    //  -----  arrancar el motor con el manifiesto sin 404  -----
    spaLoaderContentHtml({ routeManifest: manifestWithout404, routeModulesBase: FIXTURE_ROUTE_MODULES_BASE, base: '' });

    //  -----  esperar a que init cierre con su replaceState  -----
    await replaceDone;

    //  -----  init dejó la url desconocida tal cual  -----
    assert.equal(globalThis.window.location.pathname, '/no-existe');

    //  -----  el historial quedó con el state sin ruta  -----
    assert.deepEqual(globalThis.window.history.state, { id: null, path: '/no-existe' });

    //  -----  no se pintó nada en el contenedor principal  -----
    assert.equal(mainHtml(), '');

    //  -----  el motor avisó de la falta de ruta 404  -----
    assert.equal(consoleLines(lines, 'No existe ruta 404 configurada (source: init).').length, 1);

    //  -----  el aviso salió por el nivel de error del logger  -----
    assert.equal(consoleLines(lines, 'No existe ruta 404 configurada').filter((line) => line.level === 'error').length, 1);

    //  -----  el arranque no registró un fallo no controlado  -----
    assert.equal(consoleLines(lines, 'Error inicializando vanilla-spa-core').length, 0);

    //  -----  no se emitió ningún evento de ruta cargada  -----
    assert.equal(loadedEvents, 0);

    //  -----  no se emitió ningún evento de error de carga  -----
    assert.equal(errorEvents, 0);
});



test('A10 — con la ruta 404 en el manifiesto, init pinta la vista 404', async (t) => {

    //  -----  montar el dom de prueba en una url fuera del manifiesto  -----
    createSpaDom({ url: `${fixtureServer.baseUrl}/no-existe` });

    //  -----  desmontar el dom al terminar el test  -----
    t.after(() => cleanupDom());

    //  -----  silenciar las salidas del logger del motor  -----
    captureConsole(t);

    //  -----  esperar el evento de ruta cargada antes de arrancar  -----
    const routeLoaded = waitForSpaEvent('spa:route-loaded');

    //  -----  arrancar el motor en la url desconocida con la 404 en el manifiesto  -----
    mountSpa({ routeManifest: TEST_MANIFEST, url: '/no-existe' });

    //  -----  esperar a que la 404 quede pintada  -----
    const { detail } = await routeLoaded;

    //  -----  la ruta resuelta es la 404 del manifiesto  -----
    assert.equal(detail.route.id, '404NotFoundPage');

    //  -----  la vista 404 quedó pintada en el contenedor principal  -----
    assert.match(mainHtml(), /id="view-404"/);
});

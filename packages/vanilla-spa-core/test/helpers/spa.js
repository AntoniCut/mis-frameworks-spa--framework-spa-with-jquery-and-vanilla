/*
    *  ------------------------------------------------------------------------  *
    *  -----  spa.js  --  /packages/vanilla-spa-core/test/helpers/spa.js  -----  *
    *  ------------------------------------------------------------------------  *
*/



//  -----  motor vanilla bajo caracterización  -----
import { spaLoaderContentHtml } from '../../src/start.js';

//  -----  dom de jsdom compartido por la suite  -----
import { createDom } from './dom.js';



/** - `base de los módulos de ruta de los fixtures` */
export const FIXTURE_ROUTE_MODULES_BASE = new URL('../fixtures/routes', import.meta.url).href;



/** - `html del dom de prueba: contenedores del layout que rellena el motor` */
const SPA_FIXTURE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>vanilla-spa-core rutas</title>
</head>
<body>
    <div id="spa-root">
        <header id="layoutHeader"></header>
        <main id="layoutMain"></main>
        <footer id="layoutFooter"></footer>
    </div>
</body>
</html>`;



/**
 * ----------------------------------------------
 * -----  `createSpaDom({ url })`  --------------
 * ----------------------------------------------
 * - Monta el dom de jsdom con los contenedores de layout que el motor rellena.
 * @param {{ url?: string }} [options={}] - Url inicial del documento de prueba.
 * @return {import('jsdom').JSDOM} - `dom de prueba ya montado`.
 */
export const createSpaDom = ({ url = 'http://127.0.0.1/' } = {}) => {

    //  -----  construir el dom con los contenedores del layout  -----
    return createDom(SPA_FIXTURE_HTML, { url });
};



/**
 * -----------------------------------------------------------
 * -----  `mountSpa({ routeManifest, url, ... })  ------------
 * -----------------------------------------------------------
 * - Fija la url de la navegación inicial y arranca el motor sobre el dom activo.
 * @param {{ routeManifest?: VanillaSpaCoreRouteManifest[], url?: string, routeModulesBase?: string, base?: string }} [options={}] - Configuración del montaje.
 * @return {void}
 */
export const mountSpa = ({ routeManifest = [], url = '/', routeModulesBase = FIXTURE_ROUTE_MODULES_BASE, base = '' } = {}) => {

    //  -----  fijar la url desde la que navega el motor  -----
    globalThis.window.history.replaceState({}, '', url);

    //  -----  inicializar el motor con las opciones del montaje  -----
    spaLoaderContentHtml({
        routeManifest,
        routeModulesBase,
        base,
    });
};



/**
 * ------------------------------------------------
 * -----  `trackHistoryReplaceState(t)`  ---------
 * ------------------------------------------------
 * - Observa el `replaceState` con el que `init()` confirma la ruta inicial.
 * - Debe instalarse después de `mountSpa()`: el montaje ya usó `replaceState`.
 * @param {import('node:test').TestContext} t - Contexto del test, que restaura el espía.
 * @return {{ calls: Array<Parameters<History['replaceState']>>, settled: Promise<Parameters<History['replaceState']>> }} - `Llamadas observadas y espera del próximo replaceState`.
 */
export const trackHistoryReplaceState = (t) => {

    /** @type {Array<Parameters<History['replaceState']>>} - `argumentos de cada replaceState observado` */
    const calls = [];

    /** @type {(args: Parameters<History['replaceState']>) => void} - `resolución de la espera, asignada por la promesa` */
    let resolveSettled = () => {};

    /** @type {Promise<Parameters<History['replaceState']>>} - `promesa que se resuelve en el próximo replaceState` */
    const settled = new Promise((resolve) => { resolveSettled = resolve; });

    /** - `replaceState original del history activo` */
    const originalReplaceState = globalThis.window.history.replaceState.bind(globalThis.window.history);

    //  -----  espiar replaceState conservando su efecto real  -----
    t.mock.method(globalThis.window.history, 'replaceState', (/** @type {Parameters<History['replaceState']>} */ ...args) => {

        //  -----  anotar los argumentos del replaceState  -----
        calls.push(args);

        //  -----  aplicar el cambio de historial real  -----
        originalReplaceState(...args);

        //  -----  avisar que la ruta quedó confirmada  -----
        resolveSettled(args);
    });

    //  -----  devolver las llamadas observadas y la espera  -----
    return { calls, settled };
};



/**
 * ------------------------------------------
 * -----  `trackHistory(t)`  ---------------
 * ------------------------------------------
 * - Espía `pushState` y `replaceState` conservando su efecto real sobre el historial.
 * - Debe instalarse después de `createSpaDom()` y antes de montar el motor.
 * @param {import('node:test').TestContext} t - Contexto del test, que restaura los espías.
 * @return {{ pushCalls: Array<Parameters<History['pushState']>>, replaceCalls: Array<Parameters<History['replaceState']>>, waitPush: () => Promise<Parameters<History['pushState']>>, waitReplace: () => Promise<Parameters<History['replaceState']>> }} - `Llamadas observadas y esperas del próximo cambio de historial`.
 */
export const trackHistory = (t) => {

    /** @type {Array<Parameters<History['pushState']>>} - `argumentos de cada pushState observado` */
    const pushCalls = [];

    /** @type {Array<Parameters<History['replaceState']>>} - `argumentos de cada replaceState observado` */
    const replaceCalls = [];

    /** @type {Array<(args: Parameters<History['pushState']>) => void>} - `esperas pendientes del próximo pushState` */
    const pushWaiters = [];

    /** @type {Array<(args: Parameters<History['replaceState']>) => void>} - `esperas pendientes del próximo replaceState` */
    const replaceWaiters = [];

    /** - `pushState original del history activo` */
    const originalPushState = globalThis.window.history.pushState.bind(globalThis.window.history);

    /** - `replaceState original del history activo` */
    const originalReplaceState = globalThis.window.history.replaceState.bind(globalThis.window.history);

    //  -----  espiar pushState conservando su efecto real  -----
    t.mock.method(globalThis.window.history, 'pushState', (/** @type {Parameters<History['pushState']>} */ ...args) => {

        //  -----  anotar los argumentos del pushState  -----
        pushCalls.push(args);

        //  -----  aplicar el cambio de historial real  -----
        originalPushState(...args);

        //  -----  resolver las esperas pendientes del pushState  -----
        for (const resolvePush of pushWaiters.splice(0))
            //  -----  avisar a la espera con los argumentos observados  -----
            resolvePush(args);
    });

    //  -----  espiar replaceState conservando su efecto real  -----
    t.mock.method(globalThis.window.history, 'replaceState', (/** @type {Parameters<History['replaceState']>} */ ...args) => {

        //  -----  anotar los argumentos del replaceState  -----
        replaceCalls.push(args);

        //  -----  aplicar el cambio de historial real  -----
        originalReplaceState(...args);

        //  -----  resolver las esperas pendientes del replaceState  -----
        for (const resolveReplace of replaceWaiters.splice(0))
            //  -----  avisar a la espera con los argumentos observados  -----
            resolveReplace(args);
    });

    //  -----  devolver las llamadas observadas y las esperas  -----
    return {
        pushCalls,
        replaceCalls,

        /** - `espera del próximo pushState con sus argumentos` */
        waitPush: () => new Promise((resolve) => { pushWaiters.push(resolve); }),

        /** - `espera del próximo replaceState con sus argumentos` */
        waitReplace: () => new Promise((resolve) => { replaceWaiters.push(resolve); }),
    };
};



/**
 * ------------------------------------
 * -----  `waitForSpaEvent(name)`  ---
 * ------------------------------------
 * - Espera un único evento del motor sobre el documento activo.
 * @param {string} name - Nombre del evento (`spa:route-loaded`, `spa:route-load-error`, ...).
 * @return {Promise<{ detail: any }>} - `detalle del evento recibido`.
 */
export const waitForSpaEvent = (name) => {

    //  -----  devolver la promesa que se resuelve con el evento  -----
    return new Promise((resolve) => {

        //  -----  escuchar el evento una sola vez  -----
        globalThis.document.addEventListener(name, (event) => {

            //  -----  resolver con el detalle publicado por el motor  -----
            resolve({ detail: (/** @type {CustomEvent} */ (event)).detail });
        }, { once: true });
    });
};

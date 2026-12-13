/*
    *  -----------------------------------------------------------------------  *
    *  -----  spa.js  --  /packages/jquery-spa-core/test/helpers/spa.js  -----  *
    *  -----------------------------------------------------------------------  *
*/



//  -----  registro del plugin SPA v6 bajo caracterización  -----
import { spaWithMethodLoadFromJQueryPlugins } from '../../src/plugins/spa-with-method-load-from-jquery/v6/jquery.spa-with-method-load-from-jquery.js';



//  -----  jQuery del workspace, resuelto desde la raíz del monorepo  -----
const JQUERY_MODULE_URL = new URL('../../../../node_modules/jquery/dist-module/jquery.module.min.js', import.meta.url);



/** - `base de los módulos de ruta de los fixtures` */
export const FIXTURE_ROUTE_MODULES_BASE = new URL('../fixtures/routes', import.meta.url).href;



/** @type {number} - `instancias de jQuery importadas en el proceso` */
let jqueryInstances = 0;



/**
 * -----------------------------
 * -----  `installJQuery()`  ---
 * -----------------------------
 * - Importa jQuery 4 desde `node_modules` sobre el window activo.
 * - Cada llamada importa una instancia nueva, atada al window del momento.
 * @async
 * @return {Promise<LabJQuery>} - `jQuery instalado en el window`.
 */
export const installJQuery = async () => {

    //  -----  contar la instancia para no reutilizar el módulo cacheado  -----
    jqueryInstances += 1;

    //  -----  importar el módulo de jQuery con una url distinta por instancia  -----
    
    //  -----  el especificador es una url calculada: sin anotar, el import dinámico cae en any  -----
    /** @type {{ default: LabJQuery }} - `módulo de jQuery de esta instancia` */
    const jqueryModule = /** @type {{ default: LabJQuery }} */ (await import(`${JQUERY_MODULE_URL.href}?instancia=${jqueryInstances}`));

    /** @type {LabJQuery} - `jQuery de esta instancia` */
    const $ = jqueryModule.default;

    //  -----  publicar jQuery en el window activo  -----
    
    /** - `window de la prueba, sin tipos de jQuery propios` */
    const testWindow = /** @type {LabWindow} */ (/** @type {unknown} */ (globalThis.window));
    testWindow.jQuery = $;
    testWindow.$ = $;

    //  -----  devolver la instancia instalada  -----
    return $;
};



/**
 * --------------------------------
 * -----  `registerSpaPlugin()`  ---
 * --------------------------------
 * - Registra `$.fn.spaWithMethodLoadFromJQuery` en el jQuery global.
 * @return {void}
 */
export const registerSpaPlugin = () => {

    //  -----  ejecutar el registro del plugin v5  -----
    spaWithMethodLoadFromJQueryPlugins();
};



/**
 * -------------------------------------------------------
 * -----  `mountSpa({ routeManifest, url, ... })`  -------
 * -------------------------------------------------------
 * - Fija la url de la navegación inicial y aplica el plugin sobre el contenedor.
 * @param {{ routeManifest: RouteManifest[], url?: string, routeModulesBase?: string, base?: string }} options - Configuración del montaje.
 * @return {void}
 */
export const mountSpa = ({ routeManifest, url = '/', routeModulesBase = FIXTURE_ROUTE_MODULES_BASE, base = '' }) => {

    //  -----  fijar la url desde la que navega el plugin  -----
    globalThis.window.history.replaceState({}, '', url);

    //  -----  aplicar el plugin sobre el contenedor de prueba  -----
    globalThis.window.jQuery('#spa-root').spaWithMethodLoadFromJQuery({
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
 * @return {Promise<void>} - `Se resuelve cuando init confirma la ruta en el historial`.
 */
export const trackHistoryReplaceState = (t) => {

    /** @type {() => void} - `resolución de la espera` */
    let resolveSettled;

    /** @type {Promise<void>} - `promesa que se resuelve en el próximo replaceState` */
    const settled = new Promise((resolve) => { resolveSettled = resolve; });

    /** - `replaceState original del history activo` */
    const originalReplaceState = globalThis.window.history.replaceState.bind(globalThis.window.history);

    //  -----  espiar replaceState conservando su efecto real  -----
    t.mock.method(globalThis.window.history, 'replaceState', (/** @type {Parameters<History['replaceState']>} */ ...args) => {

        //  -----  aplicar el cambio de historial real  -----
        originalReplaceState(...args);

        //  -----  avisar que la ruta quedó confirmada  -----
        resolveSettled();
    });

    //  -----  devolver la espera del cierre de init  -----
    return settled;
};



/**
 * ------------------------------------
 * -----  `waitForSpaEvent(name)`  ---
 * ------------------------------------
 * - Espera un único evento del plugin sobre el documento activo.
 * @param {string} name - Nombre del evento (`spa:route-loaded`, `spa:route-load-error`, ...).
 * @return {Promise<{ detail: any }>} - `detalle del evento recibido`.
 */
export const waitForSpaEvent = (name) => {

    //  -----  devolver la promesa que se resuelve con el evento  -----
    return new Promise((resolve) => {

        //  -----  escuchar el evento una sola vez  -----
        globalThis.document.addEventListener(name, (event) => {

            //  -----  resolver con el detalle publicado por el plugin  -----
            resolve({ detail: (/** @type {CustomEvent} */ (event)).detail });
        }, { once: true });
    });
};

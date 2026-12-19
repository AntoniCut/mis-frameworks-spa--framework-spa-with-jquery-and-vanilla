/*
    *  ------------------------------------------------------------------------  *
    *  -----  spa.js  --  /packages/vanilla-spa-core/test/helpers/spa.js  -----  *
    *  ------------------------------------------------------------------------  *
*/



//  -----  motor vanilla bajo caracterización  -----
import { spaLoaderContentHtml } from '../../src/start.js';



/** - `base de los módulos de ruta de los fixtures` */
export const FIXTURE_ROUTE_MODULES_BASE = new URL('../fixtures/routes', import.meta.url).href;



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

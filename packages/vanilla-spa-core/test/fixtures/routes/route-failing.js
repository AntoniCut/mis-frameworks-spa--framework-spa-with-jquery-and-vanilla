/*
    *  ----------------------------------------------------------------------------------------------------  *
    *  -----  route-failing.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-failing.js  -----  *
    *  ----------------------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * -------------------------------------------
 * -----  `routeFailing`  -------------------
 * -------------------------------------------
 * - Ruta de fixture cuyo `components` lanza al leerse: camino real de fallo de la primera ruta.
 * @type {VanillaSpaCoreRoute}
 */
export const routeFailing = /** @type {VanillaSpaCoreRoute} */ (/** @type {unknown} */ ({

    id: 'route-failing',
    path: 'fallo',
    pageTitle: 'Fixture — ruta que falla',
    headerTitle: '',
    favicon: '',
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,

    /** - `components ilegible: el motor falla al precargar la ruta` */
    get components() {

        //  -----  lanzar el error controlado del fixture  -----
        throw new Error('fixture: components ilegible');
    },
}));

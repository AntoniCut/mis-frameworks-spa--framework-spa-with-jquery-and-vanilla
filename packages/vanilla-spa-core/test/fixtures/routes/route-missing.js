/*
    *  ----------------------------------------------------------------------------------------------------  *
    *  -----  route-missing.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-missing.js  -----  *
    *  ----------------------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * -------------------------------------------
 * -----  `routeMissing`  -------------------
 * -------------------------------------------
 * - Ruta de fixture cuya vista no existe: el servidor de fixtures responde 404.
 * @type {VanillaSpaCoreRoute}
 */
export const routeMissing = {

    id: 'route-missing',
    path: 'missing',
    pageTitle: 'Fixture — vista ausente',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  pedir una vista que el servidor de fixtures no tiene  -----
        '#layoutMain': `${fixtureBase}/view-missing.html`,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};

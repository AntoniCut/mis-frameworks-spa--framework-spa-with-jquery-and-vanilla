/*
    *  --------------------------------------------------------------------------------------------------------------  *
    *  -----  route-dead-network.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-dead-network.js  -----  *
    *  --------------------------------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



/** - `base de un servidor de loopback ya cerrado, publicada por el test` */
const deadBase = globalThis.__DEAD_FIXTURE_BASE__ ?? '';



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * ------------------------------------------------
 * -----  `routeDeadNetwork`  --------------------
 * ------------------------------------------------
 * - Ruta de fixture cuya vista apunta a un puerto de loopback cerrado: error de red.
 * @type {VanillaSpaCoreRoute}
 */
export const routeDeadNetwork = {

    id: 'route-dead-network',
    path: 'red-caida',
    pageTitle: 'Fixture — error de red',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  pedir la vista a un puerto que ya no escucha  -----
        '#layoutMain': `${deadBase}/view-a.html`,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};

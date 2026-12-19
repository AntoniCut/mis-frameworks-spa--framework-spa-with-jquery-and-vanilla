/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  route-a.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-a.js  -----  *
    *  ----------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * -------------------------
 * -----  `routeA`  -------
 * -------------------------
 * - Ruta de fixture con un único export.
 * @type {VanillaSpaCoreRoute}
 */
export const routeA = {

    id: 'route-a',
    path: '',
    pageTitle: 'Fixture — vista A',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  inyectar la cabecera del layout  -----
        '#layoutHeader': `${fixtureBase}/components/layout.html`,

        //  -----  inyectar la vista A en el contenedor principal  -----
        '#layoutMain': `${fixtureBase}/view-a.html`,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};

/*
    *  --------------------------------------------------------------------------------------------  *
    *  -----  route-404.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-404.js  -----  *
    *  --------------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * ---------------------------
 * -----  `route404`  -------
 * ---------------------------
 * - Ruta 404 de fixture: `findNotFoundRoute` la encuentra por id y por path.
 * @type {VanillaSpaCoreRoute}
 */
export const route404 = {

    id: '404NotFoundPage',
    path: '404',
    pageTitle: 'Fixture — vista 404',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  inyectar la cabecera del layout  -----
        '#layoutHeader': `${fixtureBase}/components/layout.html`,

        //  -----  inyectar la vista 404 en el contenedor principal  -----
        '#layoutMain': `${fixtureBase}/view-404.html`,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};

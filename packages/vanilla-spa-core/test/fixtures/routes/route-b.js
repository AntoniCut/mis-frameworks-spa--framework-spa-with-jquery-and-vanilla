/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  route-b.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-b.js  -----  *
    *  ----------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * --------------------------------
 * -----  `firstExport`  ---------
 * --------------------------------
 * - Primer export del módulo: el motor lo toma como ruta.
 * @type {VanillaSpaCoreRoute}
 */
export const firstExport = {

    id: 'route-b-first',
    path: 'vista-b',
    pageTitle: 'Fixture — primer export',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  inyectar la cabecera del layout  -----
        '#layoutHeader': `${fixtureBase}/components/layout.html`,

        //  -----  inyectar la vista B en el contenedor principal  -----
        '#layoutMain': `${fixtureBase}/view-b.html`,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};



/**
 * ---------------------------------
 * -----  `secondExport`  --------
 * ---------------------------------
 * - Segundo export del módulo: debe quedar ignorado.
 * @type {VanillaSpaCoreRoute}
 */
export const secondExport = {

    id: 'route-b-second',
    path: 'vista-b',
    pageTitle: 'Fixture — segundo export',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  inyectar la cabecera del layout  -----
        '#layoutHeader': `${fixtureBase}/components/layout.html`,

        //  -----  inyectar la vista A si el motor tomara el segundo export  -----
        '#layoutMain': `${fixtureBase}/view-a.html`,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};

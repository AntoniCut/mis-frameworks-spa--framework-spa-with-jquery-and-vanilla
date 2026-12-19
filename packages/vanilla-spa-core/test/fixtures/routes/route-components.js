/*
    *  ----------------------------------------------------------------------------------------------------------  *
    *  -----  route-components.js  --  /packages/vanilla-spa-core/test/fixtures/routes/route-components.js  -----  *
    *  ----------------------------------------------------------------------------------------------------------  *
*/


//  -----  tipos de ruta del paquete  -----
/// <reference path="../../../types/vanilla-spa-core-route.d.js" />



/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar la url del módulo evaluado para atribuir el import del motor  -----
(globalThis.__loadedRouteModules ??= []).push(import.meta.url);



/**
 * ----------------------------------------------
 * -----  `routeComponents`  --------------------
 * ----------------------------------------------
 * - Ruta de fixture con un componente real, la vista y una entrada con url ausente.
 * @type {VanillaSpaCoreRoute}
 */
export const routeComponents = {

    id: 'route-components',
    path: 'componentes',
    pageTitle: 'Fixture — ruta con components',
    headerTitle: '',
    favicon: '',
    components: {

        //  -----  inyectar la cabecera del layout  -----
        '#layoutHeader': `${fixtureBase}/components/layout.html`,

        //  -----  inyectar la vista A en el contenedor principal  -----
        '#layoutMain': `${fixtureBase}/view-a.html`,

        //  -----  url ausente: el motor oculta y vacía el contenedor del pie  -----
        '#layoutFooter': undefined,
    },
    pagesComponents: null,
    MarkdownShikiHtml: null,
    styles: null,
    scripts: null,
};

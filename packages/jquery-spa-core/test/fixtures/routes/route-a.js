/*
    *  ---------------------------------------------------------------------------------------  *
    *  -----  route-a.js  --  /packages/jquery-spa-core/test/fixtures/routes/route-a.js  -----  *
    *  ---------------------------------------------------------------------------------------  *
*/


/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar el módulo importado para atribuir el import del plugin  -----
(globalThis.__loadedRouteModules ??= []).push('route-a');



/**
 * -------------------------------
 * -----  `routeA`  ------------
 * -------------------------------
 * - Ruta de fixture con un único export.
 * @type {Route}
 */
export const routeA = {

    id: 'route-a',
    path: '/',
    pageTitle: 'Fixture — vista A',
    headerTitle: '',
    favicon: '',
    styles: null,
    scripts: null,
    components: {

        //  -----  inyectar la vista A en el contenedor principal  -----
        '#main': `${fixtureBase}/view-a.html`,
    },
};

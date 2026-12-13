/*
    *  ---------------------------------------------------------------------------------------  *
    *  -----  route-b.js  --  /packages/jquery-spa-core/test/fixtures/routes/route-b.js  -----  *
    *  ---------------------------------------------------------------------------------------  *
*/


/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



//  -----  anotar el módulo importado para atribuir el import del plugin  -----
(globalThis.__loadedRouteModules ??= []).push('route-b');



/**
 * ------------------------------------------
 * -----  `firstExport`  -------------------
 * ------------------------------------------
 * - Primer export del módulo: el plugin lo toma como ruta.
 * @type {Route}
 */
export const firstExport = {

    id: 'route-b-first',
    path: '/route-b',
    pageTitle: 'Fixture — primer export',
    headerTitle: '',
    favicon: '',
    styles: null,
    scripts: null,
    components: {

        //  -----  inyectar la vista B en el contenedor principal  -----
        '#main': `${fixtureBase}/view-b.html`,
    },
};



/**
 * ------------------------------------------
 * -----  `secondExport`  ------------------
 * ------------------------------------------
 * - Segundo export del módulo: debe quedar ignorado.
 * @type {Route}
 */
export const secondExport = {

    id: 'route-b-second',
    path: '/route-b',
    pageTitle: 'Fixture — segundo export',
    headerTitle: '',
    favicon: '',
    styles: null,
    scripts: null,
    components: {

        //  -----  inyectar la vista A si el plugin tomara el segundo export  -----
        '#main': `${fixtureBase}/view-a.html`,
    },
};

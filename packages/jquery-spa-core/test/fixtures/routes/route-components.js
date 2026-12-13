/*
    *  ---------------------------------------------------------------------------------------------------------  *
    *  -----  route-components.js  --  /packages/jquery-spa-core/test/fixtures/routes/route-components.js  -----  *
    *  ---------------------------------------------------------------------------------------------------------  *
*/


/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



/**
 * ----------------------------------------------
 * -----  `routeComponents`  -------------------
 * ----------------------------------------------
 * - Ruta de fixture con los tres tipos de entrada de `components`:
 *   una vista, un fragmento de layout y una entrada sin url (oculta y vacía).
 * @type {Route}
 */
export const routeComponents = {

    id: 'route-components',
    path: '/components',
    pageTitle: 'Fixture — ruta con components',
    headerTitle: '',
    favicon: '',
    styles: null,
    scripts: null,
    components: {

        //  -----  inyectar la vista A en el contenedor principal  -----
        '#main': `${fixtureBase}/view-a.html`,

        //  -----  inyectar el fragmento de layout en su hueco  -----
        '#layout-slot': `${fixtureBase}/components/layout.html`,

        //  -----  entrada con url falsa: el plugin oculta y vacía su contenedor  -----
        //  -----  el runtime admite la url falsa aunque `RouteComponents` solo declare `string|undefined`  -----
        '#layout-footer': /** @type {any} */ (null),
    },
};

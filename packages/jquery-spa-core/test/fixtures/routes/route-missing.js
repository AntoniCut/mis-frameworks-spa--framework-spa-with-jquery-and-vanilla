/*
    *  ---------------------------------------------------------------------------------------------------  *
    *  -----  route-missing.js  --  /packages/jquery-spa-core/test/fixtures/routes/route-missing.js  -----  *
    *  ---------------------------------------------------------------------------------------------------  *
*/


/** - `base del servidor de fixtures publicada por el test` */
const fixtureBase = globalThis.__FIXTURE_BASE__ ?? '';



/**
 * -------------------------------------------
 * -----  `routeMissing`  -------------------
 * -------------------------------------------
 * - Ruta de fixture cuya vista no existe: el servidor responde 404 a la vista.
 * @type {Route}
 */
export const routeMissing = {

    id: 'route-missing',
    path: '/missing',
    pageTitle: 'Fixture — vista ausente',
    headerTitle: '',
    favicon: '',
    styles: null,
    scripts: null,
    components: {

        //  -----  pedir una vista que el servidor de fixtures no tiene  -----
        '#main': `${fixtureBase}/view-missing.html`,
    },
};

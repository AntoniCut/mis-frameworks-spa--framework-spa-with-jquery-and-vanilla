/*
    *  -----------------------------------------------------  *
    *  -----  spa.js  --  /src/engines/vanilla/spa.js  -----  *
    *  -----------------------------------------------------  *
*/


import { base } from '../../routes/paths.js';
import { routeManifest } from '../../routes/route-manifest.js';
import { spaLoaderContentHtml } from '@antonydevtech/vanilla-spa-core';

//  -----  logger de desarrollo del sitio  -----
import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del arranque del motor vanilla` */
const log = createLogger({
    scope: 'site/engines/vanilla',
    version: '1.0.0',
});



/**
 *  -------------------
 *  ----- `spa()` -----
 *  -------------------
 *
 * - Inicializa la lógica SPA con el motor vanilla, sin jQuery.
 * - Configura las rutas del proyecto y las pasa a `spaLoaderContentHtml`.
 * - Se encarga únicamente de:
 *   -   ✔ cargar las rutas
 *   -   ✔ pasar la configuración al motor
 *   -   ✔ inicializar la SPA
 */
export const spa = () => {

    //  -----  avisar que se ha cargado el archivo spa.js  -----
    log.section('spa.js cargado (vanilla)');

    //  -----  inicializar el motor con el manifiesto y la base del proyecto  -----
    spaLoaderContentHtml({
        routeManifest,
        routeModulesBase: `${base}/app/routes`,
        base,
    });

};

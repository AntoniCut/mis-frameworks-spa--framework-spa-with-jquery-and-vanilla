/*
    *  ----------------------------------------------------  *
    *  -----  spa.js  --  /src/engines/jquery/spa.js  -----  *
    *  ----------------------------------------------------  *
*/


import { base } from '../../routes/paths.js';
import { routeManifest } from '../../routes/route-manifest.js';
import { loadJQueryUILib } from '@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js';

//  -----  logger de desarrollo del sitio  -----
import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del arranque del motor jquery` */
const log = createLogger({
    scope: 'site/engines/jquery',
    version: '1.0.0',
});



/**
 *  -------------------
 *  ----- `spa()` -----
 *  -------------------
 * 
 * - Inicializa la lógica SPA usando jQuery.
 * - Configura las rutas del proyecto y las pasa al plugin dinámico
 *   `spaWithMethodLoadFromJQuery`.
 * - Se encarga únicamente de:
 *   -   ✔ cargar las rutas    
 *   -   ✔ pasar la configuración al plugin
 *   -   ✔ inicializar la SPA
 */
export const spa = () => {

    
    //  -----  avisar que se ha cargado el archivo spa.js  -----
    log.section('spa.js cargado');


    /** 
     * ---------------------
     * ----- `$layout` -----
     * ---------------------
     * - `Contenedor raíz de la SPA`
     * @type {JQuery<HTMLDivElement>}
     */
    const $layout = $('#layout');


    /** 
     * -----------------------------------
     * -----  `ConfigOptionsSPA` {}  -----
     * -----------------------------------
     * - `Opciones de configuración para la SPA`
     * @type {ConfigOptionsSPA} - `Opciones de configuración para la SPA`
     */
    const optionsPluginsSPA = {
        routeManifest,
        routeModulesBase: `${base}/app/routes`,
        base,
        draggable: true,
        libLoader: loadJQueryUILib,
    };

    //  ----------  Invocamos el Plugins  --  jquery.spa-with-method-load-from-jquery.js - v4  ----------
    $layout.spaWithMethodLoadFromJQuery(optionsPluginsSPA);


};

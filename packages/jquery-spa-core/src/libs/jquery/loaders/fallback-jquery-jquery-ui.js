/*
    *  ------------------------------------------------------------------------------------------------------  *
    *  -----  /fallback-jquery-jquery-ui.js  --  /src/libs/jquery/loaders/fallback-jquery-jquery-ui.js  -----  *
    *  ------------------------------------------------------------------------------------------------------  *
*/


//  -----  logger de desarrollo del fallback  -----
import { createLogger } from '@antonydevtech/dev-logger';

import { cdnJQuery_4_0_0_min } from '../core/cdn/cdn-jquery-4.0.0.min.js';
import { loadJQueryByCdnOLocal } from '../core/scripts/load-jquery-by-cdn-local.js';

import { cdnJQueryUI_1_14_1_min } from '../ui/cdn/cdn-jquery-ui-1.14.1.min.js';
import { loadJQueryUIByCdnOLocal } from "../ui/scripts/load-jquery-ui-by-cdn-local.js";



/** - `logger del fallback de jQuery y jQuery UI` */
const log = createLogger({
    scope: 'jquery-spa-core/fallback',
    version: '5.0.0',
});



/*
    --------------------------------------------------------------------
    -----  Configuracion de CDNs y locales  -  jQuery y jQuery UI  -----
    --------------------------------------------------------------------
*/

/** `-----  Configuración de CDN de jQuery  -----` */
const cdnJQuery = cdnJQuery_4_0_0_min;


/** @type {string}  `-----  Rutas locales  -  Utilizar Path Absoluto  -----`  */
const localJQuery = 'app/framework/jquery-spa-core/libs/jquery/core/local/jquery-4.0.0-beta.min.js';


/** `-----  Configuración de CDN de jQuery UI  -----` */
const cdnJQueryUI = cdnJQueryUI_1_14_1_min;

/** @type {string}  `-----  Rutas locales  -  Utilizar Path Absoluto  -----`  */
const localJQueryUI = 'app/framework/jquery-spa-core/libs/jquery/ui/local/jquery-ui-1.14.1.min.js';


/**
 * ----------------------------------------
 * -----  `fallbackJQueryJQueryUI()`  -----
 * ----------------------------------------
 * 
 * - `Carga jQuery y jQuery UI con fallback (CDN → local)`
 * 
 * @async
 * @returns {Promise<JQueryStatic>} jQuery UI cargado
 */

export const fallbackJQueryJQueryUI = async () => {

    log.section("Iniciando Fallback para la carga de jQuery y jQueryUI");

    //  -----  Cargar jQuery con fallback (CDN → local)  -----
    const jQuery = await loadJQueryByCdnOLocal(cdnJQuery, localJQuery);

    if (!jQuery.fn || !jQuery.fn.jquery) {
        throw new Error("jQuery no se inicializó correctamente");
    }

    log.success("jQuery cargado - versión:", $.fn.jquery);

    //  -----  Cargar jQuery UI con fallback (CDN → local)  -----
    return await loadJQueryUIByCdnOLocal(cdnJQueryUI, localJQueryUI);

};

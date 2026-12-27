/*
    *  ------------------------------------------------------------------  *
    *  -----  start.js  --  /packages/jquery-spa-core/src/start.js  -----  *
    *  ------------------------------------------------------------------  *
*/



//  -----  tipos de arranque del core  -----
/// <reference path="../types/jquery-spa-core-start.d.js" />

//  -----  tipos públicos: plugin y globals jQuery tras los loaders  -----
/// <reference path="../types/jquery-spa-core-package.d.ts" />


//  -----  logger de desarrollo del core  -----
import { createLogger } from '@antonydevtech/dev-logger';

//  -----  fallback CDN → local para jQuery clásico  -----
import { fallbackJQueryJQueryUI } from './libs/jquery/loaders/fallback-jquery-jquery-ui.js';

//  -----  carga ESM de jQuery core  -----
import { loadJQueryCoreByImport } from './libs/jquery-module/loader/load-jquery-by-import.js';

//  -----  precarga en background de widgets jQuery UI  -----
import { preloadAllJQueryUI } from './libs/jquery-module/loader/load-jquery-ui-by-import.js';

//  -----  registro del plugin SPA v6  -----
import { spaWithMethodLoadFromJQueryPlugins } from './plugins/spa-with-method-load-from-jquery/v6/jquery.spa-with-method-load-from-jquery.js';



/** - `logger del arranque del core` */
const log = createLogger({
    scope: 'jquery-spa-core/start',
    version: '6.0.0',
});



/**
 * -------------------------------------
 * -----  `loadJQueryClassic()`  -----
 * -------------------------------------
 * - Carga jQuery y jQuery UI usando fallback CDN → local.
 * - Registra el plugin SPA y ejecuta initSpa del sitio.
 * @param {() => void} initSpa - Callback del proyecto que arranca spa.js.
 * @return {void}
 */
const loadJQueryClassic = (initSpa) => {

    //  -----  iniciar la cadena fallback CDN → local  -----
    fallbackJQueryJQueryUI()

        .then(() => {

            //  -----  confirmar carga correcta  -----
            log.success('----- jQuery y jQuery UI cargados correctamente -----');

            //  -----  registrar el plugin SPA v6  -----
            spaWithMethodLoadFromJQueryPlugins();

            //  -----  arrancar la SPA del sitio  -----
            initSpa();

        })

        .catch((err) => {

            //  -----  reportar error de carga  -----
            log.error('Error cargando jQuery / jQuery UI:', err);

        });

};



/**
 * ------------------------------------
 * -----  `loadJQueryModule()`  -----
 * ------------------------------------
 * - Carga jQuery core por import; UI en background tras window load.
 * - Registra el plugin SPA y ejecuta initSpa del sitio.
 * @param {() => void} initSpa - Callback del proyecto que arranca spa.js.
 * @return {void}
 */
const loadJQueryModule = (initSpa) => {

    //  -----  en entornos sin window no hay arranque de navegador  -----
    if (typeof window === 'undefined')
        //  -----  salir sin ejecutar el flujo de módulo  -----
        return;


    //  -----  cargar jQuery core vía ESM  -----
    loadJQueryCoreByImport()

        .then(() => {

            //  -----  confirmar carga del core  -----
            log.success('----- jQuery core cargado correctamente desde imports -----');

            //  -----  avisar que UI va en background  -----
            log.info('-----  jQuery UI se cargará en background tras window load  -----');

            //  -----  leer versión desde el global expuesto por el loader  -----
            log.info('Versión de jQuery cargada:', window.jQuery.fn.jquery);

            //  -----  registrar el plugin SPA v6  -----
            spaWithMethodLoadFromJQueryPlugins();

            //  -----  arrancar la SPA del sitio  -----
            initSpa();

            //  -----  precargar jQuery UI cuando el documento terminó de cargar  -----
            window.addEventListener('load', () => {

                //  -----  importar todos los módulos UI configurados  -----
                preloadAllJQueryUI()
                    .then(() => {

                        //  -----  confirmar precarga de UI  -----
                        log.success('-----  Todos los módulos de jQuery UI pre-cargados en background  -----');

                    })
                    .catch((err) => {

                        //  -----  reportar fallo de precarga  -----
                        log.error('Error pre-cargando jQuery UI:', err);

                    });

            });

        })

        .catch((err) => {

            //  -----  reportar error de carga del core  -----
            log.error('Error cargando jQuery core desde imports:', err);

        });

};



/**
 * -----------------------
 * -----  `start()`  -----
 * -----------------------
 * - Punto de entrada del core: carga jQuery, registra el plugin e invoca initSpa.
 * @param {JquerySpaCoreStartOptions} options - Modo ESM o classic y callback del sitio.
 * @return {void}
 */
export const start = (options) => {

    //  -----  validar que el sitio pasó initSpa  -----
    if (typeof options?.initSpa !== 'function') {
        //  -----  lanzar error explícito  -----
        throw new Error('@antonydevtech/jquery-spa-core: start() requiere options.initSpa (función)');
    }

    /** - `true: módulo ESM; false: fallback CDN clásico` */
    const isJQueryModule = options.isJQueryModule !== false;

    //  -----  elegir flujo de carga según el modo  -----
    if (isJQueryModule) {
        //  -----  arranque con imports ESM  -----
        loadJQueryModule(options.initSpa);
    }
    else {
        //  -----  arranque con fallback CDN → local  -----
        loadJQueryClassic(options.initSpa);
    }

};
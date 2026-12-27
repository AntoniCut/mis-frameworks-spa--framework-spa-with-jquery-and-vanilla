/*
    *  ------------------------------------------------
    *  -----  /spa-with-method-load-from-jquery/  -----
    *  -----  /jquery-spa-plugin.d.ts  ----------------
    *  ------------------------------------------------
*/


/// <reference types="jquery" />

//  -----  tipos públicos del plugin SPA v6  -----
import type { SpaPluginOptions } from '../../../types/jquery-spa-core-package.js';


//  -----  plugin registrado por el core sobre jQuery.fn  -----
declare global {

    /** - `augmentación de JQuery para el plugin que registra spaWithMethodLoadFromJQueryPlugins()` */
    interface JQuery {

        /**
         * ----------------------------------------------------
         * -----  plugin `spaWithMethodLoadFromJQuery()`  -----
         * ----------------------------------------------------
         * - `Plugin SPA` personalizado que usa el método `load()`.
         * @param options - `Objeto de configuración para la SPA`.
         * @returns {JQuery} - `Retorna el objeto jQuery para encadenamiento`.
         */
        spaWithMethodLoadFromJQuery(options: SpaPluginOptions): JQuery;

    }
}

export {};

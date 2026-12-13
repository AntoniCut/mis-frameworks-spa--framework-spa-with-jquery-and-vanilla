/*
    *  -------------------------------------------------  *
    *  -----  global.d.ts  --  /types/global.d.ts  -----  *
    *  -------------------------------------------------  *
*/


//  -----  Declaración de tipos globales  -----  //
interface Window {
    
    /** - `Marca de la primera ruta` */
    __spaFirstRouteLoaded?: boolean;
    
    /** - `JQuery` $ = jQuery*/
    $: JQueryStatic;
    
    /** - `jQuery` jQuery = $*/
    jQuery: JQueryStatic;
}

/** - `logger de desarrollo que publica el puente global.js del paquete dev-logger` */
declare var DevLogger: {
    createLogger: typeof import('@antonydevtech/dev-logger').createLogger;
};

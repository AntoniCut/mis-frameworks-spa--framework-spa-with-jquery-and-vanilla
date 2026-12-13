/*
    *  -----------------------------------------------------------------------------------  *
    *  -----  jquery-spa-core-package.d.ts  --  /types/jquery-spa-core-package.d.ts  -----  *
    *  -----------------------------------------------------------------------------------  *
*/


//  -----  resolución de tipos para imports @antonydevtech/jquery-spa-core en checkJs  -----
//  -----  `JquerySpaCoreStartOptions` vive solo en jquery-spa-core-start.d.js (@typedef)  -----


/// <reference path="./jquery-spa-core-start.d.js" />


declare module '@antonydevtech/jquery-spa-core' {

    /** - `arranque del motor jQuery + plugin SPA v6` */
    export function start(options: JquerySpaCoreStartOptions): void;

}


declare module '@antonydevtech/jquery-spa-core/start.js' {

    /** - `arranque del motor jQuery + plugin SPA v6` */
    export function start(options: JquerySpaCoreStartOptions): void;

}


declare module '@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js' {

    /** - `carga bajo demanda de un módulo jQuery UI` */
    export function loadJQueryUILib(name: string): Promise<void>;

}
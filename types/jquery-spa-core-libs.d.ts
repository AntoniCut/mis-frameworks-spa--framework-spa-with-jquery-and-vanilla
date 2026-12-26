/*
    *  -----------------------------------------------------------------------------  *
    *  -----  jquery-spa-core-libs.d.ts  --  /types/jquery-spa-core-libs.d.ts  -----  *
    *  -----------------------------------------------------------------------------  *
*/


//  -----  tipos del subpath de libs que el import map del navegador resuelve fuera de exports  -----

declare module '@antonydevtech/jquery-spa-core/libs/jquery-module/loader/load-jquery-ui-by-import.js' {

    /** - `carga bajo demanda un módulo jQuery UI` */
    export function loadJQueryUILib(name: string): Promise<void>;
}

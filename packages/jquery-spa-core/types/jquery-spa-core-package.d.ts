/*
    *  -----------------------------------------------------------------------------------  *
    *  -----  jquery-spa-core-package.d.ts  --  /types/jquery-spa-core-package.d.ts  -----  *
    *  -----------------------------------------------------------------------------------  *
*/


//  -----  tipos públicos de @antonydevtech/jquery-spa-core  -----


/** - `opciones que el sitio pasa a start() del core` */
export interface JquerySpaCoreStartOptions {

    /** - `true: carga ESM; false: fallback CDN clásico` */
    isJQueryModule?: boolean;

    /** - `registra el plugin y arranca la SPA del proyecto (spa.js)` */
    initSpa: () => void;
}


/** - `arranque del motor jQuery + plugin SPA v6` */
export function start(options: JquerySpaCoreStartOptions): void;

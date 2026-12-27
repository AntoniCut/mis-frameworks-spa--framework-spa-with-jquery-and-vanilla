/*
    *  -----------------------------------------------------------------------------------  *
    *  -----  jquery-spa-core-package.d.ts  --  /types/jquery-spa-core-package.d.ts  -----  *
    *  -----------------------------------------------------------------------------------  *
*/


//  -----  tipos globales de jQuery para el plugin y window  -----
/// <reference types="jquery" />

//  -----  augmentación de JQuery.fn con el plugin SPA v6  -----
/// <reference path="../src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts" />


//  -----  tipos públicos de @antonydevtech/jquery-spa-core  -----


/** - `entrada del manifiesto ligero de rutas` */
export interface RouteManifestEntry {

    /** - `identificador de la ruta` */
    id: string;

    /** - `path de la URL interna` */
    path: string;

    /** - `nombre del módulo de la ruta, sin extensión` */
    file: string;
}


/** - `opciones que el sitio pasa al plugin spaWithMethodLoadFromJQuery()` */
export interface SpaPluginOptions {

    /** - `manifiesto ligero de rutas para lazy loading` */
    routeManifest?: RouteManifestEntry[];

    /** - `ruta base para importar dinámicamente los módulos de ruta` */
    routeModulesBase?: string;

    /** - `ruta base de la aplicación` */
    base?: string;

    /** - `habilita arrastrar y soltar para cargar rutas` */
    draggable?: boolean;

    /** - `carga módulos de jQuery UI bajo demanda por ruta` */
    libLoader?: ((name: string) => Promise<void>) | null;

    /** - `carpeta de temas de jQuery UI` */
    pathThemes?: string;
}


/** - `opciones que el sitio pasa a start() del core` */
export interface JquerySpaCoreStartOptions {

    /** - `true: carga ESM; false: fallback CDN clásico` */
    isJQueryModule?: boolean;

    /** - `registra el plugin y arranca la SPA del proyecto (spa.js)` */
    initSpa: () => void;
}


/** - `arranque del motor jQuery + plugin SPA v6` */
export function start(options: JquerySpaCoreStartOptions): void;


//  -----  globales que el paquete garantiza tras start()  -----
declare global {

    /** - `globales jQuery que el arranque del core deja en window` */
    interface Window {

        /** - `jQuery global cargado por start()` */
        $: JQueryStatic;

        /** - `jQuery global cargado por start()` */
        jQuery: JQueryStatic;

        /** - `marca de la primera ruta cargada por la SPA` */
        __spaFirstRouteLoaded?: boolean;

    }
}

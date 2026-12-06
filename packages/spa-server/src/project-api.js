/*
    *  -------------------------------------------------------------------------  *
    *  -----  project-api.js  --  /packages/spa-server/src/project-api.js  -----  *
    *  -------------------------------------------------------------------------  *
*/


//  -----  comprobar archivos en disco  -----
import fs from 'node:fs';

//  -----  unir rutas  -----
import path from 'node:path';

//  -----  convertir rutas absolutas a url para import dinámico  -----
import { pathToFileURL } from 'node:url';


/** - `ruta del entrypoint opcional del API, relativa a la raíz del proyecto` */
const API_APP_FILE = path.join('api', 'src', 'app.js');



/**
 * ----------------------------------------------
 * -----  `loadProjectApiApp(projectRoot)`  -----
 * ----------------------------------------------
 * - Carga la fábrica `createApp()` del proyecto si existe `api/src/app.js`.
 * @param {string} projectRoot - Raíz del proyecto consumidor.
 * @return {Promise<(() => import('express').Express) | null>} - Fábrica de la app o null si el proyecto no expone API.
 */
export const loadProjectApiApp = async (projectRoot) => {

    /** - `ruta absoluta del entrypoint del API` */
    const apiAppPath = path.join(projectRoot, API_APP_FILE);

    //  -----  si el proyecto no tiene api/src/app.js, no hay API  -----
    if (!fs.existsSync(apiAppPath))
        //  -----  devolver null para que el dev-server no monte /api  -----
        return null;


    /** - `url del módulo del API del proyecto` */
    const apiAppModuleUrl = pathToFileURL(apiAppPath).href;

    /** @type {{ createApp?: () => import('express').Express }} - `módulo del API del proyecto` */
    let apiAppModule;

    //  -----  intentar cargar el módulo del API  -----
    try {

        //  -----  importar el entrypoint del proyecto  -----
        apiAppModule = await import(apiAppModuleUrl);

    }
    //  -----  si el import falla, relanzar con contexto  -----
    catch (error) {

        /** - `mensaje del error original` */
        const message = error instanceof Error ? error.message : String(error);

        //  -----  relanzar con el archivo que falló y su causa  -----
        throw new Error(`No se pudo cargar api/src/app.js: ${message}`, { cause: error });
    }

    //  -----  si no exporta createApp, el contrato está roto  -----
    if (typeof apiAppModule.createApp !== 'function')
        //  -----  fallar nombrando el archivo y el contrato  -----
        throw new Error('api/src/app.js debe exportar createApp().');

    //  -----  devolver la fábrica de la app  -----
    return apiAppModule.createApp;
    
};

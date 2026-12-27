#!/usr/bin/env node

/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  stop-preview-server.js  --  packages/spa-server/src/stop-preview-server.js  -----  *
    *  ------------------------------------------------------------------------ ---------------  *
*/


import 'dotenv/config';

import { getPortRange } from './find-available-port.js';
import { stopServerInstance } from './stop-server-helpers.js';

import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del cierre del preview` */
const log = createLogger({
    scope: 'spa-server/stop-preview-server',
    version: '0.1.1',
});



/** - `puerto de partida configurado para el preview (PREVIEW_SERVER_PORT del .env)` */
const PREVIEW_SERVER_PORT = Number(process.env.PREVIEW_SERVER_PORT || 8765);

/** - `puertos candidatos: el de partida y los siguientes que prueba preview-server.js si está ocupado` */
const PREVIEW_SERVER_PORTS = getPortRange(PREVIEW_SERVER_PORT);

/** - `rutas relativas del comando que identifican preview-server: monorepo, node_modules y bin público` */
const PREVIEW_SERVER_SCRIPTS = [
    'packages/spa-server/src/preview-server.js',
    'node_modules/@antonydevtech/spa-server/src/preview-server.js',
    'node_modules/.bin/spa-server-preview',
];

/** - `etiqueta legible de la instancia para los mensajes` */
const PREVIEW_SERVER_LABEL = 'preview';

/** - `directorio del proyecto actual; solo se detiene el servidor que corre desde aquí` */
const PROJECT_ROOT = process.cwd();



/**
 * ----------------------
 * -----  `main()`  -----
 * ----------------------
 * - Detiene la instancia activa de preview-server.js asociada al entorno local.
 * @return {Promise<void>}
 */
const main = async () => {

    //  -----  detener la instancia con la lógica compartida  -----
    await stopServerInstance({

        ports: PREVIEW_SERVER_PORTS,
        serverScripts: PREVIEW_SERVER_SCRIPTS,
        instanceLabel: PREVIEW_SERVER_LABEL,
        projectRoot: PROJECT_ROOT,
    });
};



//  -----  ejecutar la función principal y controlar los errores  -----
main()
    .catch((/** @type {unknown} */ error) => {

        //  -----  mostrar el mensaje del error  -----
         log.error(error instanceof Error ? error.message : error);

        //  -----  terminar con código de error  -----
        process.exit(1);
});

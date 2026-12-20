/*
    *  ----------------------------------------------------------------  *
    *  -----  stop-dev-server.js  --  packages/spa-server/src/stop-dev-server.js  -----  *
    *  ----------------------------------------------------------------  *
*/


import 'dotenv/config';

import { getPortRange } from './find-available-port.js';
import { stopServerInstance } from './stop-server-helpers.js';

import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del cierre del servidor de desarrollo` */
const log = createLogger({
    scope: 'spa-server/stop-dev-server',
    version: '0.1.0',
});



/** - `puerto de partida configurado para BrowserSync (DEV_SERVER_PORT del .env)` */
const DEV_SERVER_PORT = Number(process.env.DEV_SERVER_PORT || 9876);

/** - `puertos candidatos: el de partida y los siguientes que prueba dev-server.js si está ocupado` */
const DEV_SERVER_PORTS = getPortRange(DEV_SERVER_PORT);

/** - `fragmento del comando que identifica dev-server en el proceso: sirve en el monorepo y en node_modules` */
const DEV_SERVER_SCRIPT = 'spa-server/src/dev-server.js';

/** - `etiqueta legible de la instancia para los mensajes` */
const DEV_SERVER_LABEL = 'desarrollo';

/** - `directorio del proyecto actual; solo se detiene el servidor que corre desde aquí` */
const PROJECT_ROOT = process.cwd();



/**
 * ----------------------
 * -----  `main()`  -----
 * ----------------------
 * - Detiene la instancia activa de dev-server.js asociada al entorno local.
 * @return {Promise<void>}
 */
const main = async () => {

    //  -----  detener la instancia con la lógica compartida  -----
    await stopServerInstance({

        ports: DEV_SERVER_PORTS,
        serverScript: DEV_SERVER_SCRIPT,
        instanceLabel: DEV_SERVER_LABEL,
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

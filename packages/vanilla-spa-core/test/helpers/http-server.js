/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  http-server.js  --  /packages/vanilla-spa-core/test/helpers/http-server.js  -----  *
    *  ----------------------------------------------------------------------------------------  *
*/



//  -----  servidor http nativo de node  -----
import { createServer } from 'node:http';

//  -----  lectura de los archivos de fixtures  -----
import { readFile } from 'node:fs/promises';

//  -----  resolución de rutas del sistema de archivos  -----
import { extname, join, normalize } from 'node:path';

//  -----  conversión de la url del módulo a ruta  -----
import { fileURLToPath } from 'node:url';



/** - `directorio de fixtures servido por el servidor de pruebas` */
const FIXTURES_DIR = fileURLToPath(new URL('../fixtures/', import.meta.url));



/** @type {Record<string, string>} - `tipos de contenido soportados por el servidor` */
const CONTENT_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
};



/**
 * ------------------------------
 * -----  `resolveFilePath(pathname)`  -----
 * ------------------------------
 * - Traduce un pathname http a una ruta absoluta dentro de los fixtures.
 * @param {string} pathname - Pathname pedido por el cliente.
 * @return {string} - `Ruta absoluta del archivo pedido`.
 */
const resolveFilePath = (pathname) => {

    //  -----  decodificar y quitar los escapes de directorio  -----
    const relative = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');

    //  -----  devolver la ruta dentro del directorio de fixtures  -----
    return join(FIXTURES_DIR, relative === '' ? 'index.html' : relative);
};



/**
 * ----------------------------------------
 * -----  `createFixtureServer()`  -------
 * ----------------------------------------
 * - Levanta un servidor estático sobre `test/fixtures` en `127.0.0.1:0`.
 * - `holdNextResponse()` retiene una respuesta hasta que el test la libera, sin timers.
 * @async
 * @return {Promise<{ baseUrl: string, holdNextResponse: (pathname: string) => { requested: Promise<void>, release: () => void }, close: () => Promise<void> }>} - `Servidor con su baseUrl, su retención de respuestas y su cierre`.
 */
export const createFixtureServer = async () => {

    /** @type {Map<string, { requested: Promise<void>, released: Promise<void>, markRequested: () => void, release: () => void }>} - `respuestas retenidas por pathname` */
    const holds = new Map();

    /** @type {import('node:http').Server} - `servidor http de los fixtures` */
    const server = createServer(async (request, response) => {

        /** - `pathname pedido por el cliente` */
        const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;

        /** @type {{ requested: Promise<void>, released: Promise<void>, markRequested: () => void, release: () => void }|undefined} - `retención registrada para esta respuesta` */
        const hold = holds.get(pathname);

        //  -----  si el test retuvo esta respuesta, avisar y esperar su liberación  -----
        if (hold) {

            //  -----  dejar de retener solo esta petición  -----
            holds.delete(pathname);

            //  -----  avisar de que la petición ya está en vuelo  -----
            hold.markRequested();

            //  -----  esperar la liberación del test antes de responder  -----
            await hold.released;
        }

        //  -----  intentar servir el archivo pedido  -----
        try {

            /** @type {Buffer} - `contenido del archivo de fixture` */
            const body = await readFile(resolveFilePath(pathname));

            //  -----  responder con el archivo y su tipo de contenido  -----
            response.writeHead(200, {
                'content-type': CONTENT_TYPES[extname(pathname)] ?? 'application/octet-stream',
                'cache-control': 'no-store',
            });

            //  -----  entregar el cuerpo  -----
            response.end(body);
        }

        //  -----  responder 404 si el archivo no existe  -----
        catch {

            //  -----  avisar del fixture ausente en el propio cuerpo  -----
            response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });

            //  -----  cerrar la respuesta del 404  -----
            response.end('<p>404 fixture no encontrado</p>');
        }
    });

    /** @type {Promise<void>} - `espera de que el servidor quede escuchando en su puerto efímero` */
    const listening = new Promise((resolve) => {

        //  -----  escuchar en un puerto efímero de loopback  -----
        server.listen(0, '127.0.0.1', () => resolve());
    });

    //  -----  esperar a que el servidor quede escuchando  -----
    await listening;

    /** @type {import('node:net').AddressInfo} - `dirección asignada por el sistema` */
    const address = /** @type {import('node:net').AddressInfo} */ (server.address());

    //  -----  devolver el servidor de pruebas ya escuchando  -----
    return {

        /** - `base del servidor de fixtures` */
        baseUrl: `http://127.0.0.1:${address.port}`,

        /**
         * --------------------------------------------
         * -----  `holdNextResponse(pathname)`  -------
         * --------------------------------------------
         * - Retiene la próxima respuesta de un pathname hasta que el test llame `release()`.
         * - `requested` se resuelve cuando la petición llega: sustituye a cualquier espera por timer.
         * @param {string} pathname - Pathname del fixture a retener.
         * @return {{ requested: Promise<void>, release: () => void }} - `Aviso de petición recibida y liberación de la respuesta`.
         */
        holdNextResponse: (pathname) => {

            /** @type {() => void} - `resolución del aviso de petición recibida, asignada por la promesa` */
            let markRequested = () => {};

            /** @type {() => void} - `resolución de la espera de liberación, asignada por la promesa` */
            let releaseHold = () => {};

            /** @type {Promise<void>} - `promesa que se resuelve cuando la petición llega al servidor` */
            const requested = new Promise((resolve) => { markRequested = resolve; });

            /** @type {Promise<void>} - `promesa que el servidor espera antes de responder` */
            const released = new Promise((resolve) => { releaseHold = resolve; });

            /** @type {() => void} - `liberación idempotente de la respuesta retenida` */
            const release = () => { releaseHold(); };

            //  -----  registrar la retención de este pathname  -----
            holds.set(pathname, { requested, released, markRequested, release });

            //  -----  devolver el aviso de llegada y la liberación  -----
            return { requested, release };
        },

        /**
         * --------------------------
         * -----  `close()`  -------
         * --------------------------
         * - Cierra el servidor de fixtures, liberando antes las respuestas retenidas.
         * @return {Promise<void>}
         */
        close: () => new Promise((resolve, reject) => {

            //  -----  liberar las respuestas retenidas para que el cierre no se cuelgue  -----
            for (const hold of holds.values())
                //  -----  responder ya la petición pendiente  -----
                hold.release();

            //  -----  olvidar las retenciones pendientes  -----
            holds.clear();

            //  -----  cerrar el servidor y propagar el resultado  -----
            server.close((error) => {

                //  -----  rechazar si el cierre falló  -----
                if (error)
                    //  -----  propagar el error de cierre  -----
                    reject(error);

                //  -----  resolver cuando el servidor quedó cerrado  -----
                else
                    //  -----  confirmar el cierre  -----
                    resolve();
            });
        }),
    };
};

/*
    *  --------------------------------------------------------------------------------------------------  *
    *  -----  find-available-port.test.js  --  /packages/spa-server/test/find-available-port.test.js  -----  *
    *  --------------------------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  servidores tcp reales para ocupar puertos  -----
import net from 'node:net';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  búsqueda del primer puerto libre  -----
import { DEFAULT_MAX_PORT_ATTEMPTS, findAvailablePort, getPortRange } from '../src/find-available-port.js';



/**
 * ------------------------------------
 * -----  `listenOn(port, host)`  -----
 * ------------------------------------
 * - Abre un servidor tcp en el puerto y host indicados.
 * @param {number} port - Puerto a escuchar; 0 pide uno efímero.
 * @param {string} host - Interfaz donde escuchar.
 * @return {Promise<import('node:net').Server>} - `Servidor ya escuchando`.
 */
const listenOn = (port, host) => new Promise((resolve, reject) => {

    /** - `servidor tcp que se abre en el puerto pedido` */
    const server = net.createServer();

    //  -----  propagar el error de apertura  -----
    server.once('error', reject);

    //  -----  resolver con el servidor cuando ya escucha  -----
    server.listen(port, host, () => {

        //  -----  devolver el servidor abierto  -----
        resolve(server);
    });
});



/**
 * -----------------------------------
 * -----  `closeServer(server)`  -----
 * -----------------------------------
 * - Cierra el servidor si sigue abierto y espera a que libere el puerto.
 * @param {import('node:net').Server} server - Servidor a cerrar.
 * @return {Promise<void>}
 */
const closeServer = (server) => new Promise((resolve) => {

    //  -----  si el servidor ya no escucha, no hay nada que cerrar  -----
    if (!server.listening) {

        //  -----  terminar sin esperar  -----
        resolve();

        //  -----  salir del manejador  -----
        return;
    }

    //  -----  cerrar el servidor y resolver cuando libere el puerto  -----
    server.close(() => {

        //  -----  confirmar el cierre  -----
        resolve();
    });
});



/**
 * ----------------------------------------------------------------
 * -----  `occupyConsecutivePorts(t, count)`  -----
 * ----------------------------------------------------------------
 * - Ocupa `count` puertos consecutivos y garantiza que el siguiente esté libre.
 * - Reintenta con otros puertos efímeros si el rango elegido ya está cogido.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {number} count - Puertos consecutivos que hay que ocupar.
 * @return {Promise<number>} - `Primer puerto del rango ocupado`.
 */
const occupyConsecutivePorts = async (t, count) => {

    /** @type {import('node:net').Server[]} - `servidores abiertos que ocupan el rango de puertos` */
    const servers = [];

    //  -----  cerrar todos los servidores al terminar el test  -----
    t.after(async () => {

        //  -----  cerrar cada servidor abierto  -----
        for (const server of servers) {

            //  -----  esperar a que el puerto quede libre  -----
            await closeServer(server);
        }
    });

    //  -----  probar puertos de partida hasta encontrar un rango libre  -----
    for (let attempt = 0; attempt < 10; attempt += 1) {

        /** - `servidores abiertos en este intento` */
        const attemptServers = [];

        //  -----  intentar ocupar los puertos consecutivos pedidos  -----
        try {

            /** - `servidor en el primer puerto del intento` */
            const firstServer = await listenOn(0, '127.0.0.1');

            //  -----  guardar el primer servidor del intento  -----
            attemptServers.push(firstServer);

            /** @type {import('node:net').AddressInfo} - `dirección real del primer servidor` */
            const firstAddress = /** @type {import('node:net').AddressInfo} */ (firstServer.address());

            /** - `primer puerto ocupado en este intento` */
            const basePort = Number(firstAddress.port);

            //  -----  ocupar los puertos siguientes del rango  -----
            for (let offset = 1; offset < count; offset += 1) {

                //  -----  abrir el siguiente puerto consecutivo  -----
                attemptServers.push(await listenOn(basePort + offset, '127.0.0.1'));
            }

            /** - `puerto siguiente al rango ocupado que debe quedar libre` */
            const nextPort = basePort + count;

            //  -----  el siguiente puerto debe ser un puerto tcp válido  -----
            if (nextPort > 65535) {

                //  -----  el rango se pasa del último puerto válido y se reintenta  -----
                throw new Error('El rango de puertos supera el último puerto TCP válido.');
            }

            /** - `servidor de sonda que comprueba que el siguiente puerto está libre` */
            const probeServer = await listenOn(nextPort, '127.0.0.1');

            //  -----  guardar la sonda para cerrarla al terminar el test  -----
            attemptServers.push(probeServer);

            //  -----  liberar el siguiente puerto para que quede disponible  -----
            await closeServer(probeServer);

            //  -----  guardar los servidores definitivos del test  -----
            servers.push(...attemptServers);

            //  -----  devolver el primer puerto del rango ocupado  -----
            return basePort;
        }
        //  -----  si un puerto ya estaba ocupado, cerrar y reintentar  -----
        catch {

            //  -----  liberar los puertos abiertos en el intento fallido  -----
            for (const server of attemptServers) {

                //  -----  cerrar el servidor del intento fallido  -----
                await closeServer(server);
            }
        }
    }

    //  -----  sin rango libre no se puede preparar el caso  -----
    throw new Error('No se pudo ocupar un rango de puertos consecutivos para el test.');
};



/**
 * -------------------------------------------------------
 * -----  `assertRejectsMessage(promise, expected)`  -----
 * -------------------------------------------------------
 * - Afirma que la promesa rechaza con el mensaje exacto indicado.
 * @param {Promise<unknown>} promise - Promesa que debe rechazar.
 * @param {string} expected - Mensaje exacto esperado.
 * @return {Promise<void>}
 */
const assertRejectsMessage = async (promise, expected) => {

    //  -----  comprobar el rechazo con el mensaje exacto  -----
    await assert.rejects(promise, { message: expected });
};



//  -----  A4: intentos máximos por defecto  -----
test('DEFAULT_MAX_PORT_ATTEMPTS es 20', () => {

    //  -----  el máximo de intentos es veinte  -----
    assert.equal(DEFAULT_MAX_PORT_ATTEMPTS, 20);
});



//  -----  A4: rango de veinte puertos consecutivos  -----
test('getPortRange devuelve veinte puertos consecutivos desde el de partida', () => {

    /** - `puertos candidatos desde 9876` */
    const ports = getPortRange(9876);

    //  -----  el rango tiene veinte puertos  -----
    assert.equal(ports.length, 20);

    //  -----  el primero es el de partida y el último el vigésimo  -----
    assert.equal(ports[0], 9876);
    assert.equal(ports[19], 9895);

    //  -----  los puertos son consecutivos  -----
    assert.deepEqual(ports, Array.from({ length: 20 }, (_, index) => 9876 + index));
});



//  -----  A4: el rango no pasa del último puerto tcp válido  -----
test('getPortRange corta en el último puerto tcp válido', () => {

    //  -----  el rango se corta en 65535  -----
    assert.deepEqual(getPortRange(65530), [65530, 65531, 65532, 65533, 65534, 65535]);
});



//  -----  A4: sin intentos no hay puertos candidatos  -----
test('getPortRange sin intentos devuelve una lista vacía', () => {

    //  -----  con cero intentos el rango está vacío  -----
    assert.deepEqual(getPortRange(9876, 0), []);
});



//  -----  A4: el primer libre después de dos ocupados  -----
test('findAvailablePort salta los puertos ocupados y devuelve el siguiente libre', async (t) => {

    /** - `primer puerto del rango ocupado en este test` */
    const basePort = await occupyConsecutivePorts(t, 2);

    /** - `primer puerto libre a partir del rango ocupado` */
    const freePort = await findAvailablePort(basePort, { host: '127.0.0.1', maxAttempts: 3 });

    //  -----  el primer puerto libre es el tercero del rango  -----
    assert.equal(freePort, basePort + 2);
});



//  -----  A4: un puerto no entero nombra el envName recibido  -----
test('findAvailablePort rechaza un puerto no entero con el envName recibido', async () => {

    //  -----  el texto no numérico se rechaza con la variable nombrada  -----
    await assertRejectsMessage(
        findAvailablePort(/** @type {number} */ (/** @type {unknown} */ ('abc')), { envName: 'DEV_SERVER_PORT' }),
        'DEV_SERVER_PORT no es un puerto válido (abc). Usa un entero entre 1 y 65535.',
    );
});



//  -----  A4: puertos fuera de rango con el envName por defecto  -----
test('findAvailablePort rechaza un puerto fuera de rango con el envName por defecto', async () => {

    /** - `puertos que no son enteros tcp válidos` */
    const invalidPorts = [0, 1.5, 65536];

    //  -----  recorrer cada puerto inválido  -----
    for (const startPort of invalidPorts) {

        //  -----  el puerto inválido se rechaza con el texto por defecto  -----
        await assertRejectsMessage(
            findAvailablePort(startPort),
            `el puerto no es un puerto válido (${startPort}). Usa un entero entre 1 y 65535.`,
        );
    }
});



//  -----  A4: sin ningún libre el error nombra el rango y la variable  -----
test('findAvailablePort sin ningún puerto libre en el rango rechaza con el rango', async (t) => {

    /** - `puerto ocupado que agota el rango de un intento` */
    const basePort = await occupyConsecutivePorts(t, 1);

    //  -----  con un solo intento y el puerto ocupado se rechaza el rango  -----
    await assertRejectsMessage(
        findAvailablePort(basePort, { host: '127.0.0.1', maxAttempts: 1, envName: 'PREVIEW_SERVER_PORT' }),
        `No hay ningún puerto libre entre ${basePort} y ${basePort}. Libera alguno o cambia PREVIEW_SERVER_PORT.`,
    );
});

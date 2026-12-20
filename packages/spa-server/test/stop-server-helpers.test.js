/*
    *  --------------------------------------------------------------------------------------------------  *
    *  -----  stop-server-helpers.test.js  --  /packages/spa-server/test/stop-server-helpers.test.js  -----  *
    *  --------------------------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  comprobar si los comandos del sistema existen  -----
import { execFileSync } from 'node:child_process';

//  -----  servidores tcp reales para ocupar puertos  -----
import net from 'node:net';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  helpers del cierre de instancias  -----
import {
    getProcessCommand,
    getProcessCwd,
    getProcessIdsListeningOnPorts,
    stopServerInstance,
    waitForProcessIdsToLeavePorts,
} from '../src/stop-server-helpers.js';



/**
 * --------------------------------------------
 * -----  `hasSystemTool(command, args)`  -----
 * --------------------------------------------
 * - Comprueba si un comando del sistema está disponible.
 * @param {string} command - Comando a ejecutar.
 * @param {string[]} args - Argumentos que imprimen la versión.
 * @return {boolean} - `true` si el comando existe.
 */
const hasSystemTool = (command, args) => {

    //  -----  intentar ejecutar el comando  -----
    try {

        //  -----  ejecutar el comando sin ruido  -----
        execFileSync(command, args, { stdio: 'ignore' });

        //  -----  el comando existe  -----
        return true;
    }
    //  -----  si falla, el comando no está disponible  -----
    catch {

        //  -----  el comando no existe  -----
        return false;
    }
};



/** - `motivo para saltear la suite fuera de linux o sin ss y ps` */
const SKIP_REASON = process.platform !== 'linux'
    ? 'solo linux'
    : (hasSystemTool('ss', ['-V']) && hasSystemTool('ps', ['--version']) ? false : 'faltan ss o ps');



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
 * ------------------------------
 * -----  `findFreePort()`  -----
 * ------------------------------
 * - Reserva un puerto efímero y lo libera antes de devolverlo.
 * @return {Promise<number>} - `Puerto libre en 127.0.0.1`.
 */
const findFreePort = async () => {

    /** - `servidor temporal que reserva el puerto` */
    const server = await listenOn(0, '127.0.0.1');

    /** @type {import('node:net').AddressInfo} - `dirección real del servidor` */
    const address = /** @type {import('node:net').AddressInfo} */ (server.address());

    /** - `puerto reservado en 127.0.0.1` */
    const port = Number(address.port);

    //  -----  liberar el puerto antes de devolverlo  -----
    await closeServer(server);

    //  -----  devolver el puerto ya libre  -----
    return port;
};



//  -----  A6: pids que escuchan en un puerto  -----
test('getProcessIdsListeningOnPorts devuelve el pid que escucha y [] en un puerto libre', { skip: SKIP_REASON }, async (t) => {

    /** - `servidor que escucha en un puerto efímero` */
    const server = await listenOn(0, '127.0.0.1');

    /** @type {import('node:net').AddressInfo} - `dirección real del servidor` */
    const address = /** @type {import('node:net').AddressInfo} */ (server.address());

    /** - `puerto donde escucha el servidor del test` */
    const port = Number(address.port);

    //  -----  cerrar el servidor al terminar el test  -----
    t.after(async () => {

        //  -----  liberar el puerto del test  -----
        await closeServer(server);
    });

    /** - `pids que escuchan en el puerto del test` */
    const activeProcessIds = await getProcessIdsListeningOnPorts([port]);

    //  -----  el pid de este proceso está entre los que escuchan  -----
    assert.ok(activeProcessIds.includes(process.pid));

    //  -----  liberar el puerto para comprobar el caso vacío  -----
    await closeServer(server);

    /** - `pids que escuchan en el puerto ya liberado` */
    const freeProcessIds = await getProcessIdsListeningOnPorts([port]);

    //  -----  sin nadie escuchando no hay pids  -----
    assert.deepEqual(freeProcessIds, []);
});



//  -----  A6: línea de comandos de un pid  -----
test('getProcessCommand devuelve la línea de comandos del proceso', { skip: SKIP_REASON }, async () => {

    /** - `línea de comandos de este proceso` */
    const command = await getProcessCommand(process.pid);

    //  -----  la línea de comandos no es vacía  -----
    assert.ok(command.length > 0);

    //  -----  la línea de comandos incluye el ejecutable de node  -----
    assert.ok(command.includes('node'));
});



//  -----  A6: directorio de trabajo de un pid  -----
test('getProcessCwd devuelve el directorio de trabajo del proceso', { skip: SKIP_REASON }, async () => {

    /** - `directorio de trabajo leído de este proceso` */
    const cwd = await getProcessCwd(process.pid);

    //  -----  el cwd leído es el del proceso del test  -----
    assert.equal(cwd, process.cwd());
});



//  -----  A6: la espera termina cuando el puerto se libera  -----
test('waitForProcessIdsToLeavePorts resuelve cuando el puerto se libera', { skip: SKIP_REASON }, async (t) => {

    /** - `servidor que escucha en un puerto efímero` */
    const server = await listenOn(0, '127.0.0.1');

    /** @type {import('node:net').AddressInfo} - `dirección real del servidor` */
    const address = /** @type {import('node:net').AddressInfo} */ (server.address());

    /** - `puerto donde escucha el servidor del test` */
    const port = Number(address.port);

    //  -----  cerrar el servidor al terminar el test  -----
    t.after(async () => {

        //  -----  liberar el puerto del test  -----
        await closeServer(server);
    });

    /** - `espera a que este proceso deje de escuchar en el puerto` */
    const waiting = waitForProcessIdsToLeavePorts([port], [process.pid], 2000);

    //  -----  cerrar el servidor a los 100 ms  -----
    setTimeout(() => {

        //  -----  liberar el puerto mientras la espera sigue en curso  -----
        closeServer(server);
    }, 100);

    /** - `resultado de la espera` */
    const leftPorts = await waiting;

    //  -----  la espera termina con éxito  -----
    assert.equal(leftPorts, true);
});



//  -----  A6: la espera devuelve false si el puerto sigue ocupado  -----
test('waitForProcessIdsToLeavePorts devuelve false si el puerto sigue ocupado', { skip: SKIP_REASON }, async (t) => {

    /** - `servidor que escucha en un puerto efímero` */
    const server = await listenOn(0, '127.0.0.1');

    /** @type {import('node:net').AddressInfo} - `dirección real del servidor` */
    const address = /** @type {import('node:net').AddressInfo} */ (server.address());

    /** - `puerto donde escucha el servidor del test` */
    const port = Number(address.port);

    //  -----  cerrar el servidor al terminar el test  -----
    t.after(async () => {

        //  -----  liberar el puerto del test  -----
        await closeServer(server);
    });

    /** - `resultado de la espera con el puerto todavía ocupado` */
    const leftPorts = await waitForProcessIdsToLeavePorts([port], [process.pid], 200);

    //  -----  la espera agota el tiempo sin éxito  -----
    assert.equal(leftPorts, false);
});



//  -----  A6: sin procesos registra el aviso y no sale del proceso  -----
test('stopServerInstance sin procesos registra el aviso y vuelve sin salir', { skip: SKIP_REASON }, async (t) => {

    /** - `puerto libre en el que no escucha nadie` */
    const freePort = await findFreePort();

    /** @type {string[]} - `líneas capturadas de console.log` */
    const messages = [];

    /** - `console.log original para restaurar` */
    const originalLog = console.log;

    //  -----  espiar console.log para capturar la salida del logger  -----
    console.log = (...args) => {

        //  -----  guardar la línea emitida como texto  -----
        messages.push(args.map(String).join(' '));
    };

    //  -----  restaurar el console.log original al terminar  -----
    t.after(() => {

        //  -----  devolver el console.log del proceso  -----
        console.log = originalLog;
    });

    //  -----  sin procesos la función vuelve sin lanzar ni salir  -----
    await stopServerInstance({
        ports: [freePort],
        serverScripts: ['x'],
        instanceLabel: 'prueba',
        projectRoot: process.cwd(),
    });

    /** - `texto completo de las líneas capturadas` */
    const output = messages.join('\n');

    //  -----  la salida lleva el prefijo del logger de los helpers  -----
    assert.ok(output.includes('[spa-server/stop-server-helpers]'));

    //  -----  la salida avisa de que no hay instancia activa  -----
    assert.ok(output.includes(`No hay ninguna instancia activa de x escuchando entre los puertos ${freePort} y ${freePort}.`));
});

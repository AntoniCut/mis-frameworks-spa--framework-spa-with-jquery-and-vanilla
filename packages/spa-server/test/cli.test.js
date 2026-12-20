/*
    *  ------------------------------------------------------------------  *
    *  -----  cli.test.js  --  /packages/spa-server/test/cli.test.js  -----  *
    *  ------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  lanzar los scripts de consola como subprocesos  -----
import { spawn } from 'node:child_process';

//  -----  preparar proyectos temporales y leer el código fuente  -----
import fs from 'node:fs';

//  -----  puertos efímeros para los servidores de prueba  -----
import net from 'node:net';

//  -----  directorio temporal del sistema  -----
import os from 'node:os';

//  -----  unir rutas  -----
import path from 'node:path';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  resolver la carpeta src desde este archivo  -----
import { fileURLToPath } from 'node:url';

//  -----  ss y ps falsos para los stop scripts  -----
import { createFakeProcessBin } from './helpers/fake-process-bin.js';



/** - `carpeta src del paquete spa-server` */
const SRC_DIR = fileURLToPath(new URL('../src', import.meta.url));

/** - `archivos con createLogger y su scope esperado` */
const LOGGER_FILES = [
    ['dev-server.js', 'spa-server/dev-server'],
    ['preview-server.js', 'spa-server/preview-server'],
    ['stop-dev-server.js', 'spa-server/stop-dev-server'],
    ['stop-preview-server.js', 'spa-server/stop-preview-server'],
    ['stop-server-helpers.js', 'spa-server/stop-server-helpers'],
];

/** - `motivo para saltear los tests de parada fuera de linux` */
const STOP_SKIP_REASON = process.platform !== 'linux'
    ? 'solo linux: los stop scripts usan ss, ps, /proc y ejecutables falsos POSIX'
    : false;



/**
 * -------------------------------------------
 * -----  `scriptPathFromSrc(fileName)`  -----
 * -------------------------------------------
 * - Devuelve la ruta absoluta de un archivo de src.
 * @param {string} fileName - Nombre del archivo dentro de src.
 * @return {string} - `Ruta absoluta del archivo`.
 */
const scriptPathFromSrc = (fileName) => path.join(SRC_DIR, fileName);



/**
 * --------------------------------------------
 * -----  `createTempProject(t, prefix)`  -----
 * --------------------------------------------
 * - Crea un proyecto temporal y lo borra al terminar el test.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {string} prefix - Prefijo del directorio temporal.
 * @return {string} - `Ruta real del proyecto temporal`.
 */
const createTempProject = (t, prefix) => {

    /** - `ruta real del proyecto temporal` */
    const projectRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));

    //  -----  borrar el proyecto al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal  -----
        fs.rmSync(projectRoot, { recursive: true, force: true });
    });

    //  -----  devolver la ruta real del proyecto  -----
    return projectRoot;
};



/**
 * ------------------------------
 * -----  `findFreePort()`  -----
 * ------------------------------
 * - Reserva un puerto efímero en 127.0.0.1 y lo libera antes de devolverlo.
 * @return {Promise<number>} - `Puerto libre en 127.0.0.1`.
 */
const findFreePort = () => new Promise((resolve, reject) => {

    /** - `servidor temporal que reserva el puerto` */
    const server = net.createServer();

    //  -----  propagar el error de apertura  -----
    server.once('error', reject);

    //  -----  reservar un puerto efímero en la interfaz local  -----
    server.listen(0, '127.0.0.1', () => {

        /** @type {import('node:net').AddressInfo} - `dirección real del servidor` */
        const address = /** @type {import('node:net').AddressInfo} */ (server.address());

        /** - `puerto efímero reservado` */
        const port = Number(address.port);

        //  -----  liberar el puerto antes de devolverlo  -----
        server.close(() => {

            //  -----  devolver el puerto ya libre  -----
            resolve(port);
        });
    });
});



/**
 * ------------------------------------------------
 * -----  `startScript(scriptFile, options)`  -----
 * ------------------------------------------------
 * - Lanza un script de src con el node actual y recoge su salida.
 * @param {string} scriptFile - Nombre del archivo dentro de src.
 * @param {{ cwd: string, env: NodeJS.ProcessEnv }} options - Directorio de trabajo y entorno del proceso.
 * @return {{ child: import('node:child_process').ChildProcess, exitPromise: Promise<{ code: number | null, signal: string | null }>, readOutput: () => string }} - `Proceso, terminación y salida acumulada`.
 */
const startScript = (scriptFile, options) => {

    /** - `directorio de trabajo y entorno del proceso hijo` */
    const { cwd, env } = options;

    /** - `proceso hijo que ejecuta el script de src` */
    const child = spawn(process.execPath, [scriptPathFromSrc(scriptFile)], { cwd, env });

    /** @type {string[]} - `trozos de salida estándar y de error ya recibidos` */
    const chunks = [];

    //  -----  acumular la salida estándar  -----
    child.stdout.on('data', (chunk) => {

        //  -----  guardar el trozo de stdout  -----
        chunks.push(chunk.toString());
    });

    //  -----  acumular la salida de error  -----
    child.stderr.on('data', (chunk) => {

        //  -----  guardar el trozo de stderr  -----
        chunks.push(chunk.toString());
    });

    /** - `promesa que resuelve con el código y la señal de salida` */
    const exitPromise = new Promise((resolve) => {

        //  -----  resolver cuando el proceso termina  -----
        child.on('close', (code, signal) => {

            //  -----  devolver el código y la señal de salida  -----
            resolve({ code, signal });
        });
    });

    //  -----  devolver el proceso, su terminación y su salida  -----
    return {

        /** - `proceso hijo lanzado` */
        child,

        /** - `promesa de terminación del proceso` */
        exitPromise,

        /** - `texto acumulado de stdout y stderr` */
        readOutput: () => chunks.join(''),
    };
};



/**
 * ------------------------------------
 * -----  `trackChild(t, child)`  -----
 * ------------------------------------
 * - Mata el proceso hijo al terminar el test si sigue vivo.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {import('node:child_process').ChildProcess} child - Proceso a vigilar.
 * @return {void}
 */
const trackChild = (t, child) => {

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    t.after(() => {

        //  -----  forzar la muerte del proceso que quedó vivo  -----
        if (child.exitCode === null && child.signalCode === null) {

            //  -----  terminar el proceso hijo  -----
            child.kill('SIGKILL');
        }
    });
};



/**
 * -----------------------------------
 * -----  `fetchWithClose(url)`  -----
 * -----------------------------------
 * - Pide la url cerrando la conexión al terminar, para no dejar sockets vivos.
 * @param {string} url - Url que se pide.
 * @return {Promise<Response>} - `Respuesta del servidor`.
 */
const fetchWithClose = (url) => fetch(url, { headers: { connection: 'close' } });



/**
 * ---------------------------------------------------
 * -----  `waitForHttpResponse(url, timeoutMs)`  -----
 * ---------------------------------------------------
 * - Reintenta la petición hasta que el servidor responde o se agota el tiempo.
 * @param {string} url - Url que se sondea.
 * @param {number} timeoutMs - Tiempo máximo de espera en milisegundos.
 * @return {Promise<void>}
 */
const waitForHttpResponse = async (url, timeoutMs) => {

    /** - `instante límite de la espera` */
    const deadline = Date.now() + timeoutMs;

    /** - `último error de conexión recibido` */
    let lastError = null;

    //  -----  reintentar la petición hasta que el servidor responda  -----
    while (Date.now() < deadline) {

        //  -----  intentar hablar con el servidor  -----
        try {

            /** - `respuesta del servidor` */
            const response = await fetchWithClose(url);

            //  -----  consumir el cuerpo para cerrar la conexión  -----
            await response.text();

            //  -----  el servidor ya responde  -----
            return;
        }
        //  -----  mientras no escuche, esperar y reintentar  -----
        catch (error) {

            //  -----  guardar el último error de conexión  -----
            lastError = error;

            //  -----  esperar 100 ms antes de reintentar  -----
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
    }

    //  -----  sin respuesta a tiempo, fallar con el último error  -----
    throw new Error(`El servidor no respondió en ${url}: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
};



/**
 * ------------------------------------------------------------
 * -----  `spawnServerProcess(t, cwd, serverScriptPath)`  -----
 * ------------------------------------------------------------
 * - Crea el script del servidor simulado y lo lanza en marcha.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {string} cwd - Directorio de trabajo del proceso hijo.
 * @param {string} serverScriptPath - Ruta del script que simula el servidor.
 * @return {import('node:child_process').ChildProcess} - `Proceso hijo en marcha`.
 */
const spawnServerProcess = (t, cwd, serverScriptPath) => {

    //  -----  crear la carpeta del script del servidor simulado  -----
    fs.mkdirSync(path.dirname(serverScriptPath), { recursive: true });

    //  -----  escribir el script que solo espera para simular el servidor  -----
    fs.writeFileSync(serverScriptPath, 'setTimeout(() => {}, 60000);\n', 'utf8');

    /** - `proceso hijo que simula el servidor en marcha` */
    const child = spawn(process.execPath, [serverScriptPath], { cwd, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    //  -----  devolver el proceso hijo  -----
    return child;
};



/**
 * --------------------------------------------------
 * -----  `waitForChildExit(child, timeoutMs)`  -----
 * --------------------------------------------------
 * - Espera a que el proceso hijo termine dentro del tiempo límite.
 * @param {import('node:child_process').ChildProcess} child - Proceso a esperar.
 * @param {number} timeoutMs - Tiempo máximo de espera en milisegundos.
 * @return {Promise<boolean>} - `true` si el proceso terminó a tiempo.
 */
const waitForChildExit = (child, timeoutMs) => new Promise((resolve) => {

    //  -----  si el proceso ya terminó, informar de inmediato  -----
    if (child.exitCode !== null || child.signalCode !== null) {

        //  -----  el proceso ya no está vivo  -----
        resolve(true);

        //  -----  salir del manejador  -----
        return;
    }

    //  -----  dar por terminada la espera si pasa el tiempo límite  -----
    const timer = setTimeout(() => {

        //  -----  el proceso sigue vivo  -----
        resolve(false);
    }, timeoutMs);

    //  -----  resolver en cuanto el proceso termine  -----
    child.once('exit', () => {

        //  -----  cancelar el tiempo límite  -----
        clearTimeout(timer);

        //  -----  el proceso terminó  -----
        resolve(true);
    });
});



/**
 * ------------------------------------------------------------------------
 * -----  `waitForExit(t, exitPromise, child, timeoutMs, readOutput)`  -----
 * ------------------------------------------------------------------------
 * - Espera la terminación de un proceso hijo con un tiempo límite acotado.
 * - Si agota el tiempo, mata el proceso con SIGKILL, lo recolecta y falla el test con la salida recogida.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {Promise<{ code: number | null, signal: string | null }>} exitPromise - Promesa de terminación del proceso.
 * @param {import('node:child_process').ChildProcess} child - Proceso hijo que se espera.
 * @param {number} [timeoutMs] - Tiempo máximo de espera en milisegundos.
 * @param {() => string} [readOutput] - Lector de la salida acumulada del proceso.
 * @return {Promise<{ code: number | null, signal: string | null }>} - `Terminación observada del proceso`.
 */
const waitForExit = (t, exitPromise, child, timeoutMs = 10000, readOutput = () => '') => {

    //  -----  asegurar que el proceso se mate al terminar el test si quedó vivo  -----
    trackChild(t, child);

    //  -----  esperar la terminación con un temporizador acotado  -----
    return new Promise((resolve, reject) => {

        /** - `indica si la espera agotó su tiempo límite` */
        let timedOut = false;

        /** - `temporizador que dispara la muerte del proceso al agotarse el tiempo` */
        const timer = setTimeout(() => {

            //  -----  marcar que la espera agotó su tiempo límite  -----
            timedOut = true;

            //  -----  forzar la muerte del proceso hijo  -----
            child.kill('SIGKILL');
        }, timeoutMs);

        //  -----  resolver cuando el proceso termine  -----
        exitPromise.then((exit) => {

            //  -----  cancelar el temporizador de la espera  -----
            clearTimeout(timer);

            //  -----  si la espera agotó su tiempo límite, fallar con la salida recogida  -----
            if (timedOut) {

                //  -----  fallar el test con un error de aserción y la salida del proceso  -----
                reject(new assert.AssertionError({ message: `El proceso no terminó en ${timeoutMs} ms. Salida recogida:\n${readOutput()}` }));

                //  -----  terminar el manejador  -----
                return;
            }

            //  -----  devolver la terminación observada  -----
            resolve(exit);
        });
    });
};



/**
 * -----------------------------------------
 * -----  `runStopScript(t, options)`  -----
 * -----------------------------------------
 * - Lanza un stop script con el PATH falso y el puerto indicado.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {{ scriptFile: string, projectRoot: string, portVariable: string, port: number, fakeBin: { envPath: string } }} options - Caso a ejecutar.
 * @return {Promise<{ exit: { code: number | null, signal: string | null }, output: string }>} - `Terminación y salida del stop`.
 */
const runStopScript = async (t, options) => {

    /** - `script, proyecto, variable de puerto, puerto y PATH falso del caso` */
    const { scriptFile, projectRoot, portVariable, port, fakeBin } = options;

    //  -----  lanzar el stop con el PATH falso y el puerto del caso  -----
    const stop = startScript(scriptFile, {

        /** - `directorio del proyecto temporal` */
        cwd: projectRoot,

        /** - `entorno con el PATH falso y la variable de puerto` */
        env: { ...process.env, PATH: fakeBin.envPath, [portVariable]: String(port) },
    });

    //  -----  matar el stop al terminar el test si quedó vivo  -----
    trackChild(t, stop.child);

    //  -----  esperar a que el stop termine con un tiempo límite  -----
    const exit = await waitForExit(t, stop.exitPromise, stop.child, 10000, stop.readOutput);

    //  -----  devolver el código, la señal y la salida  -----
    return { exit, output: stop.readOutput() };
};



/**
 * ----------------------------------------------------------------
 * -----  `assertForeignProcessSurvives(t, options)`  -----
 * ----------------------------------------------------------------
 * - Comprueba que un stop no mata un proceso ajeno con una ruta parecida.
 * - El proceso ajeno corre desde el mismo proyecto y el `ss` falso lo reporta en el puerto.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {{ scriptFile: string, projectRoot: string, portVariable: string, foreignScriptPath: string }} options - Stop, proyecto, variable de puerto y ruta parecida del proceso ajeno.
 * @return {Promise<void>}
 */
const assertForeignProcessSurvives = async (t, options) => {

    /** - `stop, proyecto, variable de puerto y ruta parecida del proceso ajeno` */
    const { scriptFile, projectRoot, portVariable, foreignScriptPath } = options;

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `proceso hijo ajeno que simula el servidor en marcha` */
    const child = spawnServerProcess(t, projectRoot, foreignScriptPath);

    /** - `ss y ps falsos que reportan el proceso ajeno en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${foreignScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile,
        projectRoot,
        portVariable,
        port,
        fakeBin,
    });

    //  -----  el stop no reconoce el proceso ajeno y termina con error  -----
    assert.equal(exit.code, 1);

    //  -----  la salida avisa de que no hay instancia de este proyecto  -----
    assert.ok(output.includes('No se encontró ninguna instancia'));

    //  -----  la salida lista el pid del proceso ajeno  -----
    assert.ok(output.includes(`- PID ${child.pid}:`));

    //  -----  esperar un instante para confirmar que el proceso ajeno sigue vivo  -----
    await new Promise((resolve) => setTimeout(resolve, 200));

    //  -----  el proceso ajeno no terminó ni recibió señal  -----
    assert.equal(child.exitCode, null);
    assert.equal(child.signalCode, null);
};



//  -----  A7: el preview sirve el index compilado y el fallback spa  -----
test('preview-server sirve dist/index.html en / y en una ruta desconocida', async (t) => {

    /** - `proyecto temporal con build de producción` */
    const projectRoot = createTempProject(t, 'spa-server-cli-preview-');

    //  -----  crear la carpeta dist del proyecto temporal  -----
    fs.mkdirSync(path.join(projectRoot, 'dist'), { recursive: true });

    //  -----  escribir el index compilado con un marcador propio  -----
    fs.writeFileSync(path.join(projectRoot, 'dist', 'index.html'), '<html><body>PREVIEW-INDEX</body></html>', 'utf8');

    /** - `puerto libre para el preview` */
    const port = await findFreePort();

    /** - `entorno del preview con base raíz y el puerto libre` */
    const env = { ...process.env, SITE_BASE: '', PREVIEW_SERVER_PORT: String(port) };

    /** - `proceso del preview en marcha` */
    const preview = startScript('preview-server.js', { cwd: projectRoot, env });

    //  -----  matar el preview al terminar el test si sigue vivo  -----
    trackChild(t, preview.child);

    //  -----  esperar a que el preview escuche  -----
    await waitForHttpResponse(`http://127.0.0.1:${port}/`, 10000);

    /** - `respuesta de la raíz del preview` */
    const rootResponse = await fetchWithClose(`http://127.0.0.1:${port}/`);

    //  -----  la raíz responde 200 con el index compilado  -----
    assert.equal(rootResponse.status, 200);
    assert.ok((await rootResponse.text()).includes('PREVIEW-INDEX'));

    /** - `respuesta de una ruta interna desconocida` */
    const fallbackResponse = await fetchWithClose(`http://127.0.0.1:${port}/ruta-desconocida`);

    //  -----  la ruta desconocida cae en el index compilado  -----
    assert.equal(fallbackResponse.status, 200);
    assert.ok((await fallbackResponse.text()).includes('PREVIEW-INDEX'));

    //  -----  la salida identifica al preview  -----
    assert.ok(preview.readOutput().includes('[spa-server/preview-server]'));

    //  -----  pedir la parada ordenada del preview  -----
    preview.child.kill('SIGTERM');

    /** - `resultado de la terminación del preview` */
    const exit = await waitForExit(t, preview.exitPromise, preview.child, 10000, preview.readOutput);

    //  -----  el preview termina sin error  -----
    assert.equal(exit.code, 0);
});



//  -----  A7: sin build el preview sale con error  -----
test('preview-server sin dist sale con código 1 y registra el error', async (t) => {

    /** - `proyecto temporal sin build de producción` */
    const projectRoot = createTempProject(t, 'spa-server-cli-preview-');

    /** - `entorno del preview con base raíz y el puerto libre` */
    const env = { ...process.env, SITE_BASE: '', PREVIEW_SERVER_PORT: String(await findFreePort()) };

    /** - `proceso del preview en marcha` */
    const preview = startScript('preview-server.js', { cwd: projectRoot, env });

    //  -----  matar el preview al terminar el test si sigue vivo  -----
    trackChild(t, preview.child);

    //  -----  esperar a que el preview termine con un tiempo límite  -----
    const exit = await waitForExit(t, preview.exitPromise, preview.child, 10000, preview.readOutput);

    /** - `texto acumulado de stdout y stderr` */
    const output = preview.readOutput();

    //  -----  sin build el preview sale con código 1  -----
    assert.equal(exit.code, 1);

    //  -----  la salida nombra el error de build y el logger  -----
    assert.ok(output.includes('No existe un build de producción en dist/'));
    assert.ok(output.includes('[spa-server/preview-server]'));
});



//  -----  A8: con un puerto inválido el dev-server sale con error  -----
test('dev-server con DEV_SERVER_PORT inválido sale con código 1 y el error de puerto', async (t) => {

    /** - `proyecto temporal con config de motor` */
    const projectRoot = createTempProject(t, 'spa-server-cli-dev-');

    //  -----  escribir la config del proyecto que el dev-server importa  -----
    fs.writeFileSync(path.join(projectRoot, 'spa.config.js'), "export default { engine: 'jquery' };\n", 'utf8');

    /** - `entorno del dev-server con un puerto no numérico` */
    const env = { ...process.env, SITE_BASE: '', SPA_ENGINE: 'jquery', DEV_SERVER_PORT: 'abc' };

    /** - `proceso del dev-server en marcha` */
    const devServer = startScript('dev-server.js', { cwd: projectRoot, env });

    //  -----  matar el dev-server al terminar el test si sigue vivo  -----
    trackChild(t, devServer.child);

    //  -----  esperar a que el dev-server termine con un tiempo límite  -----
    const exit = await waitForExit(t, devServer.exitPromise, devServer.child, 10000, devServer.readOutput);

    /** - `texto acumulado de stdout y stderr` */
    const output = devServer.readOutput();

    //  -----  el puerto inválido corta el arranque con código 1  -----
    assert.equal(exit.code, 1);

    //  -----  la salida lleva el error de puerto y el logger del dev-server  -----
    assert.ok(output.includes('DEV_SERVER_PORT no es un puerto válido (NaN). Usa un entero entre 1 y 65535.'));
    assert.ok(output.includes('[spa-server/dev-server]'));
});



//  -----  A9: stop-dev sin proceso  -----
test('stop-dev-server sin proceso sale con código 0 y avisa de que no hay instancia', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre en el que no escucha nadie` */
    const port = await findFreePort();

    /** - `ss y ps falsos sin ningún proceso en escucha` */
    const fakeBin = createFakeProcessBin();

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  sin procesos el stop termina sin error  -----
    assert.equal(exit.code, 0);

    //  -----  la salida avisa de que no hay instancia activa  -----
    assert.ok(output.includes('No hay ninguna instancia activa de'));
});



//  -----  A9: stop-preview sin proceso  -----
test('stop-preview-server sin proceso sale con código 0 y avisa de que no hay instancia', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre en el que no escucha nadie` */
    const port = await findFreePort();

    /** - `ss y ps falsos sin ningún proceso en escucha` */
    const fakeBin = createFakeProcessBin();

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-preview-server.js',
        projectRoot,
        portVariable: 'PREVIEW_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  sin procesos el stop termina sin error  -----
    assert.equal(exit.code, 0);

    //  -----  la salida avisa de que no hay instancia activa  -----
    assert.ok(output.includes('No hay ninguna instancia activa de'));
});



//  -----  A9: stop-preview con la ruta instalada  -----
test('stop-preview-server detiene la instancia lanzada desde la ruta instalada', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script como si el paquete estuviera instalado en node_modules` */
    const serverScriptPath = path.join(projectRoot, 'node_modules', '@antonydevtech', 'spa-server', 'src', 'preview-server.js');

    /** - `proceso hijo que simula el servidor en marcha` */
    const child = spawnServerProcess(t, projectRoot, serverScriptPath);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-preview-server.js',
        projectRoot,
        portVariable: 'PREVIEW_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia instalada  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de preview detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-dev con la ruta instalada  -----
test('stop-dev-server detiene la instancia lanzada desde la ruta instalada', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script como si el paquete estuviera instalado en node_modules` */
    const serverScriptPath = path.join(projectRoot, 'node_modules', '@antonydevtech', 'spa-server', 'src', 'dev-server.js');

    /** - `proceso hijo que simula el servidor en marcha` */
    const child = spawnServerProcess(t, projectRoot, serverScriptPath);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia instalada  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-preview con la ruta del monorepo  -----
test('stop-preview-server detiene la instancia lanzada desde la ruta del monorepo', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script como si el paquete estuviera dentro del monorepo` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'preview-server.js');

    /** - `proceso hijo que simula el servidor en marcha` */
    const child = spawnServerProcess(t, projectRoot, serverScriptPath);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-preview-server.js',
        projectRoot,
        portVariable: 'PREVIEW_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  la ruta del monorepo sigue funcionando  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de preview detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-dev con la ruta del monorepo  -----
test('stop-dev-server detiene la instancia lanzada desde la ruta del monorepo', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script como si el paquete estuviera dentro del monorepo` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    /** - `proceso hijo que simula el servidor en marcha` */
    const child = spawnServerProcess(t, projectRoot, serverScriptPath);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  la ruta del monorepo sigue funcionando  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-preview no mata un proceso ajeno en otro-spa-server  -----
test('stop-preview-server no detiene un proceso ajeno en otro-spa-server', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    //  -----  el stop no debe confundir una ruta parecida con el script del proyecto  -----
    await assertForeignProcessSurvives(t, {
        scriptFile: 'stop-preview-server.js',
        projectRoot,
        portVariable: 'PREVIEW_SERVER_PORT',
        foreignScriptPath: path.join(projectRoot, 'otro-spa-server', 'src', 'preview-server.js'),
    });
});



//  -----  A9: stop-preview no mata un proceso ajeno en @antroscope  -----
test('stop-preview-server no detiene un proceso ajeno en @antroscope', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    //  -----  el stop no debe confundir un paquete parecido con el instalado del proyecto  -----
    await assertForeignProcessSurvives(t, {
        scriptFile: 'stop-preview-server.js',
        projectRoot,
        portVariable: 'PREVIEW_SERVER_PORT',
        foreignScriptPath: path.join(projectRoot, 'node_modules', '@antroscope', 'spa-server', 'src', 'preview-server.js'),
    });
});



//  -----  A9: stop-dev no mata un proceso ajeno en otro-spa-server  -----
test('stop-dev-server no detiene un proceso ajeno en otro-spa-server', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    //  -----  el stop no debe confundir una ruta parecida con el script del proyecto  -----
    await assertForeignProcessSurvives(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        foreignScriptPath: path.join(projectRoot, 'otro-spa-server', 'src', 'dev-server.js'),
    });
});



//  -----  A9: stop-dev no mata un proceso ajeno con la ruta propia entre comillas  -----
test('stop-dev-server no detiene un proceso ajeno con la ruta propia entre comillas', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta propia del script usada como argumento entre comillas` */
    const expectedPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    /** - `proceso hijo ajeno con la ruta propia entre comillas en sus argumentos` */
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000);', `"${expectedPath}"`], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso ajeno en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node -e setTimeout(() => {}, 60000); "${expectedPath}"` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop no reconoce el proceso ajeno y termina con error  -----
    assert.equal(exit.code, 1);

    //  -----  la salida avisa de que no hay instancia de este proyecto  -----
    assert.ok(output.includes('No se encontró ninguna instancia'));

    //  -----  esperar un instante para confirmar que el proceso ajeno sigue vivo  -----
    await new Promise((resolve) => setTimeout(resolve, 200));

    //  -----  el proceso ajeno no terminó ni recibió señal  -----
    assert.equal(child.exitCode, null);
    assert.equal(child.signalCode, null);
});



//  -----  A9: stop-dev reconoce la ruta del proyecto con espacios  -----
test('stop-dev-server reconoce la ruta del proyecto con espacios', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal cuyo directorio contiene espacios` */
    const projectRoot = createTempProject(t, 'spa-server cli stop ');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script dentro del monorepo con espacios en el proyecto` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    /** - `proceso hijo que simula el servidor en marcha` */
    const child = spawnServerProcess(t, projectRoot, serverScriptPath);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del proyecto  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-dev no mata un proceso ajeno con la ruta propia como argumento de datos  -----
test('stop-dev-server no detiene un proceso ajeno con la ruta propia como argumento de datos', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta propia instalada usada como argumento de datos sin comillas` */
    const expectedPath = path.join(projectRoot, 'node_modules', '@antonydevtech', 'spa-server', 'src', 'dev-server.js');

    /** - `proceso hijo ajeno con la ruta propia como argumento de datos` */
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000);', expectedPath], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso ajeno en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node -e setTimeout(() => {}, 60000); ${expectedPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop no reconoce el proceso ajeno y termina con error  -----
    assert.equal(exit.code, 1);

    //  -----  la salida avisa de que no hay instancia de este proyecto  -----
    assert.ok(output.includes('No se encontró ninguna instancia'));

    //  -----  esperar un instante para confirmar que el proceso ajeno sigue vivo  -----
    await new Promise((resolve) => setTimeout(resolve, 200));

    //  -----  el proceso ajeno no terminó ni recibió señal  -----
    assert.equal(child.exitCode, null);
    assert.equal(child.signalCode, null);
});



//  -----  A9: stop-dev no mata un proceso ajeno con --eval= y la ruta propia  -----
test('stop-dev-server no detiene un proceso ajeno con --eval= y la ruta propia', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta propia instalada usada como argumento tras --eval=` */
    const expectedPath = path.join(projectRoot, 'node_modules', '@antonydevtech', 'spa-server', 'src', 'dev-server.js');

    /** - `proceso hijo ajeno que ejecuta código en línea con la ruta propia como argumento` */
    const child = spawn(process.execPath, ['--eval=setTimeout(()=>{},60000);', expectedPath], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso ajeno en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node --eval=setTimeout(()=>{},60000); ${expectedPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop no reconoce el proceso ajeno y termina con error  -----
    assert.equal(exit.code, 1);

    //  -----  la salida avisa de que no hay instancia de este proyecto  -----
    assert.ok(output.includes('No se encontró ninguna instancia'));

    //  -----  esperar un instante para confirmar que el proceso ajeno sigue vivo  -----
    await new Promise((resolve) => setTimeout(resolve, 200));

    //  -----  el proceso ajeno no terminó ni recibió señal  -----
    assert.equal(child.exitCode, null);
    assert.equal(child.signalCode, null);
});



//  -----  A9: stop-dev reconoce la instancia tras una opción con valor  -----
test('stop-dev-server reconoce la instancia tras una opción con valor', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script dentro del monorepo` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    //  -----  escribir el archivo de precarga que consume --require  -----
    fs.writeFileSync(path.join(projectRoot, 'preload.js'), '// noop\n', 'utf8');

    //  -----  crear la carpeta del script del servidor simulado  -----
    fs.mkdirSync(path.dirname(serverScriptPath), { recursive: true });

    //  -----  escribir el script que solo espera para simular el servidor  -----
    fs.writeFileSync(serverScriptPath, 'setTimeout(() => {}, 60000);\n', 'utf8');

    /** - `proceso hijo propio lanzado con --require antes del script` */
    const child = spawn(process.execPath, ['--require', './preload.js', serverScriptPath], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node --require ./preload.js ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del proyecto  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-dev reconoce la ruta relativa  -----
test('stop-dev-server reconoce la ruta relativa', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script dentro del monorepo` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    //  -----  crear la carpeta del script del servidor simulado  -----
    fs.mkdirSync(path.dirname(serverScriptPath), { recursive: true });

    //  -----  escribir el script que solo espera para simular el servidor  -----
    fs.writeFileSync(serverScriptPath, 'setTimeout(() => {}, 60000);\n', 'utf8');

    /** - `proceso hijo lanzado con la ruta relativa al proyecto` */
    const child = spawn(process.execPath, ['packages/spa-server/src/dev-server.js'], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: 'node packages/spa-server/src/dev-server.js' });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del proyecto  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-dev reconoce la ruta relativa con ./  -----
test('stop-dev-server reconoce la ruta relativa con ./', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script dentro del monorepo` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    //  -----  crear la carpeta del script del servidor simulado  -----
    fs.mkdirSync(path.dirname(serverScriptPath), { recursive: true });

    //  -----  escribir el script que solo espera para simular el servidor  -----
    fs.writeFileSync(serverScriptPath, 'setTimeout(() => {}, 60000);\n', 'utf8');

    /** - `proceso hijo lanzado con la ruta relativa con ./` */
    const child = spawn(process.execPath, ['./packages/spa-server/src/dev-server.js'], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: 'node ./packages/spa-server/src/dev-server.js' });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del proyecto  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A9: stop-dev reconoce la instancia tras --env-file  -----
test('stop-dev-server reconoce la instancia tras --env-file', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal desde el que corre el stop` */
    const projectRoot = createTempProject(t, 'spa-server-cli-stop-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta del script dentro del monorepo` */
    const serverScriptPath = path.join(projectRoot, 'packages', 'spa-server', 'src', 'dev-server.js');

    //  -----  escribir el archivo de variables no sensible que consume --env-file  -----
    fs.writeFileSync(path.join(projectRoot, 'vars.txt'), 'DEMO_VAR=1\n', 'utf8');

    //  -----  crear la carpeta del script del servidor simulado  -----
    fs.mkdirSync(path.dirname(serverScriptPath), { recursive: true });

    //  -----  escribir el script que solo espera para simular el servidor  -----
    fs.writeFileSync(serverScriptPath, 'setTimeout(() => {}, 60000);\n', 'utf8');

    /** - `proceso hijo lanzado con --env-file separado antes del script` */
    const child = spawn(process.execPath, ['--env-file', './vars.txt', serverScriptPath], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    /** - `ss y ps falsos que reportan el proceso hijo en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node --env-file ./vars.txt ${serverScriptPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop` */
    const { exit, output } = await runStopScript(t, {
        scriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del proyecto  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(child, 5000), true);
});



//  -----  A10: versión y scope del logger en los cinco archivos  -----
test('los cinco createLogger usan version 0.1.0 con su scope', () => {

    //  -----  recorrer cada archivo con logger  -----
    for (const [fileName, scope] of LOGGER_FILES) {

        /** - `código fuente del archivo con logger` */
        const source = fs.readFileSync(scriptPathFromSrc(fileName), 'utf8');

        //  -----  el archivo declara el scope de su logger  -----
        assert.ok(source.includes(`scope: '${scope}'`), `${fileName} no declara el scope ${scope}`);

        //  -----  el logger usa la versión publicable del paquete  -----
        assert.ok(source.includes("version: '0.1.0'"), `${fileName} no usa version: '0.1.0'`);
    }
});



//  -----  A10: src no llama a console directamente  -----
test('src/ no usa console.* en ninguno de sus archivos', () => {

    /** - `nombres de los módulos de src` */
    const sourceFiles = fs.readdirSync(SRC_DIR).filter((fileName) => fileName.endsWith('.js'));

    //  -----  la carpeta src debe tener módulos  -----
    assert.ok(sourceFiles.length > 0);

    //  -----  recorrer cada módulo de src  -----
    for (const fileName of sourceFiles) {

        /** - `código fuente del módulo` */
        const source = fs.readFileSync(path.join(SRC_DIR, fileName), 'utf8');

        //  -----  el módulo no puede llamar a console directamente  -----
        assert.doesNotMatch(source, /\bconsole\s*\./, fileName);
    }
});

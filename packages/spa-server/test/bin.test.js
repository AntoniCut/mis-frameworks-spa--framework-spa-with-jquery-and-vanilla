/*
    *  ------------------------------------------------------------------  *
    *  -----  bin.test.js  --  /packages/spa-server/test/bin.test.js  -----  *
    *  ------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  lanzar los bins como subprocesos  -----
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

//  -----  resolver la carpeta del paquete desde este archivo  -----
import { fileURLToPath } from 'node:url';

//  -----  ss y ps falsos para los stop scripts  -----
import { createFakeProcessBin } from './helpers/fake-process-bin.js';



/** - `carpeta raíz del paquete spa-server` */
const PACKAGE_ROOT = fileURLToPath(new URL('..', import.meta.url));

/** - `carpeta src del paquete spa-server` */
const SRC_DIR = path.join(PACKAGE_ROOT, 'src');

/** - `ruta del package.json del paquete` */
const PACKAGE_JSON_PATH = path.join(PACKAGE_ROOT, 'package.json');

/** - `motivo para saltear los tests de bins fuera de linux` */
const STOP_SKIP_REASON = process.platform !== 'linux'
    ? 'solo linux: los bins y los stop scripts usan shebang, symlinks, ss, ps y /proc'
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
 * -----  `writeExecutableFile(file, text)`  -----
 * ------------------------------------------------
 * - Escribe un archivo ejecutable creando antes sus carpetas.
 * @param {string} file - Ruta absoluta del archivo.
 * @param {string} text - Contenido del archivo.
 * @return {void}
 */
const writeExecutableFile = (file, text) => {

    //  -----  crear las carpetas necesarias del archivo  -----
    fs.mkdirSync(path.dirname(file), { recursive: true });

    //  -----  escribir el contenido del archivo  -----
    fs.writeFileSync(file, text, 'utf8');

    //  -----  dar permiso de ejecución al archivo  -----
    fs.chmodSync(file, 0o755);
};



/**
 * ----------------------------------------------------
 * -----  `writeSimulatedServer(projectRoot, name)`  -----
 * ----------------------------------------------------
 * - Escribe un servidor simulado ejecutable en node_modules del proyecto.
 * @param {string} projectRoot - Directorio del proyecto temporal.
 * @param {string} name - Nombre del archivo del servidor dentro de src.
 * @return {string} - `Ruta absoluta del servidor simulado`.
 */
const writeSimulatedServer = (projectRoot, name) => {

    /** - `ruta del servidor simulado dentro de node_modules` */
    const serverPath = path.join(projectRoot, 'node_modules', '@antonydevtech', 'spa-server', 'src', name);

    //  -----  escribir el servidor con shebang que solo espera  -----
    writeExecutableFile(serverPath, '#!/usr/bin/env node\nsetTimeout(() => {}, 60000);\n');

    //  -----  devolver la ruta del servidor simulado  -----
    return serverPath;
};



/**
 * ------------------------------------------------
 * -----  `linkBin(projectRoot, name, target)`  -----
 * ------------------------------------------------
 * - Crea un symlink de bin en node_modules/.bin apuntando al destino.
 * @param {string} projectRoot - Directorio del proyecto temporal.
 * @param {string} name - Nombre del binario.
 * @param {string} target - Ruta absoluta del script destino.
 * @return {string} - `Ruta absoluta del binario enlazado`.
 */
const linkBin = (projectRoot, name, target) => {

    /** - `ruta del binario dentro de node_modules/.bin` */
    const binPath = path.join(projectRoot, 'node_modules', '.bin', name);

    //  -----  crear la carpeta node_modules/.bin  -----
    fs.mkdirSync(path.dirname(binPath), { recursive: true });

    //  -----  enlazar el binario con ruta relativa como hace el gestor de paquetes  -----
    fs.symlinkSync(path.relative(path.dirname(binPath), target), binPath);

    //  -----  devolver la ruta del binario  -----
    return binPath;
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
 * -----------------------------------------------------------
 * -----  `startExecutable(t, executablePath, options)`  -----
 * -----------------------------------------------------------
 * - Lanza un ejecutable con shebang y recoge su salida.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {string} executablePath - Ruta del binario o script ejecutable.
 * @param {{ cwd: string, env: NodeJS.ProcessEnv }} options - Directorio de trabajo y entorno del proceso.
 * @return {{ child: import('node:child_process').ChildProcess, exitPromise: Promise<{ code: number | null, signal: string | null }>, readOutput: () => string }} - `Proceso, terminación y salida acumulada`.
 */
const startExecutable = (t, executablePath, options) => {

    /** - `directorio de trabajo y entorno del proceso hijo` */
    const { cwd, env } = options;

    /** - `proceso hijo que ejecuta el binario` */
    const child = spawn(executablePath, [], { cwd, env });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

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
 * -----------------------------------------------
 * -----  `waitForProcessStart(processId)`  -----
 * -----------------------------------------------
 * - Espera a que /proc muestre los argumentos del proceso recién lanzado.
 * @param {number | undefined} processId - PID del proceso.
 * @return {Promise<void>}
 */
const waitForProcessStart = async (processId) => {

    //  -----  exigir un pid válido del proceso hijo  -----
    if (typeof processId !== 'number') {

        //  -----  fallar si el proceso no tiene pid  -----
        throw new Error('El proceso hijo no tiene PID.');
    }

    /** - `instante límite de la espera` */
    const deadline = Date.now() + 3000;

    //  -----  esperar hasta que el proceso aparezca en /proc  -----
    while (Date.now() < deadline) {

        //  -----  intentar leer los argumentos del proceso  -----
        try {

            /** - `contenido de cmdline del proceso` */
            const cmdline = fs.readFileSync(`/proc/${processId}/cmdline`, 'utf8');

            //  -----  si ya hay argumentos, el proceso arrancó  -----
            if (cmdline.length > 0) {

                //  -----  terminar la espera  -----
                return;
            }
        }
        //  -----  mientras el proceso no aparece, seguir esperando  -----
        catch {

            //  -----  esperar 20 ms antes de reintentar  -----
            await new Promise((resolve) => setTimeout(resolve, 20));
        }
    }

    //  -----  sin argumentos a tiempo, fallar el test  -----
    throw new Error(`El proceso ${processId} no apareció en /proc.`);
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
 * ----------------------------------------
 * -----  `runStopBin(t, options)`  -----
 * ----------------------------------------
 * - Lanza el bin de parada desde el proyecto temporal con el PATH falso.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {{ stopBinName: string, stopScriptFile: string, projectRoot: string, portVariable: string, port: number, fakeBin: { envPath: string } }} options - Caso a ejecutar.
 * @return {Promise<{ exit: { code: number | null, signal: string | null }, output: string }>} - `Terminación y salida del stop`.
 */
const runStopBin = async (t, options) => {

    /** - `bin de parada, script, proyecto, variable de puerto, puerto y PATH falso del caso` */
    const { stopBinName, stopScriptFile, projectRoot, portVariable, port, fakeBin } = options;

    /** - `ruta del bin de parada enlazado al script real del paquete` */
    const stopBinPath = linkBin(projectRoot, stopBinName, scriptPathFromSrc(stopScriptFile));

    /** - `proceso del bin de parada` */
    const stop = startExecutable(t, stopBinPath, {

        /** - `directorio del proyecto temporal` */
        cwd: projectRoot,

        /** - `entorno con el PATH falso y la variable de puerto` */
        env: { ...process.env, PATH: fakeBin.envPath, [portVariable]: String(port) },
    });

    //  -----  esperar a que el stop termine con un tiempo límite  -----
    const exit = await waitForExit(t, stop.exitPromise, stop.child, 10000, stop.readOutput);

    //  -----  devolver el código, la señal y la salida  -----
    return { exit, output: stop.readOutput() };
};



//  -----  S1: metadata de bins, shebang y permisos  -----
test('package.json declara los bin públicos con shebang y permiso de ejecución', () => {

    /** @type {{ bin: Record<string, string>, files: string[] }} - `manifiesto del paquete` */
    const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));

    //  -----  el manifiesto declara exactamente los cuatro bins públicos  -----
    assert.deepEqual(packageJson.bin, {
        'spa-server-dev': './src/dev-server.js',
        'spa-server-stop-dev': './src/stop-dev-server.js',
        'spa-server-preview': './src/preview-server.js',
        'spa-server-stop-preview': './src/stop-preview-server.js',
    });

    //  -----  la carpeta src entra en el tarball para incluir los bins  -----
    assert.ok(packageJson.files.includes('src'));

    //  -----  recorrer cada bin declarado  -----
    for (const [binName, relativePath] of Object.entries(packageJson.bin)) {

        /** - `ruta absoluta del entrypoint del bin` */
        const entryPath = path.resolve(PACKAGE_ROOT, relativePath);

        /** - `código fuente del entrypoint` */
        const source = fs.readFileSync(entryPath, 'utf8');

        //  -----  el entrypoint empieza con el shebang de node  -----
        assert.ok(source.startsWith('#!/usr/bin/env node\n'), `${binName} no empieza con el shebang`);

        //  -----  el entrypoint tiene permiso de ejecución  -----
        assert.notEqual(fs.statSync(entryPath).mode & 0o111, 0, `${binName} no tiene permiso de ejecución`);
    }
});



//  -----  S2/S3: arranque y parada de dev con los bins  -----
test('stop-dev-server detiene la instancia lanzada con spa-server-dev', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-server-bin-dev-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `servidor simulado en node_modules` */
    const serverPath = writeSimulatedServer(projectRoot, 'dev-server.js');

    /** - `bin spa-server-dev enlazado al servidor simulado` */
    const devBinPath = linkBin(projectRoot, 'spa-server-dev', serverPath);

    /** - `proceso del servidor lanzado a través del bin` */
    const server = startExecutable(t, devBinPath, { cwd: projectRoot, env: process.env });

    //  -----  esperar a que el servidor esté visible en /proc  -----
    await waitForProcessStart(server.child.pid);

    /** - `ss y ps falsos que reportan el proceso en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: server.child.pid, port, command: `node ${devBinPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop por el bin` */
    const { exit, output } = await runStopBin(t, {
        stopBinName: 'spa-server-stop-dev',
        stopScriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del bin  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(server.child, 5000), true);
});



//  -----  S2/S3: arranque y parada de preview con los bins  -----
test('stop-preview-server detiene la instancia lanzada con spa-server-preview', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-server-bin-preview-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `servidor simulado en node_modules` */
    const serverPath = writeSimulatedServer(projectRoot, 'preview-server.js');

    /** - `bin spa-server-preview enlazado al servidor simulado` */
    const previewBinPath = linkBin(projectRoot, 'spa-server-preview', serverPath);

    /** - `proceso del servidor lanzado a través del bin` */
    const server = startExecutable(t, previewBinPath, { cwd: projectRoot, env: process.env });

    //  -----  esperar a que el servidor esté visible en /proc  -----
    await waitForProcessStart(server.child.pid);

    /** - `ss y ps falsos que reportan el proceso en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: server.child.pid, port, command: `node ${previewBinPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop por el bin` */
    const { exit, output } = await runStopBin(t, {
        stopBinName: 'spa-server-stop-preview',
        stopScriptFile: 'stop-preview-server.js',
        projectRoot,
        portVariable: 'PREVIEW_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop reconoce y termina la instancia del bin  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de preview detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(server.child, 5000), true);
});



//  -----  S2/S3: layout pnpm con symlink y realpath  -----
test('stop-dev-server reconoce el bin con layout pnpm mediante realpath', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-server-bin-pnpm-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `ruta real del servidor dentro de node_modules/.pnpm` */
    const pnpmServerPath = path.join(
        projectRoot,
        'node_modules',
        '.pnpm',
        '@antonydevtech+spa-server@0.1.1',
        'node_modules',
        '@antonydevtech',
        'spa-server',
        'src',
        'dev-server.js',
    );

    //  -----  escribir el servidor simulado en la ruta real de pnpm  -----
    writeExecutableFile(pnpmServerPath, '#!/usr/bin/env node\nsetTimeout(() => {}, 60000);\n');

    /** - `raíz del paquete dentro de .pnpm` */
    const pnpmPackageRoot = path.dirname(path.dirname(pnpmServerPath));

    /** - `symlink del paquete en node_modules como lo crea pnpm` */
    const packageLinkPath = path.join(projectRoot, 'node_modules', '@antonydevtech', 'spa-server');

    //  -----  crear la carpeta @antonydevtech del symlink del paquete  -----
    fs.mkdirSync(path.dirname(packageLinkPath), { recursive: true });

    //  -----  enlazar el paquete a su carpeta real de .pnpm  -----
    fs.symlinkSync(path.relative(path.dirname(packageLinkPath), pnpmPackageRoot), packageLinkPath);

    //  -----  enlazar el bin al servidor real de .pnpm  -----
    linkBin(projectRoot, 'spa-server-dev', pnpmServerPath);

    /** - `proceso del servidor lanzado con la ruta real de pnpm` */
    const server = startExecutable(t, pnpmServerPath, { cwd: projectRoot, env: process.env });

    //  -----  esperar a que el servidor esté visible en /proc  -----
    await waitForProcessStart(server.child.pid);

    /** - `ss y ps falsos que reportan el proceso en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: server.child.pid, port, command: `node ${pnpmServerPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop por el bin` */
    const { exit, output } = await runStopBin(t, {
        stopBinName: 'spa-server-stop-dev',
        stopScriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop resuelve el realpath y termina la instancia  -----
    assert.equal(exit.code, 0);

    //  -----  la salida confirma la parada de la instancia  -----
    assert.ok(output.includes('Instancia de desarrollo detenida'));

    //  -----  el proceso hijo terminó tras el stop  -----
    assert.equal(await waitForChildExit(server.child, 5000), true);
});



//  -----  S2/S3: un bin de otro proyecto es ajeno  -----
test('stop-dev-server no detiene un proceso que ejecuta el bin de otro proyecto', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal que ejecuta el stop` */
    const projectRoot = createTempProject(t, 'spa-server-bin-own-');

    /** - `proyecto temporal dueño del bin ajeno` */
    const foreignRoot = createTempProject(t, 'spa-server-bin-foreign-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `servidor simulado del proyecto ajeno` */
    const foreignServerPath = writeSimulatedServer(foreignRoot, 'dev-server.js');

    /** - `bin del proyecto ajeno` */
    const foreignBinPath = linkBin(foreignRoot, 'spa-server-dev', foreignServerPath);

    /** - `proceso ajeno que ejecuta su bin desde el proyecto del stop` */
    const child = spawn(foreignBinPath, [], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    //  -----  esperar a que el proceso ajeno esté visible en /proc  -----
    await waitForProcessStart(child.pid);

    /** - `ss y ps falsos que reportan el proceso ajeno en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node ${foreignBinPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop por el bin` */
    const { exit, output } = await runStopBin(t, {
        stopBinName: 'spa-server-stop-dev',
        stopScriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop no reconoce el bin ajeno y termina con error  -----
    assert.equal(exit.code, 1);

    //  -----  la salida avisa de que no hay instancia de este proyecto  -----
    assert.ok(output.includes('No se encontró ninguna instancia'));

    //  -----  esperar un instante para confirmar que el proceso ajeno sigue vivo  -----
    await new Promise((resolve) => setTimeout(resolve, 200));

    //  -----  el proceso ajeno no terminó ni recibió señal  -----
    assert.equal(child.exitCode, null);
    assert.equal(child.signalCode, null);
});



//  -----  S2/S3: eval con la ruta del bin sigue rechazado  -----
test('stop-dev-server no detiene un proceso ajeno lanzado con --input-type=module -e y el bin', { skip: STOP_SKIP_REASON }, async (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-server-bin-eval-');

    /** - `puerto libre del caso` */
    const port = await findFreePort();

    /** - `servidor simulado en node_modules` */
    const serverPath = writeSimulatedServer(projectRoot, 'dev-server.js');

    /** - `bin spa-server-dev del proyecto` */
    const devBinPath = linkBin(projectRoot, 'spa-server-dev', serverPath);

    /** - `proceso ajeno que evalúa código en línea con la ruta del bin como argumento` */
    const child = spawn(process.execPath, ['--input-type=module', '-e', 'setTimeout(() => {}, 60000);', devBinPath], { cwd: projectRoot, stdio: 'ignore' });

    //  -----  matar el proceso al terminar el test si sigue vivo  -----
    trackChild(t, child);

    //  -----  esperar a que el proceso ajeno esté visible en /proc  -----
    await waitForProcessStart(child.pid);

    /** - `ss y ps falsos que reportan el proceso ajeno en el puerto` */
    const fakeBin = createFakeProcessBin({ processId: child.pid, port, command: `node --input-type=module -e setTimeout(() => {}, 60000); ${devBinPath}` });

    //  -----  borrar el PATH falso al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal del PATH falso  -----
        fakeBin.remove();
    });

    /** - `resultado del stop por el bin` */
    const { exit, output } = await runStopBin(t, {
        stopBinName: 'spa-server-stop-dev',
        stopScriptFile: 'stop-dev-server.js',
        projectRoot,
        portVariable: 'DEV_SERVER_PORT',
        port,
        fakeBin,
    });

    //  -----  el stop rechaza eval y termina con error  -----
    assert.equal(exit.code, 1);

    //  -----  la salida avisa de que no hay instancia de este proyecto  -----
    assert.ok(output.includes('No se encontró ninguna instancia'));

    //  -----  esperar un instante para confirmar que el proceso ajeno sigue vivo  -----
    await new Promise((resolve) => setTimeout(resolve, 200));

    //  -----  el proceso ajeno no terminó ni recibió señal  -----
    assert.equal(child.exitCode, null);
    assert.equal(child.signalCode, null);
});

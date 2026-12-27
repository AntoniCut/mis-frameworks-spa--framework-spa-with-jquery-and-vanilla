/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  stop-server-helpers.js  --  packages/spa-server/src/stop-server-helpers.js  -----  *
    *  ----------------------------------------------------------------------------------------  *
*/


import { execFile } from 'node:child_process';
import { realpathSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del cierre de instancias` */
const log = createLogger({
    scope: 'spa-server/stop-server-helpers',
    version: '0.1.1',
});



/** - `ejecuta comandos del sistema y retorna su salida estándar` */
const execFileAsync = promisify(execFile);



/**
 * -----------------------------------------
 * -----  `runCommand(command, args)`  -----
 * -----------------------------------------
 * - Ejecuta un comando del sistema y devuelve stdout.
 * @param {string} command - Comando a ejecutar.
 * @param {string[]} args - Argumentos del comando.
 * @return {Promise<string>} - Salida estándar del comando.
 */
const runCommand = async (command, args) => {

    //  -----  intentar ejecutar el comando  -----
    try {

        /** - `salida estándar del comando` */
        const { stdout } = await execFileAsync(command, args, { encoding: 'utf8' });

        //  -----  devolver la salida estándar  -----
        return stdout;
    }
    //  -----  si el comando falla, comprobar si el código 1 trae salida útil  -----
    catch (error) {

        /** @type {{ code?: number, stdout?: string }} - `error de execFile con código de salida y salida parcial` */
        const execError = /** @type {{ code?: number, stdout?: string }} */ (error);

        //  -----  si el código es 1 y hay stdout, devolverlo  -----
        if (typeof execError.stdout === 'string' && execError.code === 1)

            //  -----  devolver la salida estándar del comando fallido  -----
            return execError.stdout;


        //  -----  si no, relanzar el error  -----
        throw error;
    }
};



/**
 * ----------------------------------------------------
 * -----  `getProcessIdsListeningOnPorts(ports)`  -----
 * ----------------------------------------------------
 * - Devuelve los PID que están escuchando en los puertos indicados.
 * @param {number[]} ports - Puertos a inspeccionar.
 * @return {Promise<number[]>} - PID que escuchan en esos puertos.
 */
export const getProcessIdsListeningOnPorts = async (ports) => {

    /** - `salida de ss con los puertos TCP en escucha y sus procesos` */
    const ssOutput = await runCommand('ss', ['-ltnp']);

    /** - `regex para detectar líneas de puertos candidatos` */
    const portMatchers = ports.map((port) => new RegExp(`:${port}\\b`));

    /** - `set para evitar PIDs duplicados entre varios puertos` */
    const processIds = new Set();


    //  -----  recorrer cada línea de la salida de ss  -----
    for (const line of ssOutput.split('\n')) {

        //  -----  si la línea no es de un puerto candidato, saltarla  -----
        if (!portMatchers.some((matcher) => matcher.test(line)))

            //  -----  pasar a la siguiente línea  -----
            continue;


        //  -----  recorrer cada pid de la línea  -----
        for (const match of line.matchAll(/pid=(\d+)/g))

            //  -----  guardar el pid sin duplicados  -----
            processIds.add(Number(match[1]));
    }


    //  -----  devolver los pid como array  -----
    return [...processIds];
};



/**
 * --------------------------------------------
 * -----  `getProcessCommand(processId)`  -----
 * --------------------------------------------
 * - Lee el comando completo asociado a un PID.
 * @param {number} processId - PID del proceso.
 * @return {Promise<string>} - Comando completo del proceso.
 */
export const getProcessCommand = async (processId) => {

    /** - `salida de ps con los argumentos del proceso` */
    const processOutput = await runCommand('ps', ['-p', String(processId), '-o', 'args=']);

    //  -----  devolver el comando sin espacios sobrantes  -----
    return processOutput.trim();
};



/**
 * ----------------------------------------
 * -----  `getProcessCwd(processId)`  -----
 * ----------------------------------------
 * - Lee el directorio de trabajo de un PID (Linux: /proc/<pid>/cwd).
 * - Devuelve una cadena vacía si no se puede leer.
 * @param {number} processId - PID del proceso.
 * @return {Promise<string>} - Directorio de trabajo del proceso.
 */
export const getProcessCwd = async (processId) => {

    //  -----  intentar resolver el enlace simbólico del cwd  -----
    try {

        //  -----  devolver el directorio al que apunta el enlace  -----
        return await fs.readlink(`/proc/${processId}/cwd`);
    }
    //  -----  si no se puede leer, tratar el proceso como ajeno  -----
    catch {

        //  -----  sin permiso o proceso ya terminado: se trata como ajeno  -----
        return '';
    }
};



/**
 * ---------------------------------------------------
 * -----  `readProcessArguments(processId)`  -----
 * ---------------------------------------------------
 * - Lee el vector exacto de argumentos de un PID desde /proc/<pid>/cmdline.
 * - Devuelve una lista vacía si el archivo no se puede leer.
 * @param {number} processId - PID del proceso.
 * @return {Promise<string[]>} - Argumentos exactos del proceso sin el NUL final.
 */
const readProcessArguments = async (processId) => {

    //  -----  intentar leer la línea de argumentos separada por NUL  -----
    try {

        /** - `contenido de /proc/<pid>/cmdline separado por NUL` */
        const cmdline = await fs.readFile(`/proc/${processId}/cmdline`, 'utf8');

        /** @type {string[]} - `argumentos del proceso separados por NUL` */
        const argv = cmdline.split('\u0000');


        //  -----  quitar la entrada vacía final que deja el NUL terminador  -----
        if (argv.length > 0 && argv[argv.length - 1] === '') {

            //  -----  descartar el último NUL  -----
            argv.pop();
        }


        //  -----  devolver los argumentos exactos  -----
        return argv;
    }
    //  -----  si no se puede leer, tratar el proceso como ajeno  -----
    catch {

        //  -----  sin argumentos legibles no hay script propio  -----
        return [];
    }
};



/**
 * ---------------------------------------------------------------------------
 * -----  `waitForProcessIdsToLeavePorts(ports, processIds, timeoutMs)`  -----
 * ---------------------------------------------------------------------------
 * - Espera a que los PID indicados dejen de escuchar en los puertos candidatos.
 * @param {number[]} ports - Puertos candidatos.
 * @param {number[]} processIds - PID que deben dejar de escuchar.
 * @param {number} timeoutMs - Tiempo máximo de espera en milisegundos.
 * @return {Promise<boolean>} - `true` si dejaron de escuchar antes del timeout.
 */
export const waitForProcessIdsToLeavePorts = async (ports, processIds, timeoutMs = 3000) => {

    /** - `instante en el que empieza la espera` */
    const startedAt = Date.now();


    //  -----  repetir la comprobación hasta agotar el tiempo  -----
    while (Date.now() - startedAt < timeoutMs) {

        /** - `PID que siguen escuchando en los puertos` */
        const activeProcessIds = await getProcessIdsListeningOnPorts(ports);


        //  -----  si ninguno de los pid sigue activo, terminar con éxito  -----
        if (!activeProcessIds.some((processId) => processIds.includes(processId)))

            //  -----  devolver éxito  -----
            return true;


        //  -----  esperar 150 ms antes de volver a comprobar  -----
        await new Promise((resolve) => setTimeout(resolve, 150));
    }


    //  -----  se agotó el tiempo sin que los pid salieran  -----
    return false;
};



/**
 * -----------------------------------------------
 * -----  `getRealPathOrNull(targetPath)`  -----
 * -----------------------------------------------
 * - Resuelve la ruta real de un archivo siguiendo symlinks.
 * @param {string} targetPath - Ruta a resolver.
 * @return {string | null} - Ruta real o `null` si no se puede resolver.
 */
const getRealPathOrNull = (targetPath) => {

    //  -----  intentar resolver la ruta real  -----
    try {

        //  -----  devolver la ruta con los symlinks resueltos  -----
        return realpathSync(targetPath);
    }
    //  -----  si la ruta no existe o no se puede leer, devolver null  -----
    catch {

        //  -----  sin ruta real no hay coincidencia por symlink  -----
        return null;
    }
};



/**
 * ---------------------------------------------------------
 * -----  `isPathInsideProject(targetPath, projectRoot)`  -----
 * ---------------------------------------------------------
 * - Comprueba si una ruta resuelta está dentro de la raíz del proyecto.
 * @param {string} targetPath - Ruta resuelta a comprobar.
 * @param {string} projectRoot - Directorio del proyecto.
 * @return {boolean} - `true` si la ruta está dentro del proyecto.
 */
const isPathInsideProject = (targetPath, projectRoot) => {

    /** - `ruta relativa del proyecto al destino` */
    const relativePath = path.relative(projectRoot, targetPath);

    //  -----  aceptar la raíz o una ruta sin escape hacia el padre  -----
    return relativePath === '' || (relativePath !== '..' && !relativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(relativePath));
};



/**
 * -----------------------------------------------------------------------
 * -----  `isOwnServerCommand(argv, serverScripts, projectRoot)`  -----
 * -----------------------------------------------------------------------
 * - Comprueba si el script ejecutado por el proceso es uno de los aceptados del proyecto.
 * - Recorre el argv exacto saltando opciones y sus valores; eval o print ejecutan código en línea, nunca un script.
 * @param {string[]} argv - Argumentos exactos del proceso leídos de `/proc/<pid>/cmdline`.
 * @param {string[]} serverScripts - Rutas de los scripts aceptados, relativas a la raíz del proyecto.
 * @param {string} projectRoot - Directorio del proyecto.
 * @return {boolean} - `true` si el script ejecutado es una ruta aceptada del proyecto.
 */
const isOwnServerCommand = (argv, serverScripts, projectRoot) => {

    /** @type {Set<string>} - `opciones de Node que consumen un valor en el argumento siguiente` */
    const valueTakingOptions = new Set([
        '--require',
        '--import',
        '--loader',
        '--experimental-loader',
        '--conditions',
        '--input-type',
        '--env-file',
        '--env-file-if-exists',
        '--title',
        '--watch-path',
        '--inspect-port',
        '--debug-port',
        '--openssl-config',
        '--icu-data-dir',
        '--diagnostic-dir',
        '--redirect-warnings',
        '--report-dir',
        '--report-filename',
        '--report-signal',
        '--trace-event-file-pattern',
        '--trace-event-categories',
        '--v8-pool-size',
        '--dns-result-order',
        '--test-reporter',
        '--test-reporter-destination',
        '--test-name-pattern',
        '--test-skip-pattern',
        '--test-timeout',
        '--localstorage-file',
        '--disable-warning',
    ]);

    /** - `índice del argumento que se está recorriendo` */
    let index = 1;


    //  -----  recorrer los argumentos del proceso hasta encontrar el script  -----
    while (index < argv.length) {

        /** - `argumento actual del vector` */
        const argument = argv[index];


        //  -----  una opción de evaluación o impresión ejecuta código en línea, nunca un script  -----
        if (
            argument === '-e'
            || argument === '--eval'
            || argument.startsWith('--eval=')
            || (argument.startsWith('-e') && !argument.startsWith('--'))
            || argument === '-p'
            || argument === '--print'
            || argument.startsWith('--print=')
            || (argument.startsWith('-p') && !argument.startsWith('--'))
        ) {

            //  -----  el código en línea no puede ser el script del proyecto  -----
            return false;
        }


        //  -----  el primer argumento que no es opción es el script ejecutado  -----
        if (!argument.startsWith('-')) {

            /** - `ruta del script ejecutado resuelta contra la raíz del proyecto` */
            const candidatePath = path.resolve(projectRoot, argument);

            //  -----  sólo cuentan las rutas dentro del proyecto  -----
            if (!isPathInsideProject(candidatePath, projectRoot)) {

                //  -----  una ruta fuera del proyecto es ajena  -----
                return false;
            }

            /** - `ruta real del script ejecutado o null si no existe` */
            const candidateRealPath = getRealPathOrNull(candidatePath);

            //  -----  comparar por ruta exacta o por ruta real con symlinks resueltos  -----
            return serverScripts.some((scriptPath) => {

                /** - `ruta aceptada resuelta contra la raíz del proyecto` */
                const acceptedPath = path.resolve(projectRoot, scriptPath);

                //  -----  coincidencia exacta de la ruta del script  -----
                if (candidatePath === acceptedPath) {

                    //  -----  la ruta exacta es una ruta aceptada  -----
                    return true;
                }

                /** - `ruta real de la ruta aceptada o null si no existe` */
                const acceptedRealPath = getRealPathOrNull(acceptedPath);

                //  -----  coincidencia de ruta real para symlinks de pnpm y node_modules  -----
                return candidateRealPath !== null && acceptedRealPath !== null && candidateRealPath === acceptedRealPath;
            });
        }


        //  -----  las opciones con valor pegado no consumen el argumento siguiente  -----
        if (argument.includes('=') || ((argument.startsWith('-r') || argument.startsWith('-C')) && argument.length > 2)) {

            //  -----  avanzar solo la opción actual  -----
            index += 1;

            //  -----  pasar al siguiente argumento  -----
            continue;
        }


        //  -----  las opciones con valor separado consumen la opción y su valor  -----
        if (argument === '-r' || argument === '-C' || valueTakingOptions.has(argument)) {

            //  -----  avanzar la opción y su valor  -----
            index += 2;

            //  -----  pasar al siguiente argumento  -----
            continue;
        }


        //  -----  cualquier otra opción es un indicador sin valor  -----
        index += 1;
    }


    //  -----  sin argumento de script el proceso no es la instancia del proyecto  -----
    return false;
};



/**
 * -------------------------------------------
 * -----  `stopServerInstance(options)`  -----
 * -------------------------------------------
 * - Detiene la instancia activa del servidor indicado por `serverScripts`.
 * - Solo detiene procesos cuyo comando ejecute uno de los scripts aceptados
 *   y que corran desde `projectRoot`; los procesos ajenos se listan y no se tocan.
 * - Termina el proceso con código 1 cuando no se puede detener la instancia.
 * @param {{ ports: number[], serverScripts: string[], instanceLabel: string, projectRoot: string }} options - Puertos candidatos, rutas de los scripts del servidor, etiqueta legible de la instancia y raíz del proyecto.
 * @return {Promise<void>}
 */
export const stopServerInstance = async (options) => {

    /** - `puertos candidatos, rutas de scripts, etiqueta de instancia y raíz del proyecto` */
    const { ports, serverScripts, instanceLabel, projectRoot } = options;

    /** - `PID que escuchan en alguno de los puertos candidatos` */
    const processIds = await getProcessIdsListeningOnPorts(ports);


    //  -----  si no hay ningún proceso escuchando, avisar y terminar  -----
    if (processIds.length === 0) {

        //  -----  avisar de que no hay instancia activa  -----
        log.info(`No hay ninguna instancia activa de ${serverScripts.join(' o ')} escuchando entre los puertos ${ports[0]} y ${ports[ports.length - 1]}.`);

        //  -----  salir sin error  -----
        return;
    }


    /** @type {number[]} - `PIDs de la instancia real del servidor` */
    const ownProcessIds = [];

    /** @type {{ processId: number, command: string }[]} - `procesos ajenos ocupando alguno de los puertos candidatos` */
    const foreignProcesses = [];


    //  -----  clasificar cada proceso como propio o ajeno  -----
    for (const processId of processIds) {

        /** - `argumentos exactos del proceso leídos de /proc` */
        const argv = await readProcessArguments(processId);

        /** - `comando completo del proceso` */
        const command = await getProcessCommand(processId);

        /** - `directorio desde el que corre ese proceso` */
        const cwd = await getProcessCwd(processId);


        //  -----  solo cuenta como propia la instancia del servidor de este proyecto  -----
        if (isOwnServerCommand(argv, serverScripts, projectRoot) && cwd === projectRoot) {

            //  -----  guardar el pid como instancia propia  -----
            ownProcessIds.push(processId);

            //  -----  pasar al siguiente proceso  -----
            continue;
        }


        //  -----  guardar el proceso como ajeno  -----
        foreignProcesses.push({ processId, command });
    }


    //  -----  si no hay instancia propia, avisar y salir con error  -----
    if (ownProcessIds.length === 0) {

        //  -----  avisar de que no hay instancia de este proyecto  -----
        log.error(`No se encontró ninguna instancia de ${serverScripts.join(' o ')} de este proyecto para detener.`);


        //  -----  si hay procesos ajenos, listarlos  -----
        if (foreignProcesses.length > 0) {

            //  -----  avisar de que los puertos están ocupados por otros procesos  -----
            log.error('Los puertos inspeccionados están ocupados por otros procesos:');


            //  -----  recorrer cada proceso ajeno  -----
            for (const foreignProcess of foreignProcesses)

                //  -----  mostrar el pid y el comando del proceso ajeno  -----
                log.error(`- PID ${foreignProcess.processId}: ${foreignProcess.command}`);
        }


        //  -----  terminar con código de error  -----
        process.exit(1);
    }


    //  -----  recorrer cada instancia propia  -----
    for (const processId of ownProcessIds)

        //  -----  pedir al proceso que termine con sigterm  -----
        process.kill(processId, 'SIGTERM');


    /** - `indica si los procesos dejaron de escuchar a tiempo` */
    const stoppedSuccessfully = await waitForProcessIdsToLeavePorts(ports, ownProcessIds);


    //  -----  si no se detuvo a tiempo, avisar y salir con error  -----
    if (!stoppedSuccessfully) {

        //  -----  avisar de que no se pudo detener la instancia  -----
        log.error(`No se pudo detener la instancia de ${instanceLabel} tras enviar SIGTERM.`);

        //  -----  terminar con código de error  -----
        process.exit(1);
    }


    //  -----  confirmar que la instancia se detuvo  -----
    log.success(`Instancia de ${instanceLabel} detenida. PID: ${ownProcessIds.join(', ')}.`);
};

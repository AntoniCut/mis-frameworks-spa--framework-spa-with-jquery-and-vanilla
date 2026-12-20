/*
    *  ----------------------------------------------------------------------------------------  *
    *  -----  stop-server-helpers.js  --  packages/spa-server/src/stop-server-helpers.js  -----  *
    *  ----------------------------------------------------------------------------------------  *
*/


import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del cierre de instancias` */
const log = createLogger({
    scope: 'spa-server/stop-server-helpers',
    version: '0.1.0',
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
 * ---------------------------------------------------------------
 * -----  `hasExactPathOccurrence(command, expectedPath)`  -----
 * ---------------------------------------------------------------
 * - Comprueba si la ruta aparece en el comando delimitada por inicio o espacio.
 * - Rechaza la ruta entre comillas o pegada a otra ruta.
 * @param {string} command - Línea de comandos del proceso.
 * @param {string} expectedPath - Ruta exacta que se busca.
 * @return {boolean} - `true` si la ruta aparece con límites de espacio o extremos.
 */
const hasExactPathOccurrence = (command, expectedPath) => {

    /** - `índice desde el que continúa la búsqueda de la ruta` */
    let searchFrom = 0;


    //  -----  recorrer todas las apariciones de la ruta en el comando  -----
    while (searchFrom <= command.length) {

        /** - `posición de la siguiente aparición de la ruta` */
        const foundAt = command.indexOf(expectedPath, searchFrom);


        //  -----  si no quedan apariciones, la ruta no está en el comando  -----
        if (foundAt === -1) {

            //  -----  no se encontró la ruta exacta  -----
            return false;
        }


        /** - `carácter anterior a la aparición, vacío al inicio` */
        const beforeChar = foundAt === 0 ? '' : command[foundAt - 1];

        /** - `índice inmediatamente posterior a la aparición` */
        const afterIndex = foundAt + expectedPath.length;

        /** - `carácter posterior a la aparición, vacío al final` */
        const afterChar = afterIndex === command.length ? '' : command[afterIndex];

        /** - `indica si el límite izquierdo es inicio o espacio` */
        const startsAtBoundary = foundAt === 0 || beforeChar === ' ' || beforeChar === '\t';

        /** - `indica si el límite derecho es fin o espacio` */
        const endsAtBoundary = afterIndex === command.length || afterChar === ' ' || afterChar === '\t';


        //  -----  la ruta cuenta si ambos límites son válidos  -----
        if (startsAtBoundary && endsAtBoundary) {

            //  -----  la ruta exacta está delimitada en el comando  -----
            return true;
        }


        //  -----  avanzar a la siguiente posición tras la aparición fallida  -----
        searchFrom = foundAt + 1;
    }


    //  -----  sin límites válidos la ruta no cuenta  -----
    return false;
};



/**
 * -----------------------------------------------------------------------
 * -----  `isOwnServerCommand(command, serverScripts, projectRoot)`  -----
 * -----------------------------------------------------------------------
 * - Comprueba si el comando contiene una ruta aceptada del script del proyecto.
 * - Acepta la ruta absoluta, la relativa al proyecto y la relativa con `./`,
 *   delimitadas por inicio o espacio; no cuentan comillas ni subcadenas.
 * @param {string} command - Línea de comandos del proceso.
 * @param {string[]} serverScripts - Rutas de los scripts aceptados, relativas a la raíz del proyecto.
 * @param {string} projectRoot - Directorio del proyecto.
 * @return {boolean} - `true` si el comando contiene una ruta aceptada delimitada.
 */
const isOwnServerCommand = (command, serverScripts, projectRoot) => {

    //  -----  comprobar cada script aceptado con sus formas de ruta válidas  -----
    return serverScripts.some((scriptPath) => {

        /** @type {string[]} - `formas aceptadas de la ruta: absoluta, relativa y con ./` */
        const acceptedPaths = [
            path.resolve(projectRoot, scriptPath),
            scriptPath,
            `./${scriptPath}`,
        ];

        //  -----  la ruta cuenta si alguna de sus formas aparece delimitada  -----
        return acceptedPaths.some((acceptedPath) => hasExactPathOccurrence(command, acceptedPath));
    });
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

        /** - `comando completo del proceso` */
        const command = await getProcessCommand(processId);

        /** - `directorio desde el que corre ese proceso` */
        const cwd = await getProcessCwd(processId);


        //  -----  solo cuenta como propia la instancia del servidor de este proyecto  -----
        if (isOwnServerCommand(command, serverScripts, projectRoot) && cwd === projectRoot) {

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

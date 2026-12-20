/*
    *  --------------------------------------------------------------------------------------------  *
    *  -----  fake-process-bin.js  --  /packages/spa-server/test/helpers/fake-process-bin.js  -----  *
    *  --------------------------------------------------------------------------------------------  *
*/


//  -----  escribir los ejecutables falsos y borrar el directorio temporal  -----
import fs from 'node:fs';

//  -----  directorio temporal del sistema  -----
import os from 'node:os';

//  -----  unir rutas  -----
import path from 'node:path';



/**
 * ----------------------------------------
 * -----  `escapeSingleQuotes(text)`  -----
 * ----------------------------------------
 * - Escapa las comillas simples para incrustar texto en un script sh.
 * @param {string} text - Texto a escapar.
 * @return {string} - `Texto seguro dentro de comillas simples`.
 */
const escapeSingleQuotes = (text) => {

    //  -----  cerrar la comilla, escapar la simple y reabrirla  -----
    return text.replaceAll("'", "'\\''");
};



/**
 * ------------------------------------------------------------------
 * -----  `createFakeProcessBin({ processId, port, command })`  -----
 * ------------------------------------------------------------------
 * - Crea un directorio temporal con ejecutables `ss` y `ps` falsos.
 * - El `ss` falso informa del puerto mientras el pid siga vivo; el `ps` falso imprime el comando dado.
 * @param {{ processId?: number | null, port?: number | null, command?: string }} [options] - Pid, puerto y comando simulados.
 * @return {{ binDir: string, envPath: string, remove: () => void }} - Directorio falso, PATH resultante y limpieza.
 */
export const createFakeProcessBin = (options = {}) => {

    /** - `pid, puerto y comando simulados por los ejecutables falsos` */
    const { processId = null, port = null, command = '' } = options;

    /** - `directorio temporal con los ejecutables falsos` */
    const binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spa-server-fake-bin-'));

    /** - `cuerpo del ss falso; sin pid no imprime ninguna línea` */
    const ssSource = processId === null || port === null
        ? '#!/bin/sh\nexit 0\n'
        : `#!/bin/sh\nif kill -0 ${processId} 2>/dev/null; then\n    echo 'LISTEN 0 511 127.0.0.1:${port} 0.0.0.0:* users:(("node",pid=${processId},fd=20))'\nfi\nexit 0\n`;

    /** - `cuerpo del ps falso; imprime siempre la línea de comandos simulada` */
    const psSource = `#!/bin/sh\nprintf '%s\\n' '${escapeSingleQuotes(command)}'\nexit 0\n`;

    /** - `ruta del ss falso` */
    const ssPath = path.join(binDir, 'ss');

    /** - `ruta del ps falso` */
    const psPath = path.join(binDir, 'ps');

    //  -----  escribir el ss falso y hacerlo ejecutable  -----
    fs.writeFileSync(ssPath, ssSource, 'utf8');
    fs.chmodSync(ssPath, 0o755);

    //  -----  escribir el ps falso y hacerlo ejecutable  -----
    fs.writeFileSync(psPath, psSource, 'utf8');
    fs.chmodSync(psPath, 0o755);

    //  -----  devolver el directorio y el PATH con el directorio falso al frente  -----
    return {

        /** - `directorio temporal con los ejecutables falsos` */
        binDir,

        /** - `PATH con el directorio falso por delante del real` */
        envPath: `${binDir}:${process.env.PATH ?? ''}`,

        /** - `borra el directorio temporal del PATH falso` */
        remove: () => {

            //  -----  eliminar el directorio falso al terminar el test  -----
            fs.rmSync(binDir, { recursive: true, force: true });
        },
    };
};

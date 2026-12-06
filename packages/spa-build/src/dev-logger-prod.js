/*
    *  --------------------------------------------------------------------------------  *
    *  -----  dev-logger-prod.js  --  /packages/spa-build/src/dev-logger-prod.js  -----  *
    *  --------------------------------------------------------------------------------  *
*/



//  -----  sistema de archivos  -----
import fs from 'node:fs';

//  -----  rutas de disco  -----
import path from 'node:path';



/**
 * -------------------------------------------
 * -----  `swapDevLoggerEntry(options)`  -----
 * -------------------------------------------
 * - Reemplaza el entrypoint del logger de desarrollo por el no-op de producción.
 * @param {import('../types/dev-logger-prod.d.js').DevLoggerProdOptions} options - Carpeta del logger en dist y nombres de archivo.
 * @return {boolean} - `true si se reemplazó el entrypoint`.
 */
export const swapDevLoggerEntry = (options) => {

    /** - `opciones normalizadas del swap` */
    const {
        loggerDir,
        prodFile = 'index.prod.js',
        entryFile = 'index.js',
        devFiles = ['levels.js', 'renderers.js'],
    } = options;

    //  -----  si la carpeta no existe, no hay logger que reemplazar  -----
    if (!fs.existsSync(loggerDir))
        //  -----  terminar sin cambios  -----
        return false;

    /** - `ruta del no-op de origen` */
    const prodPath = path.join(loggerDir, prodFile);

    //  -----  fallar si falta el no-op en producción  -----
    if (!fs.existsSync(prodPath))
        //  -----  lanzar un error que nombre el archivo  -----
        throw new Error(`[spa-build] falta ${prodPath}: el build de producción no puede publicar el logger de desarrollo`);

    /** - `ruta del entrypoint estable` */
    const entryPath = path.join(loggerDir, entryFile);

    //  -----  reemplazar el entrypoint de desarrollo por el no-op  -----
    fs.copyFileSync(prodPath, entryPath);

    //  -----  borrar el no-op una vez copiado  -----
    fs.rmSync(prodPath);

    //  -----  recorrer los archivos de desarrollo que se eliminan  -----
    for (const fileName of devFiles) {

        /** - `ruta del archivo de desarrollo` */
        const filePath = path.join(loggerDir, fileName);

        //  -----  borrar el archivo si existe  -----
        if (fs.existsSync(filePath))
            //  -----  eliminar el archivo de desarrollo  -----
            fs.rmSync(filePath);
    }

    //  -----  confirmar que el swap se hizo  -----
    return true;
};

/*
    *  -------------------------------------------------------------------------------------------  *
    *  -----  dev-logger-prod.test.js  --  /packages/spa-build/test/dev-logger-prod.test.js  -----  *
    *  -------------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  operaciones del sistema de archivos para la carpeta temporal  -----
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

//  -----  carpeta temporal del sistema  -----
import { tmpdir } from 'node:os';

//  -----  rutas de disco  -----
import path from 'node:path';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  helper del swap del logger en dist  -----
import { swapDevLoggerEntry } from '../src/dev-logger-prod.js';



/**
 * --------------------------------------
 * -----  `withTempLoggerDir(run)`  -----
 * --------------------------------------
 * - Crea una carpeta temporal, ejecuta el test y la borra al terminar.
 * @param {(loggerDir: string) => void} run - Cuerpo del test con la carpeta temporal.
 * @return {void}
 */
const withTempLoggerDir = (run) => {

    /** - `carpeta temporal del logger` */
    const loggerDir = mkdtempSync(path.join(tmpdir(), 'spa-build-dev-logger-'));

    //  -----  ejecutar el test y limpiar la carpeta  -----
    try {
        //  -----  correr el cuerpo del test  -----
        run(loggerDir);
    }
    //  -----  borrar la carpeta aunque el test falle  -----
    finally {
        //  -----  eliminar la carpeta temporal  -----
        rmSync(loggerDir, { recursive: true, force: true });
    }
};



test('swapDevLoggerEntry reemplaza el entrypoint y borra el logger de desarrollo', () => {

    //  -----  ejecutar el swap en una carpeta temporal  -----
    withTempLoggerDir((loggerDir) => {

        /** - `contenido del entrypoint de desarrollo` */
        const devEntry = 'export const createLogger = () => ({});';

        /** - `contenido del entrypoint de producción` */
        const prodEntry = 'export const createLogger = () => ({ warn: () => {} });';

        //  -----  crear el entrypoint de desarrollo  -----
        writeFileSync(path.join(loggerDir, 'index.js'), devEntry);

        //  -----  crear el entrypoint de producción  -----
        writeFileSync(path.join(loggerDir, 'index.prod.js'), prodEntry);

        //  -----  crear los archivos de desarrollo que se eliminan  -----
        writeFileSync(path.join(loggerDir, 'levels.js'), 'export const LEVELS = {};');
        writeFileSync(path.join(loggerDir, 'renderers.js'), 'export const renderBanner = () => {};');

        //  -----  crear el puente global que se conserva  -----
        writeFileSync(path.join(loggerDir, 'global.js'), 'export const bridge = true;');

        /** - `resultado del swap` */
        const swapped = swapDevLoggerEntry({ loggerDir });

        //  -----  comprobar que el swap se hizo  -----
        assert.equal(swapped, true);

        //  -----  comprobar que el entrypoint es el no-op  -----
        assert.equal(readFileSync(path.join(loggerDir, 'index.js'), 'utf8'), prodEntry);

        //  -----  comprobar que el no-op de origen se borró  -----
        assert.equal(existsSync(path.join(loggerDir, 'index.prod.js')), false);

        //  -----  comprobar que los archivos de desarrollo se borraron  -----
        assert.equal(existsSync(path.join(loggerDir, 'levels.js')), false);
        assert.equal(existsSync(path.join(loggerDir, 'renderers.js')), false);

        //  -----  comprobar que el puente global se conserva  -----
        assert.equal(existsSync(path.join(loggerDir, 'global.js')), true);
    });
});



test('swapDevLoggerEntry falla si falta index.prod.js', () => {

    //  -----  ejecutar el swap en una carpeta temporal  -----
    withTempLoggerDir((loggerDir) => {

        //  -----  crear solo el entrypoint de desarrollo  -----
        writeFileSync(path.join(loggerDir, 'index.js'), 'export const createLogger = () => ({});');

        //  -----  comprobar que el swap falla con un error que nombra el archivo  -----
        assert.throws(() => swapDevLoggerEntry({ loggerDir }), /index\.prod\.js/);
    });
});



test('swapDevLoggerEntry no hace nada si la carpeta no existe', () => {

    //  -----  ejecutar el swap en una carpeta temporal  -----
    withTempLoggerDir((loggerDir) => {

        //  -----  borrar la carpeta antes del swap  -----
        rmSync(loggerDir, { recursive: true, force: true });

        //  -----  comprobar que el swap no hace nada  -----
        assert.equal(swapDevLoggerEntry({ loggerDir }), false);
    });
});

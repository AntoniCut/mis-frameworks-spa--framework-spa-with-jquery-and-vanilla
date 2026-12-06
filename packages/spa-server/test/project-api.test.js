/*
    *  ------------------------------------------------------------------------------------  *
    *  -----  project-api.test.js  --  /packages/spa-server/test/project-api.test.js  -----  *
    *  ------------------------------------------------------------------------------------  *
*/


//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  crear y borrar directorios temporales  -----
import fs from 'node:fs';

//  -----  directorio temporal del sistema  -----
import os from 'node:os';

//  -----  unir rutas  -----
import path from 'node:path';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  cargador del entrypoint opcional del API  -----
import { loadProjectApiApp } from '../src/project-api.js';



/**
 * ------------------------------------
 * -----  `createTempProject(t)`  -----
 * ------------------------------------
 * - Crea un proyecto temporal y lo borra al terminar el test.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @return {string} - `Ruta del proyecto temporal`.
 */
const createTempProject = (t) => {

    /** - `ruta del proyecto temporal` */
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'spa-server-project-api-'));

    //  -----  borrar el proyecto al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal  -----
        fs.rmSync(projectRoot, { recursive: true, force: true });
    });

    //  -----  devolver la ruta del proyecto  -----
    return projectRoot;
};



/**
 * ------------------------------------------------
 * -----  `writeApiApp(projectRoot, source)`  -----
 * ------------------------------------------------
 * - Escribe api/src/app.js con el contenido indicado.
 * @param {string} projectRoot - Ruta del proyecto temporal.
 * @param {string} source - Código del módulo.
 * @return {void}
 */
const writeApiApp = (projectRoot, source) => {

    /** - `ruta de la carpeta api/src` */
    const apiSrcDir = path.join(projectRoot, 'api', 'src');

    //  -----  crear la carpeta api/src  -----
    fs.mkdirSync(apiSrcDir, { recursive: true });

    //  -----  escribir el entrypoint del API  -----
    fs.writeFileSync(path.join(apiSrcDir, 'app.js'), source, 'utf8');
};



/**
 * ---------------------------------------
 * -----  `isApiImportError(error)`  -----
 * ---------------------------------------
 * - Comprueba que el error sea el del import roto del entrypoint.
 * @param {unknown} error - Error lanzado por el loader.
 * @return {boolean} - `true` si es el error esperado.
 */
const isApiImportError = (error) => {

    //  -----  descartar valores que no son errores  -----
    if (!(error instanceof Error))
        //  -----  no es el error esperado  -----
        return false;

    //  -----  el mensaje nombra el archivo del API  -----
    assert.match(error.message, /No se pudo cargar api\/src\/app\.js/);

    //  -----  el error original queda como causa  -----
    assert.ok(error.cause);

    //  -----  confirmar que el error es el esperado  -----
    return true;
};



//  -----  sin api/src/app.js el loader no monta API  -----
test('sin api/src/app.js devuelve null', async (t) => {

    /** - `proyecto temporal sin API` */
    const projectRoot = createTempProject(t);

    /** - `fábrica devuelta por el loader` */
    const createApp = await loadProjectApiApp(projectRoot);

    //  -----  sin entrypoint no hay API  -----
    assert.equal(createApp, null);
});



//  -----  con api/src/app.js el loader devuelve la fábrica  -----
test('con createApp devuelve la fábrica', async (t) => {

    /** - `proyecto temporal con API` */
    const projectRoot = createTempProject(t);

    //  -----  escribir un entrypoint válido  -----
    writeApiApp(projectRoot, 'export const createApp = () => ({ ok: true });\n');

    /** - `fábrica devuelta por el loader` */
    const createApp = await loadProjectApiApp(projectRoot);

    //  -----  el loader devuelve una fábrica  -----
    assert.ok(createApp);

    //  -----  la fábrica es una función  -----
    assert.equal(typeof createApp, 'function');

    //  -----  la fábrica devuelve la app del proyecto  -----
    assert.deepEqual(createApp(), { ok: true });
});



//  -----  un módulo sin createApp rompe el contrato  -----
test('sin createApp falla con el contrato', async (t) => {

    /** - `proyecto temporal con API inválida` */
    const projectRoot = createTempProject(t);

    //  -----  escribir un módulo sin createApp  -----
    writeApiApp(projectRoot, 'export const nope = 1;\n');

    //  -----  el loader rechaza el contrato  -----
    await assert.rejects(loadProjectApiApp(projectRoot), /api\/src\/app\.js debe exportar createApp\(\)\./);
});



//  -----  un import roto falla con contexto y causa  -----
test('un import roto falla con contexto', async (t) => {

    /** - `proyecto temporal con import roto` */
    const projectRoot = createTempProject(t);

    //  -----  escribir un módulo que importa un archivo inexistente  -----
    writeApiApp(projectRoot, "import './missing-module.js';\nexport const createApp = () => ({});\n");

    //  -----  el loader rechaza el import y conserva la causa  -----
    await assert.rejects(loadProjectApiApp(projectRoot), isApiImportError);
});

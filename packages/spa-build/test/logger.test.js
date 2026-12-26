/*
    *  -------------------------------------------------------------------------  *
    *  -----  logger.test.js  --  /packages/spa-build/test/logger.test.js  -----  *
    *  -------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  leer archivos de src y comprobar la salida generada  -----
import { existsSync, readdirSync, readFileSync } from 'node:fs';

//  -----  rutas de disco  -----
import path from 'node:path';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  resolver la carpeta src del paquete  -----
import { fileURLToPath } from 'node:url';

//  -----  helpers de proyectos temporales  -----
import {
    SHIKI_CLI_PATH,
    createTempConfig,
    createTempProject,
    runGulp,
    runGulpWithNullSource,
    runNodeScript,
    writeEsmPackage,
    writeGulpfile,
    writeMinimalProjectFiles,
    writeProjectFile,
    writeSpaConfig,
} from './helpers/spa-build-project.js';



/** - `carpeta src del paquete spa-build` */
const SRC_DIR = fileURLToPath(new URL('../src', import.meta.url));

/** - `scope esperado del logger de las tareas gulp` */
const GULP_SCOPE = 'spa-build/create-gulp-tasks';

/** - `scope esperado del logger del generador shiki` */
const SHIKI_SCOPE = 'spa-build/generate-markdown-shiki';

/** - `versión esperada de los loggers del paquete` */
const LOGGER_VERSION = '0.1.0';



/**
 * ------------------------------------
 * -----  `readSource(fileName)`  -----
 * ------------------------------------
 * - Lee un archivo de src del paquete como texto.
 * @param {string} fileName - Nombre del archivo dentro de src.
 * @return {string} - `Contenido del archivo`.
 */
const readSource = (fileName) => readFileSync(path.join(SRC_DIR, fileName), 'utf8');



/**
 * ----------------------------------
 * -----  `escapeRegExp(text)`  -----
 * ----------------------------------
 * - Escapa un texto para usarlo dentro de una expresión regular.
 * @param {string} text - Texto a escapar.
 * @return {string} - `Texto escapado`.
 */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');



/**
 * ------------------------------------------
 * -----  `createLoggerBodies(source)`  -----
 * ------------------------------------------
 * - Extrae el cuerpo de opciones de cada llamada a createLogger.
 * @param {string} source - Código fuente del archivo.
 * @return {string[]} - `Cuerpos de opciones encontrados`.
 */
const createLoggerBodies = (source) => {

    /** @type {string[]} - `cuerpos de opciones de cada llamada` */
    const bodies = [];

    //  -----  recorrer cada llamada a createLogger con objeto literal  -----
    for (const match of source.matchAll(/createLogger\s*\(\s*\{([\s\S]*?)\}\s*\)/g)) {

        //  -----  guardar el cuerpo de opciones  -----
        bodies.push(match[1]);
    }

    //  -----  devolver los cuerpos encontrados  -----
    return bodies;
};



/**
 * ---------------------------------------------------------
 * -----  `assertLoggerCall(source, scope, fileName)`  -----
 * ---------------------------------------------------------
 * - Comprueba que el archivo importa dev-logger y crea su logger con scope y versión.
 * @param {string} source - Código fuente del archivo.
 * @param {string} scope - Scope esperado.
 * @param {string} fileName - Nombre del archivo para los mensajes.
 * @return {void}
 */
const assertLoggerCall = (source, scope, fileName) => {

    //  -----  el archivo importa createLogger de dev-logger  -----
    assert.equal(/from\s+['"]@antonydevtech\/dev-logger['"]/.test(source), true, `${fileName} no importa dev-logger`);

    /** - `cuerpos de opciones de createLogger` */
    const bodies = createLoggerBodies(source);

    /** - `scope escapado para la búsqueda` */
    const scopePattern = escapeRegExp(scope);

    /** - `versión escapada para la búsqueda` */
    const versionPattern = escapeRegExp(LOGGER_VERSION);

    //  -----  debe existir una llamada con el scope y la versión pedidos  -----
    assert.ok(
        bodies.some((body) => new RegExp(`scope\\s*:\\s*['"]${scopePattern}['"]`).test(body)
            && new RegExp(`version\\s*:\\s*['"]${versionPattern}['"]`).test(body)),
        `${fileName} no crea logger con scope ${scope} y version ${LOGGER_VERSION}`,
    );
};



/**
 * -------------------------------------
 * -----  `writeCliProject(root)`  -----
 * -------------------------------------
 * - Escribe un proyecto temporal mínimo para la salida del CLI de shiki.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @return {void}
 */
const writeCliProject = (projectRoot) => {

    //  -----  escribir el package.json con type module  -----
    writeEsmPackage(projectRoot);

    //  -----  escribir el spa.config.js del caso  -----
    writeSpaConfig(projectRoot, createTempConfig({ engine: 'vanilla' }));

    //  -----  escribir el archivo fuente a resaltar  -----
    writeProjectFile(projectRoot, 'src/pages/demo.html', '<div>CLI-LOGGER-MARKER</div>\n');

    //  -----  escribir la ruta con una entrada shiki válida  -----
    writeProjectFile(projectRoot, 'src/routes/route-demo.js', [
        'export const Route = {',
        "    id: 'demo',",
        "    path: 'demo',",
        "    file: 'demo',",
        '    MarkdownShikiHtml: [',
        '        {',
        "            fileName: 'demo.html',",
        "            fileExtension: 'html',",
        "            urlInput: '/demo/src/pages/demo.html',",
        "            urlOutput: '/demo/src/markdown-shiki/pages/demo/',",
        "            target: '.demo',",
        '        },',
        '    ],',
        '};',
        '',
    ].join('\n'));
};



test('A9: src/ del paquete no contiene llamadas a console.*', () => {

    /** - `archivos js de src del paquete` */
    const sourceFiles = readdirSync(SRC_DIR).filter((name) => name.endsWith('.js'));

    //  -----  recorrer cada archivo fuente  -----
    for (const fileName of sourceFiles) {

        /** - `código fuente del archivo` */
        const source = readSource(fileName);

        //  -----  el archivo no debe llamar a console  -----
        assert.equal(/\bconsole\s*\./.test(source), false, `${fileName} todavía usa console.*`);
    }
});



test('A9: create-gulp-tasks y generate-markdown-shiki crean su logger con scope y version 0.1.0', () => {

    //  -----  comprobar el logger de las tareas gulp  -----
    assertLoggerCall(readSource('create-gulp-tasks.js'), GULP_SCOPE, 'create-gulp-tasks.js');

    //  -----  comprobar el logger del generador shiki  -----
    assertLoggerCall(readSource('generate-markdown-shiki.js'), SHIKI_SCOPE, 'generate-markdown-shiki.js');
});



test('A9: los avisos de tarea de create-gulp-tasks pasan por logger.warn con su scope', () => {

    /** - `código de las tareas gulp` */
    const source = readSource('create-gulp-tasks.js');

    /** - `textos de los avisos que deben salir por logger.warn` */
    const warnings = ['Archivo vacío:', 'Stream no soportado:'];

    //  -----  recorrer cada aviso esperado  -----
    for (const warning of warnings) {

        /** - `posición del texto del aviso` */
        const warningIndex = source.indexOf(warning);

        //  -----  el texto del aviso se conserva  -----
        assert.ok(warningIndex !== -1, `no se encontró el aviso ${warning}`);

        /** - `fragmento anterior al texto del aviso` */
        const beforeWarning = source.slice(Math.max(0, warningIndex - 250), warningIndex);

        //  -----  el aviso sale por logger.warn, no por console  -----
        assert.equal(/logger\.warn\(/.test(beforeWarning), true, `el aviso ${warning} no usa logger.warn`);
    }
});



test('A9: una tarea real imprime su aviso con el prefijo del scope en la salida', (t) => {

    /** - `proyecto temporal mínimo` */
    const projectRoot = createTempProject(t, 'spa-build-logger-task-');

    //  -----  escribir los fuentes mínimos sin capturas PNG  -----
    writeMinimalProjectFiles(projectRoot, { siteBase: '/demo' });

    //  -----  escribir el config temporal  -----
    writeSpaConfig(projectRoot, createTempConfig({ engine: 'vanilla' }));

    //  -----  escribir el gulpfile con la tarea de imágenes  -----
    writeGulpfile(projectRoot, ['convertImages']);

    //  -----  ejecutar la tarea de imágenes en un subproceso  -----
    const run = runGulp(projectRoot, ['convertImages'], { siteBase: '/demo' });

    //  -----  la tarea termina sin error ni timeout  -----
    assert.equal(run.timedOut, false, `convertImages agotó el deadline: ${run.output}`);
    assert.equal(run.status, 0, `fallo de convertImages: ${run.output}`);

    //  -----  la salida observable lleva el prefijo del scope y el aviso  -----
    assert.ok(run.output.includes('[spa-build/create-gulp-tasks]'));
    assert.ok(run.output.includes('No hay PNG en src/assets/img/clase-*'));
});



test('A9: el aviso Archivo vacío sale por logger.warn con el prefijo del scope en la tarea', (t) => {

    /** - `proyecto temporal mínimo` */
    const projectRoot = createTempProject(t, 'spa-build-logger-null-');

    //  -----  escribir los fuentes mínimos del proyecto  -----
    writeMinimalProjectFiles(projectRoot, { siteBase: '/demo' });

    //  -----  escribir el config temporal  -----
    writeSpaConfig(projectRoot, createTempConfig({ engine: 'vanilla' }));

    //  -----  ejecutar copyPages con una fuente vinyl nula inyectada  -----
    const run = runGulpWithNullSource(projectRoot, 'copyPages', 'src/pages/archivo-vacio.html', { siteBase: '/demo' });

    //  -----  la tarea termina sin error ni timeout  -----
    assert.equal(run.timedOut, false, `copyPages agotó el deadline: ${run.output}`);
    assert.equal(run.status, 0, `fallo de copyPages: ${run.output}`);

    //  -----  la salida observable lleva el prefijo y el aviso completo  -----
    assert.ok(run.output.includes('[spa-build/create-gulp-tasks]'));
    assert.ok(run.output.includes('Archivo vacío: src/pages/archivo-vacio.html'));
});



test('A9: el CLI de shiki añade el prefijo del scope y conserva los textos', (t) => {

    /** - `proyecto temporal para el cli` */
    const projectRoot = createTempProject(t, 'spa-build-logger-cli-');

    //  -----  escribir el proyecto mínimo del cli  -----
    writeCliProject(projectRoot);

    //  -----  ejecutar el cli con cwd temporal  -----
    const run = runNodeScript(projectRoot, SHIKI_CLI_PATH, { siteBase: '/demo' });

    //  -----  el cli termina con código 0  -----
    assert.equal(run.status, 0, `fallo del cli de shiki: ${run.output}`);
    assert.equal(run.timedOut, false);

    /** - `prefijos del scope encontrados en la salida` */
    const prefixMatches = run.stdout.match(/\[spa-build\/generate-markdown-shiki\]/g) ?? [];

    //  -----  cada línea de log lleva el prefijo del scope  -----
    assert.ok(prefixMatches.length >= 2, `falta el prefijo del scope en la salida: ${run.stdout}`);

    //  -----  los textos de los mensajes se conservan  -----
    assert.ok(run.stdout.includes('✅'));
    assert.ok(run.stdout.includes('🎉  Completado — generados: 1 | omitidos: 0'));

    /** - `html generado por el cli` */
    const generatedPath = path.join(projectRoot, 'src', 'markdown-shiki', 'pages', 'demo', 'demo.html');

    //  -----  el cli generó el html esperado  -----
    assert.equal(existsSync(generatedPath), true);
});

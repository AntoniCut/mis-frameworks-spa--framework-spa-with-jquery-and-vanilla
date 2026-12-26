/*
    *  -----------------------------------------------------------------------------------------------------------  *
    *  -----  generate-markdown-shiki.test.js  --  /packages/spa-build/test/generate-markdown-shiki.test.js  -----  *
    *  -----------------------------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  comprobar archivos generados  -----
import { existsSync, readFileSync } from 'node:fs';

//  -----  rutas de disco  -----
import path from 'node:path';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  url de módulos  -----
import { pathToFileURL } from 'node:url';

//  -----  helpers de proyectos temporales  -----
import {
    SHIKI_CLI_PATH,
    createTempConfig,
    createTempProject,
    runNodeEval,
    runNodeScript,
    writeEsmPackage,
    writeProjectFile,
    writeSpaConfig,
} from './helpers/spa-build-project.js';



/**
 * ---------------------------------------------------------
 * -----  `writeRouteModule(root, fileName, entries)`  -----
 * ---------------------------------------------------------
 * - Escribe un módulo de ruta temporal con sus entradas MarkdownShikiHtml.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string} fileName - Nombre del archivo bajo src/routes.
 * @param {object[]} entries - Entradas MarkdownShikiHtml de la ruta.
 * @return {void}
 */
const writeRouteModule = (projectRoot, fileName, entries) => {

    /** - `código del módulo de ruta temporal` */
    const source = [
        'export const Route = {',
        "    id: 'demo',",
        "    path: 'demo',",
        "    file: 'demo',",
        `    MarkdownShikiHtml: ${JSON.stringify(entries)},`,
        '};',
        '',
    ].join('\n');

    //  -----  escribir el módulo de ruta en src/routes  -----
    writeProjectFile(projectRoot, `src/routes/${fileName}`, source);
};



/**
 * ----------------------------------------------------
 * -----  `runShikiModule(projectRoot, options)`  -----
 * ----------------------------------------------------
 * - Llama a generateMarkdownShiki en un subproceso temporal y devuelve su resultado.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {{ siteBase?: string }} [options] - Entorno del subproceso.
 * @return {{ status: number | null, stdout: string, stderr: string, output: string, timedOut: boolean, result: { generated: number, skipped: number } }} - `Salida y resultado de la generación`.
 */
const runShikiModule = (projectRoot, options = {}) => {

    /** - `url del módulo generate-markdown-shiki` */
    const moduleUrl = pathToFileURL(SHIKI_CLI_PATH).href;

    /** - `código que llama al módulo y devuelve el resultado` */
    const code = [
        `import { generateMarkdownShiki } from ${JSON.stringify(moduleUrl)};`,
        "import config from './spa.config.js';",
        'const result = await generateMarkdownShiki({ projectRoot: process.cwd(), config });',
        "process.stdout.write('\\n__SPA_BUILD_SHIKI__' + JSON.stringify(result));",
    ].join('\n');

    //  -----  ejecutar el módulo en un subproceso  -----
    const run = runNodeEval(projectRoot, code, options);

    //  -----  comprobar que el módulo terminó sin error  -----
    assert.equal(run.status, 0, `fallo de generateMarkdownShiki: ${run.output}`);
    assert.equal(run.timedOut, false);

    /** - `coincidencia con el marcador de resultado` */
    const match = run.stdout.match(/__SPA_BUILD_SHIKI__(.*)/);

    //  -----  exigir que el subproceso devolvió el resultado  -----
    assert.ok(match, `no se encontró el resultado de shiki: ${run.output}`);

    /** @type {{ generated: number, skipped: number }} - `resultado parseado` */
    const result = JSON.parse(match[1]);

    //  -----  devolver la salida y el resultado  -----
    return { ...run, result };
};



/**
 * -------------------------------------------------
 * -----  `writeShikiProject(root, siteBase)`  -----
 * -------------------------------------------------
 * - Crea la base mínima de un proyecto temporal para shiki.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string} siteBase - Base pública usada en las urls.
 * @return {void}
 */
const writeShikiProject = (projectRoot, siteBase) => {

    //  -----  escribir el package.json con type module  -----
    writeEsmPackage(projectRoot);

    //  -----  escribir el spa.config.js de shiki  -----
    writeSpaConfig(projectRoot, createTempConfig({ engine: 'vanilla' }));

    //  -----  escribir el archivo fuente que existirá en disco  -----
    writeProjectFile(projectRoot, 'src/pages/demo.html', '<div>DEMO-SOURCE-MARKER</div>\n');

    //  -----  escribir una ruta válida con base pública  -----
    writeRouteModule(projectRoot, 'route-demo.js', [
        {
            fileName: 'demo.html',
            fileExtension: 'html',
            urlInput: `${siteBase}/src/pages/demo.html`,
            urlOutput: `${siteBase}/src/markdown-shiki/pages/demo/`,
            target: '.demo',
        },
    ]);
};



test('A3: generateMarkdownShiki genera lo válido y omite entradas incompletas o sin fuente', (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-build-shiki-');

    //  -----  crear la base del proyecto y su ruta válida  -----
    writeShikiProject(projectRoot, '/demo');

    /** - `entradas incompletas o sin fuente que deben omitirse` */
    const omittedEntries = [
        {
            fileName: 'extension.html',
            fileExtension: 'txt',
            urlInput: '/demo/src/pages/demo.html',
            urlOutput: '/demo/src/markdown-shiki/pages/omitted/',
        },
        {
            fileExtension: 'html',
            urlInput: '/demo/src/pages/demo.html',
            urlOutput: '/demo/src/markdown-shiki/pages/omitted/',
        },
        {
            fileName: 'sin-input.html',
            fileExtension: 'html',
            urlOutput: '/demo/src/markdown-shiki/pages/omitted/',
        },
        {
            fileName: 'sin-output.html',
            fileExtension: 'html',
            urlInput: '/demo/src/pages/demo.html',
        },
        {
            fileName: 'sin-marca.html',
            fileExtension: 'html',
            urlInput: '/demo/src/pages/demo.html',
            urlOutput: '/demo/src/other/',
        },
        {
            fileName: 'sin-fuente.html',
            fileExtension: 'html',
            urlInput: '/demo/src/pages/no-existe.html',
            urlOutput: '/demo/src/markdown-shiki/pages/omitted/',
        },
    ];

    //  -----  escribir la ruta con las entradas que se omiten  -----
    writeRouteModule(projectRoot, 'route-omitted.js', omittedEntries);

    //  -----  escribir el manifiesto con una entrada que no debe escanearse  -----
    writeRouteModule(projectRoot, 'route-manifest.js', [
        {
            fileName: 'manifest.html',
            fileExtension: 'html',
            urlInput: '/demo/src/pages/demo.html',
            urlOutput: '/demo/src/markdown-shiki/pages/manifest/',
        },
    ]);

    //  -----  ejecutar el módulo en subproceso temporal  -----
    const run = runShikiModule(projectRoot, { siteBase: '/demo' });

    //  -----  se genera una sola entrada y se omiten las seis restantes  -----
    assert.deepEqual(run.result, { generated: 1, skipped: 6 });

    /** - `ruta del html generado` */
    const generatedPath = path.join(projectRoot, 'src', 'markdown-shiki', 'pages', 'demo', 'demo.html');

    //  -----  el html generado existe en la ruta esperada  -----
    assert.equal(existsSync(generatedPath), true);

    /** - `html generado por shiki` */
    const generatedHtml = readFileSync(generatedPath, 'utf8');

    //  -----  el html usa el tema del config y conserva el código fuente  -----
    assert.ok(generatedHtml.includes('class="shiki dark-plus"'));
    assert.ok(generatedHtml.includes('DEMO-SOURCE-MARKER'));

    //  -----  el manifiesto no se escaneó  -----
    assert.equal(existsSync(path.join(projectRoot, 'src', 'markdown-shiki', 'pages', 'manifest', 'manifest.html')), false);

    //  -----  la salida trae una línea por entrada y el resumen  -----
    assert.ok(run.stdout.includes('✅'));
    assert.ok(run.stdout.includes('⚠️  Entrada incompleta'));
    assert.ok(run.stdout.includes('⚠️  Fuente no encontrado'));
    assert.ok(run.stdout.includes('🎉  Completado — generados: 1 | omitidos: 6'));
});



test('A3: generateMarkdownShiki quita el banner y directivas solo con stripHeaderBanner true', (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-build-shiki-banner-');

    //  -----  escribir el package.json con type module  -----
    writeEsmPackage(projectRoot);

    //  -----  escribir el config inicial con stripHeaderBanner activo  -----
    const config = createTempConfig({ engine: 'vanilla' });
    config.shiki.stripHeaderBanner = true;
    writeSpaConfig(projectRoot, config);

    //  -----  escribir el fuente con directivas iniciales y banner  -----
    writeProjectFile(projectRoot, 'src/scripts/sample.js', [
        '// @ts-nocheck',
        '"use strict";',
        '/*',
        '    *  -----  sample.js  --  BANNER-SENTINEL  -----  *',
        '*/',
        '//  -----  SECOND-BANNER-SENTINEL  -----',
        'export const sample = 42;',
        '',
    ].join('\n'));

    //  -----  escribir la ruta que referencia el script  -----
    writeRouteModule(projectRoot, 'route-sample.js', [
        {
            fileName: 'sample.html',
            fileExtension: 'js',
            urlInput: '/demo/src/scripts/sample.js',
            urlOutput: '/demo/src/markdown-shiki/js/',
        },
    ]);

    /** - `ruta del html resaltado` */
    const generatedPath = path.join(projectRoot, 'src', 'markdown-shiki', 'js', 'sample.html');

    //  -----  generar con stripHeaderBanner activo  -----
    const withStrip = runShikiModule(projectRoot, { siteBase: '/demo' });
    assert.deepEqual(withStrip.result, { generated: 1, skipped: 0 });

    /** - `html generado con el banner quitado` */
    const strippedHtml = readFileSync(generatedPath, 'utf8');

    //  -----  no quedan banner ni directivas iniciales  -----
    assert.equal(strippedHtml.includes('BANNER-SENTINEL'), false);
    assert.equal(strippedHtml.includes('SECOND-BANNER-SENTINEL'), false);
    assert.equal(strippedHtml.includes('@ts-nocheck'), false);
    assert.equal(strippedHtml.includes('use strict'), false);
    assert.ok(strippedHtml.includes('sample'));

    //  -----  desactivar stripHeaderBanner y volver a generar  -----
    config.shiki.stripHeaderBanner = false;
    writeSpaConfig(projectRoot, config);
    const withoutStrip = runShikiModule(projectRoot, { siteBase: '/demo' });
    assert.deepEqual(withoutStrip.result, { generated: 1, skipped: 0 });

    /** - `html generado conservando el banner` */
    const fullHtml = readFileSync(generatedPath, 'utf8');

    //  -----  sin strip se conservan banner y directivas  -----
    assert.ok(fullHtml.includes('BANNER-SENTINEL'));
    assert.ok(fullHtml.includes('SECOND-BANNER-SENTINEL'));
    assert.ok(fullHtml.includes('@ts-nocheck'));
    assert.ok(fullHtml.includes('use strict'));
});



test('A4: el CLI de shiki importa spa.config.js y genera con SITE_BASE=/demo', (t) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-build-shiki-cli-');

    //  -----  escribir la base del proyecto shiki  -----
    writeShikiProject(projectRoot, '/demo');

    //  -----  ejecutar el cli con cwd temporal y base /demo  -----
    const run = runNodeScript(projectRoot, SHIKI_CLI_PATH, { siteBase: '/demo' });

    //  -----  el cli termina con código 0  -----
    assert.equal(run.status, 0, `fallo del cli de shiki: ${run.output}`);
    assert.equal(run.timedOut, false);

    /** - `ruta del html generado por el cli` */
    const generatedPath = path.join(projectRoot, 'src', 'markdown-shiki', 'pages', 'demo', 'demo.html');

    //  -----  el archivo se generó bajo el proyecto temporal  -----
    assert.equal(existsSync(generatedPath), true);

    /** - `html generado por el cli` */
    const generatedHtml = readFileSync(generatedPath, 'utf8');

    //  -----  el html conserva el marcador y el tema  -----
    assert.ok(generatedHtml.includes('DEMO-SOURCE-MARKER'));
    assert.ok(generatedHtml.includes('class="shiki dark-plus"'));

    //  -----  la salida muestra el éxito y el resumen  -----
    assert.ok(run.stdout.includes('✅'));
    assert.ok(run.stdout.includes('🎉  Completado — generados: 1 | omitidos: 0'));
});

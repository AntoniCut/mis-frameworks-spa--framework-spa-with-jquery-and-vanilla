/*
    *  ----------------------------------------------------------------------------  *
    *  -----  spa-build-project.js  --  /packages/spa-build/test/helpers/...  -----  *
    *  ----------------------------------------------------------------------------  *
*/



//  -----  lanzar procesos hijos  -----
import { spawnSync } from 'node:child_process';

//  -----  archivos y carpetas temporales  -----
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';

//  -----  resolver dependencias del paquete  -----
import { createRequire } from 'node:module';

//  -----  carpeta temporal del sistema  -----
import { tmpdir } from 'node:os';

//  -----  rutas de disco  -----
import path from 'node:path';

//  -----  rutas de archivos como url  -----
import { fileURLToPath, pathToFileURL } from 'node:url';



//  -----  tipos del config de spa-build  -----
/// <reference path="../../types/spa-build-config.d.js" />



/** - `raíz del paquete spa-build` */
const PACKAGE_ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** - `ruta absoluta de src/register-gulp.js` */
export const REGISTER_GULP_PATH = path.join(PACKAGE_ROOT, 'src', 'register-gulp.js');

/** - `ruta absoluta del cli de shiki` */
export const SHIKI_CLI_PATH = path.join(PACKAGE_ROOT, 'src', 'generate-markdown-shiki.js');

/** - `resolvedor de módulos del paquete` */
const packageRequire = createRequire(import.meta.url);

/** - `url del entrypoint esm de gulp del paquete` */
const GULP_MODULE_URL = pathToFileURL(path.join(path.dirname(packageRequire.resolve('gulp')), 'index.mjs')).href;

/** - `tamaño máximo de la salida de los subprocesos` */
const MAX_BUFFER = 10 * 1024 * 1024;

/** - `tiempo máximo por defecto de un subproceso` */
const DEFAULT_TIMEOUT_MS = 120000;



/**
 * --------------------------------------------
 * -----  `createTempProject(t, prefix)`  -----
 * --------------------------------------------
 * - Crea un proyecto temporal y lo borra al terminar el test.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {string} [prefix] - Prefijo del directorio temporal.
 * @return {string} - `Ruta real del proyecto temporal`.
 */
export const createTempProject = (t, prefix = 'spa-build-test-') => {

    /** - `ruta real del proyecto temporal` */
    const projectRoot = realpathSync(mkdtempSync(path.join(tmpdir(), prefix)));

    //  -----  borrar el proyecto al terminar el test  -----
    t.after(() => {

        //  -----  eliminar el directorio temporal  -----
        rmSync(projectRoot, { recursive: true, force: true });
    });

    //  -----  devolver la ruta real del proyecto  -----
    return projectRoot;
};



/**
 * ----------------------------------------------------------
 * -----  `writeProjectFile(root, relativePath, text)`  -----
 * ----------------------------------------------------------
 * - Escribe un archivo dentro del proyecto temporal creando sus carpetas.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string} relativePath - Ruta relativa al proyecto.
 * @param {string} text - Contenido del archivo.
 * @return {string} - `Ruta absoluta del archivo escrito`.
 */
export const writeProjectFile = (projectRoot, relativePath, text) => {

    /** - `ruta absoluta del archivo` */
    const filePath = path.join(projectRoot, relativePath);

    //  -----  crear la carpeta padre  -----
    mkdirSync(path.dirname(filePath), { recursive: true });

    //  -----  escribir el archivo en texto utf8  -----
    writeFileSync(filePath, text, 'utf8');

    //  -----  devolver la ruta escrita  -----
    return filePath;
};



/**
 * -------------------------------------------
 * -----  `serializeConfigValue(value)`  -----
 * -------------------------------------------
 * - Convierte un valor de config en código JS, conservando expresiones regulares.
 * @param {unknown} value - Valor del config.
 * @return {string} - `Código JS del valor`.
 */
const serializeConfigValue = (value) => {

    //  -----  las expresiones regulares se escriben como literales  -----
    if (value instanceof RegExp)
        //  -----  devolver el literal de la expresión regular  -----
        return value.toString();

    //  -----  los arrays se escriben como listas  -----
    if (Array.isArray(value))
        //  -----  serializar cada elemento del array  -----
        return `[${value.map((item) => serializeConfigValue(item)).join(', ')}]`;

    //  -----  los objetos planos se escriben como literales  -----
    if (value && typeof value === 'object') {

        /** - `pares clave y valor serializados` */
        const entries = Object.entries(value).map(([key, item]) => `${JSON.stringify(key)}: ${serializeConfigValue(item)}`);

        //  -----  devolver el objeto literal  -----
        return `{ ${entries.join(', ')} }`;
    }

    //  -----  el resto de valores se serializan como JSON  -----
    return JSON.stringify(value) ?? 'undefined';
};



/**
 * --------------------------------------------
 * -----  `writeSpaConfig(root, config)`  -----
 * --------------------------------------------
 * - Escribe el spa.config.js del proyecto temporal.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {object} config - Configuración del proyecto.
 * @return {string} - `Ruta del spa.config.js escrito`.
 */
export const writeSpaConfig = (projectRoot, config) => {

    /** - `código del spa.config.js temporal` */
    const source = `export default ${serializeConfigValue(config)};\n`;

    //  -----  escribir el config en la raíz del proyecto  -----
    return writeProjectFile(projectRoot, 'spa.config.js', source);
};



/**
 * -------------------------------------
 * -----  `writeEsmPackage(root)`  -----
 * -------------------------------------
 * - Escribe un package.json temporal con type module.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @return {string} - `Ruta del package.json escrito`.
 */
export const writeEsmPackage = (projectRoot) => {

    /** - `package.json mínimo del proyecto temporal` */
    const source = JSON.stringify({ name: 'spa-build-temp-project', private: true, type: 'module' }, null, 4) + '\n';

    //  -----  escribir el package.json temporal  -----
    return writeProjectFile(projectRoot, 'package.json', source);
};



/**
 * ----------------------------------------------
 * -----  `writeGulpfile(root, taskNames)`  -----
 * ----------------------------------------------
 * - Escribe un gulpfile temporal que registra y exporta las tareas pedidas.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string[]} taskNames - Nombres de tareas a exportar.
 * @return {string} - `Ruta del gulpfile.js escrito`.
 */
export const writeGulpfile = (projectRoot, taskNames) => {

    /** - `url del módulo register-gulp del paquete` */
    const registerUrl = pathToFileURL(REGISTER_GULP_PATH).href;

    /** - `líneas del gulpfile temporal` */
    const lines = [
        `import { registerGulp } from ${JSON.stringify(registerUrl)};`,
        "import config from './spa.config.js';",
        '',
        'const tasks = registerGulp({ projectRoot: process.cwd(), config });',
        '',
        ...taskNames.map((name) => `export const ${name} = tasks.${name};`),
        '',
    ];

    //  -----  escribir el gulpfile en la raíz del proyecto  -----
    return writeProjectFile(projectRoot, 'gulpfile.js', lines.join('\n'));
};



/**
 * ---------------------------------
 * -----  `buildEnv(options)`  -----
 * ---------------------------------
 * - Compone el entorno del subproceso con SITE_BASE y SPA_ENGINE fijados.
 * @param {{ siteBase?: string, engine?: string }} options - Valores del caso.
 * @return {NodeJS.ProcessEnv} - `Entorno listo para el subproceso`.
 */
const buildEnv = (options) => {

    /** - `entorno heredado del proceso de test` */
    const env = { ...process.env };

    //  -----  fijar la base pública del caso  -----
    env.SITE_BASE = options.siteBase ?? '/demo';

    //  -----  quitar o fijar el motor del caso  -----
    if (options.engine === undefined)
        //  -----  dejar que mande el spa.config.js temporal  -----
        delete env.SPA_ENGINE;
    else
        //  -----  fijar el motor en el entorno del subproceso  -----
        env.SPA_ENGINE = options.engine;

    //  -----  desactivar color en las herramientas de consola  -----
    env.NO_COLOR = '1';

    //  -----  devolver el entorno compuesto  -----
    return env;
};



/**
 * ------------------------------------------------------------
 * -----  `spawnNodeProcess(projectRoot, args, options)`  -----
 * ------------------------------------------------------------
 * - Lanza node con un deadline acotado y recoge su salida.
 * @param {string} projectRoot - Directorio de trabajo del subproceso.
 * @param {string[]} args - Argumentos de node.
 * @param {{ siteBase?: string, engine?: string, timeoutMs?: number }} [options] - Entorno y deadline.
 * @return {{ status: number | null, signal: string | null, stdout: string, stderr: string, timedOut: boolean, output: string }} - `Resultado del subproceso`.
 */
const spawnNodeProcess = (projectRoot, args, options = {}) => {

    /** - `resultado crudo de spawnSync` */
    const result = spawnSync(process.execPath, args, {

        /** - `directorio del proyecto temporal` */
        cwd: projectRoot,

        /** - `entorno con la base y el motor del caso` */
        env: buildEnv(options),

        /** - `salida interpretada como texto utf8` */
        encoding: 'utf8',

        /** - `deadline máximo del subproceso` */
        timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,

        /** - `señal que mata el proceso si agota el deadline` */
        killSignal: 'SIGKILL',

        /** - `tamaño máximo de salida capturada` */
        maxBuffer: MAX_BUFFER,
    });

    /** - `indica si el subproceso agotó el deadline` */
    const timedOut = Boolean(result.error && /** @type {{ code?: string }} */ (result.error).code === 'ETIMEDOUT');

    /** - `texto estándar recogido` */
    const stdout = result.stdout ?? '';

    /** - `texto de error recogido` */
    const stderr = result.stderr ?? '';

    //  -----  devolver el resultado normalizado  -----
    return {
        status: result.status,
        signal: result.signal,
        stdout,
        stderr,
        timedOut,
        output: stdout + stderr,
    };
};



/**
 * --------------------------------------------------------
 * -----  `runGulp(projectRoot, taskNames, options)`  -----
 * --------------------------------------------------------
 * - Ejecuta tareas Gulp en un subproceso con cwd en el proyecto temporal.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string[]} taskNames - Tareas a ejecutar.
 * @param {{ siteBase?: string, engine?: string, timeoutMs?: number }} [options] - Entorno y deadline.
 * @return {{ status: number | null, signal: string | null, stdout: string, stderr: string, timedOut: boolean, output: string }} - `Resultado de gulp`.
 */
export const runGulp = (projectRoot, taskNames, options = {}) => {

    /** - `código del runner que ejecuta las tareas del gulpfile temporal` */
    const code = [
        `import gulp from ${JSON.stringify(GULP_MODULE_URL)};`,
        "import * as loaded from './gulpfile.js';",
        `const names = ${JSON.stringify(taskNames)};`,
        'const selected = names.map((name) => {',
        '    const task = loaded[name];',
        "    if (typeof task !== 'function') throw new Error('Tarea no encontrada: ' + name);",
        '    return task;',
        '});',
        'try {',
        '    await new Promise((resolve, reject) => {',
        '        gulp.series(...selected)((error) => {',
        '            if (error) reject(error);',
        '            else resolve();',
        '        });',
        '    });',
        '}',
        'catch (error) {',
        '    console.error(error);',
        '    process.exitCode = 1;',
        '}',
    ].join('\n');

    //  -----  ejecutar las tareas en un subproceso temporal  -----
    return runNodeEval(projectRoot, code, options);
};



/**
 * --------------------------------------------------------------------------
 * -----  `runGulpWithNullSource(projectRoot, taskName, relativePath)`  -----
 * --------------------------------------------------------------------------
 * - Ejecuta una tarea Gulp en un subproceso con una fuente vinyl nula (contents null) para disparar los avisos de validateFiles.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string} taskName - Nombre de la tarea a ejecutar.
 * @param {string} relativePath - Ruta relativa del archivo nulo inyectado.
 * @param {{ siteBase?: string, engine?: string, timeoutMs?: number }} [options] - Entorno y deadline.
 * @return {{ status: number | null, signal: string | null, stdout: string, stderr: string, timedOut: boolean, output: string }} - `Resultado del subproceso`.
 */
export const runGulpWithNullSource = (projectRoot, taskName, relativePath, options = {}) => {

    /** - `ruta absoluta del archivo nulo inyectado` */
    const absolutePath = path.join(projectRoot, relativePath);

    /** - `carpeta base del archivo nulo inyectado` */
    const baseDir = path.dirname(absolutePath);

    /** - `código del runner con src y dest sustituidos para inyectar el archivo nulo` */
    const code = [
        `import gulpModule from ${JSON.stringify(GULP_MODULE_URL)};`,
        "import { Readable, Writable } from 'node:stream';",
        'const gulp = gulpModule.default ?? gulpModule;',
        'const realSrc = gulp.src.bind(gulp);',
        'let injected = false;',
        'gulp.src = (...args) => {',
        '    if (injected) return realSrc(...args);',
        '    injected = true;',
        '    const fake = {',
        `        path: ${JSON.stringify(absolutePath)},`,
        `        base: ${JSON.stringify(baseDir)},`,
        `        cwd: ${JSON.stringify(projectRoot)},`,
        `        dirname: ${JSON.stringify(baseDir)},`,
        `        relative: ${JSON.stringify(relativePath)},`,
        '        contents: null,',
        '        stat: undefined,',
        '        isNull: () => true,',
        '        isBuffer: () => false,',
        '        isStream: () => false,',
        '        isSymbolic: () => false,',
        '        isDirectory: () => false,',
        '    };',
        '    return Readable.from([fake], { objectMode: true });',
        '};',
        'gulp.dest = () => new Writable({ objectMode: true, write(_file, _enc, cb) { cb(); } });',
        `const { registerGulp } = await import(${JSON.stringify(pathToFileURL(REGISTER_GULP_PATH).href)});`,
        "const config = (await import('./spa.config.js')).default;",
        "const tasks = registerGulp({ projectRoot: process.cwd(), config });",
        'try {',
        '    await new Promise((resolve, reject) => {',
        `        gulp.series(tasks[${JSON.stringify(taskName)}])((error) => {`,
        '            if (error) reject(error);',
        '            else resolve();',
        '        });',
        '    });',
        '}',
        'catch (error) {',
        '    console.error(error);',
        '    process.exitCode = 1;',
        '}',
    ].join('\n');

    //  -----  ejecutar la tarea en un subproceso temporal  -----
    return runNodeEval(projectRoot, code, options);
};



/**
 * ---------------------------------------------------------------
 * -----  `runNodeScript(projectRoot, scriptPath, options)`  -----
 * ---------------------------------------------------------------
 * - Ejecuta un script de node en un subproceso con cwd temporal.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string} scriptPath - Ruta absoluta del script.
 * @param {{ siteBase?: string, engine?: string, timeoutMs?: number }} [options] - Entorno y deadline.
 * @return {{ status: number | null, signal: string | null, stdout: string, stderr: string, timedOut: boolean, output: string }} - `Resultado del script`.
 */
export const runNodeScript = (projectRoot, scriptPath, options = {}) => {

    //  -----  ejecutar el script con node  -----
    return spawnNodeProcess(projectRoot, [scriptPath], options);
};



/**
 * -------------------------------------------------------
 * -----  `runNodeEval(projectRoot, code, options)`  -----
 * -------------------------------------------------------
 * - Ejecuta código ESM de node en un subproceso con cwd temporal.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {string} code - Código ESM a evaluar.
 * @param {{ siteBase?: string, engine?: string, timeoutMs?: number }} [options] - Entorno y deadline.
 * @return {{ status: number | null, signal: string | null, stdout: string, stderr: string, timedOut: boolean, output: string }} - `Resultado de la evaluación`.
 */
export const runNodeEval = (projectRoot, code, options = {}) => {

    //  -----  evaluar el código en un proceso node nuevo  -----
    return spawnNodeProcess(projectRoot, ['--input-type=module', '--eval', code], options);
};



/**
 * -----------------------------------------
 * -----  `createTempConfig(options)`  -----
 * -----------------------------------------
 * - Crea un config mínimo con rutas relativas al proyecto temporal.
 * @param {{ engine?: import('../../types/spa-build-config.d.js').SpaBuildEngine }} [options] - Motor del config.
 * @return {import('../../types/spa-build-config.d.js').SpaBuildConfig} - `Config listo para escribir en spa.config.js`.
 */
export const createTempConfig = (options = {}) => ({

    engine: options.engine ?? 'vanilla',

    dirs: {
        src: 'src',
        app: 'app',
        dist: 'dist',
        markdownShiki: 'src/markdown-shiki',
        routes: 'src/routes',
    },

    shiki: {
        theme: 'dark-plus',
        stripHeaderBanner: true,
        routeFilePattern: /^route-.*\.js$/,
        routeManifestFile: 'route-manifest.js',
    },

    siteBase: {
        packageFile: 'packages/spa-server/src/site-base.js',
        appConfigFile: 'app/config/site-base.js',
        srcReexportDir: 'src/config',
    },

    root: {
        indexHtml: 'index.html',
        htaccess: '.htaccess',
    },

    convertImages: {
        pngGlob: 'src/assets/img/clase-*/*.png',
    },

    vendor: {
        jqueryModule: 'node_modules/jquery/dist-module/jquery.module.min.js',
        jqueryUiWidgets: [
            'node_modules/jquery-ui/ui/widget.js',
            'node_modules/jquery-ui/ui/version.js',
        ],
    },

    framework: {
        jquerySpaCore: 'fixtures/jquery-spa-core/src',
        jquerySpaCoreApp: 'app/framework/jquery-spa-core',
        vanillaSpaCore: 'fixtures/vanilla-spa-core/src',
        vanillaSpaCoreApp: 'app/framework/vanilla-spa-core',
        spaLoadingEffect: 'fixtures/spa-loading-effect/src',
        spaLoadingEffectApp: 'app/framework/spa-loading-effect',
        devLogger: 'fixtures/dev-logger/src',
        devLoggerApp: 'app/framework/dev-logger',
    },

    extraCopy: [],
});



/**
 * -------------------------------------------------------
 * -----  `writeMinimalProjectFiles(root, options)`  -----
 * -------------------------------------------------------
 * - Escribe los fuentes mínimos de un proyecto temporal para las tareas Gulp.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {{ siteBase?: string }} [options] - Base pública usada en las URLs de ejemplo.
 * @return {void}
 */
export const writeMinimalProjectFiles = (projectRoot, options = {}) => {

    /** - `base pública usada en las urls de ejemplo` */
    const siteBase = options.siteBase ?? '/demo';

    //  -----  escribir el package.json con type module  -----
    writeEsmPackage(projectRoot);

    //  -----  escribir el site-base de spa-server en el temporal  -----
    writeProjectFile(projectRoot, 'packages/spa-server/src/site-base.js', [
        '/*',
        '    *  -----  site-base.js temporal  -----  *',
        '*/',
        '',
        "export const base = '/demo';",
        "export const tempMarker = 'SITE_BASE_TEMP_MARKER';",
        '',
    ].join('\n'));

    //  -----  escribir el shell con bloques de los dos motores  -----
    writeProjectFile(projectRoot, 'index.html', [
        '<!DOCTYPE html>',
        '<html lang="es">',
        '<head>',
        '    <!-- @engine:jquery:start -->',
        '    <script type="importmap">{ "imports": { "@antonydevtech/jquery-spa-core": "%SITE_BASE%/app/engines/jquery/main.js" } }</script>',
        '    <meta name="engine-shell" content="JQUERY-SHELL-ONLY">',
        '    <!-- @engine:jquery:end -->',
        '    <!-- @engine:vanilla:start -->',
        '    <script type="importmap">{ "imports": { "@antonydevtech/vanilla-spa-core": "%SITE_BASE%/app/engines/vanilla/main.js" } }</script>',
        '    <meta name="engine-shell" content="VANILLA-SHELL-ONLY">',
        '    <!-- @engine:vanilla:end -->',
        '    <title>temporal</title>',
        '</head>',
        '<body>',
        '    <!-- SHELL-COMMENT-TO-REMOVE -->',
        '    <main id="app">HOLA-SHELL</main>',
        '</body>',
        '</html>',
        '',
    ].join('\n'));

    //  -----  escribir el .htaccess con el marcador de base  -----
    writeProjectFile(projectRoot, '.htaccess', [
        'RewriteEngine On',
        'RewriteBase %SITE_BASE%/',
        'RewriteRule ^ %SITE_BASE%/index.html [L]',
        '',
    ].join('\n'));

    //  -----  escribir los dos motores bajo src/engines  -----
    writeProjectFile(projectRoot, 'src/engines/vanilla/main.js', "export const engine = 'VANILLA_ENGINE_MARKER';\n");
    writeProjectFile(projectRoot, 'src/engines/jquery/main.js', "export const engine = 'JQUERY_ENGINE_MARKER';\n");

    //  -----  escribir las rutas del sitio  -----
    writeProjectFile(projectRoot, 'src/routes/route-manifest.js', "export const manifest = { routes: ['home'] };\n");
    writeProjectFile(projectRoot, 'src/routes/route-home.js', [
        'export const Route = {',
        "    id: 'home',",
        "    path: 'home',",
        "    file: 'home',",
        '    MarkdownShikiHtml: [',
        '        {',
        "            fileName: 'home-demo.html',",
        "            fileExtension: 'html',",
        `            urlInput: ${JSON.stringify(`${siteBase}/src/pages/home-demo.html`)},`,
        `            urlOutput: ${JSON.stringify(`${siteBase}/src/markdown-shiki/pages/home/`)},`,
        "            target: '.demo',",
        '        },',
        '    ],',
        '};',
        '',
    ].join('\n'));

    //  -----  escribir las páginas y componentes del sitio  -----
    writeProjectFile(projectRoot, 'src/pages/home-demo.html', '<section class="demo">DEMO-SHIKI-MARKER</section>\n');
    writeProjectFile(projectRoot, 'src/pages/home.html', '<main class="home">HOME-PAGE-MARKER</main>\n');
    writeProjectFile(projectRoot, 'src/components/layout.html', '<header class="layout">LAYOUT-MARKER</header>\n');
    writeProjectFile(projectRoot, 'src/pages-components/nav.html', '<nav class="nav">NAV-MARKER</nav>\n');

    //  -----  escribir assets, fuentes, pdfs, plugins y servicios  -----
    writeProjectFile(projectRoot, 'src/assets/logo.txt', 'ASSET-MARKER\n');
    writeProjectFile(projectRoot, 'src/fonts/font.txt', 'FONT-MARKER\n');
    writeProjectFile(projectRoot, 'src/pdfs/doc.txt', 'PDF-MARKER\n');
    writeProjectFile(projectRoot, 'src/plugins/plugin.js', "export const plugin = 'PLUGIN_MARKER';\n");
    writeProjectFile(projectRoot, 'src/services/service.php', '<?php\n// comentario temporal\necho "SERVICE-MARKER";\n');

    //  -----  escribir el script de página con espacios para minificar  -----
    writeProjectFile(projectRoot, 'src/scripts/page.js', [
        '/* PAGE-JS-COMMENT-TO-REMOVE */',
        "export const pageMarker = 'PAGE_JS_MARKER';",
        '',
    ].join('\n'));

    //  -----  escribir los scss global y de página  -----
    writeProjectFile(projectRoot, 'src/scss/globals.scss', [
        '$base: site-base();',
        '',
        '/* SCSS-COMMENT-TO-REMOVE */',
        '.caja {',
        '    color: red;',
        "    background-image: url('#{$base}/img.png');",
        '}',
        '',
    ].join('\n'));
    writeProjectFile(projectRoot, 'src/scss/pages/home.scss', [
        '/* PAGE-SCSS-COMMENT-TO-REMOVE */',
        '.home {',
        '    color: blue;',
        '}',
        '',
    ].join('\n'));

    //  -----  escribir el framework jquery-spa-core temporal  -----
    writeProjectFile(projectRoot, 'fixtures/jquery-spa-core/src/index.js', "export const core = 'JQUERY_CORE_MARKER';\n");
    writeProjectFile(projectRoot, 'fixtures/jquery-spa-core/src/plugins/plugin.js', "export const plugin = 'JQUERY_CORE_PLUGIN_MARKER';\n");

    //  -----  escribir el framework vanilla-spa-core temporal  -----
    writeProjectFile(projectRoot, 'fixtures/vanilla-spa-core/src/index.js', "export const core = 'VANILLA_CORE_MARKER';\n");

    //  -----  escribir el spa-loading-effect temporal  -----
    writeProjectFile(projectRoot, 'fixtures/spa-loading-effect/src/index.js', "export const effect = 'LOADING_EFFECT_MARKER';\n");

    //  -----  escribir el dev-logger temporal con su no-op  -----
    writeProjectFile(projectRoot, 'fixtures/dev-logger/src/index.js', "export const entryKind = 'DEV_LOGGER_ENTRY';\n");
    writeProjectFile(projectRoot, 'fixtures/dev-logger/src/index.prod.js', "export const entryKind = 'PROD_LOGGER_NOOP';\n");
    writeProjectFile(projectRoot, 'fixtures/dev-logger/src/levels.js', 'export const LEVELS = { debug: 1 };\n');
    writeProjectFile(projectRoot, 'fixtures/dev-logger/src/renderers.js', "export const render = () => 'render';\n");
    writeProjectFile(projectRoot, 'fixtures/dev-logger/src/global.js', "export const globalBridge = 'DEV_LOGGER_GLOBAL';\n");

    //  -----  escribir los vendors de jquery y jquery-ui  -----
    writeProjectFile(projectRoot, 'node_modules/jquery/dist-module/jquery.module.min.js', "export const jqueryVendor = 'JQUERY_VENDOR_MARKER';\n");
    writeProjectFile(projectRoot, 'node_modules/jquery-ui/ui/widget.js', "export const widget = 'JQUERY_UI_WIDGET_MARKER';\n");
    writeProjectFile(projectRoot, 'node_modules/jquery-ui/ui/version.js', "export const version = 'JQUERY_UI_VERSION_MARKER';\n");

    //  -----  escribir el spa.config.js temporal  -----
    writeSpaConfig(projectRoot, createTempConfig({ engine: 'vanilla' }));
};

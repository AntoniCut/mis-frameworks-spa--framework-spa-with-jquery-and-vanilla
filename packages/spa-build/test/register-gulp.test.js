/*
    *  ---------------------------------------------------------------------------------------  *
    *  -----  register-gulp.test.js  --  /packages/spa-build/test/register-gulp.test.js  -----  *
    *  ---------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  leer el gulpfile raíz del repositorio  -----
import { readFileSync } from 'node:fs';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  url de módulos  -----
import { pathToFileURL } from 'node:url';

//  -----  helpers de proyectos temporales  -----
import {
    REGISTER_GULP_PATH,
    createTempConfig,
    createTempProject,
    runNodeEval,
    writeSpaConfig,
} from './helpers/spa-build-project.js';



/** - `tareas comunes que existen con cualquier motor` */
const COMMON_TASKS = [
    'cleanDist',
    'cleanApp',
    'cleanMarkdownShiki',
    'resetDev',
    'clean',
    'convertImages',
    'copyAssets',
    'copyConfig',
    'copyComponents',
    'copyEngine',
    'copyFonts',
    'copyFrameworkSpaLoadingEffect',
    'copyFrameworkDevLogger',
    'copyMarkdownShiki',
    'copyPages',
    'copyPagesComponents',
    'copyPdfs',
    'copyPlugins',
    'copyRoutes',
    'copyServices',
    'copyScripts',
    'css',
    'cssPages',
    'styles',
    'refresh',
    'watchSrc',
    'dev',
    'watchStyles',
    'minifyRootIndex',
    'htaccessToDist',
    'minifyHtml',
    'minifyAllCss',
    'minifyAllJs',
    'minifyServices',
    'copyStaticAssetsToDist',
    'addTsNoCheck',
    'build',
];

/** - `tareas esperadas con el motor vanilla` */
const VANILLA_TASKS = [...COMMON_TASKS, 'copyFrameworkVanillaSpaCore'];

/** - `tareas esperadas con el motor jquery` */
const JQUERY_TASKS = [...COMMON_TASKS, 'copyFrameworkJquerySpaCore', 'copyVendorJQuery', 'copyVendorJQueryUI'];



/**
 * --------------------------------------------------------
 * -----  `loadTaskMap(t, configEngine, envEngine)`  -----
 * --------------------------------------------------------
 * - Registra las tareas en un subproceso temporal y devuelve sus claves y tipos.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {'jquery' | 'vanilla'} configEngine - Motor del spa.config.js temporal.
 * @param {string | undefined} envEngine - Valor de SPA_ENGINE en el subproceso.
 * @return {{ keys: string[], types: Record<string, string> }} - `Mapa de tareas observado`.
 */
const loadTaskMap = (t, configEngine, envEngine) => {

    /** - `proyecto temporal del caso` */
    const projectRoot = createTempProject(t, 'spa-build-register-');

    //  -----  escribir el config con el motor pedido  -----
    writeSpaConfig(projectRoot, createTempConfig({ engine: configEngine }));

    /** - `url del módulo register-gulp` */
    const registerUrl = pathToFileURL(REGISTER_GULP_PATH).href;

    /** - `código que registra las tareas y vuelca las claves` */
    const code = [
        `import { registerGulp } from ${JSON.stringify(registerUrl)};`,
        "import config from './spa.config.js';",
        'const tasks = registerGulp({ projectRoot: process.cwd(), config });',
        'const keys = Object.keys(tasks);',
        'const types = Object.fromEntries(keys.map((key) => [key, typeof tasks[key]]));',
        "process.stdout.write('\\n__SPA_BUILD_TASKS__' + JSON.stringify({ keys, types }));",
    ].join('\n');

    //  -----  ejecutar el registro en un subproceso  -----
    const run = runNodeEval(projectRoot, code, { siteBase: '/demo', engine: envEngine });

    //  -----  comprobar que el subproceso terminó sin error  -----
    assert.equal(run.status, 0, `fallo al registrar tareas: ${run.output}`);
    assert.equal(run.timedOut, false);

    /** - `coincidencia con el marcador de resultado` */
    const match = run.stdout.match(/__SPA_BUILD_TASKS__(.*)/);

    //  -----  exigir que el subproceso devolvió el marcador  -----
    assert.ok(match, `no se encontró el resultado de tareas: ${run.output}`);

    /** @type {{ keys: string[], types: Record<string, string> }} - `resultado parseado` */
    const parsed = JSON.parse(match[1]);

    //  -----  devolver el mapa observado  -----
    return parsed;
};



test('A1: registerGulp con vanilla devuelve las 38 tareas y todas son funciones', (t) => {

    /** - `mapa de tareas de vanilla` */
    const taskMap = loadTaskMap(t, 'vanilla', undefined);

    //  -----  el mapa trae exactamente las 38 tareas de vanilla  -----
    assert.deepEqual([...taskMap.keys].sort(), [...VANILLA_TASKS].sort());

    //  -----  cada clave del mapa es una función  -----
    assert.deepEqual(Object.values(taskMap.types).filter((kind) => kind !== 'function'), []);

    //  -----  vanilla no trae las tareas exclusivas de jquery  -----
    assert.equal(taskMap.keys.includes('copyFrameworkJquerySpaCore'), false);
    assert.equal(taskMap.keys.includes('copyVendorJQuery'), false);
    assert.equal(taskMap.keys.includes('copyVendorJQueryUI'), false);
});



test('A1: registerGulp con jquery devuelve las 40 tareas y todas son funciones', (t) => {

    /** - `mapa de tareas de jquery` */
    const taskMap = loadTaskMap(t, 'jquery', undefined);

    //  -----  el mapa trae exactamente las 40 tareas de jquery  -----
    assert.deepEqual([...taskMap.keys].sort(), [...JQUERY_TASKS].sort());

    //  -----  cada clave del mapa es una función  -----
    assert.deepEqual(Object.values(taskMap.types).filter((kind) => kind !== 'function'), []);

    //  -----  jquery no trae la tarea exclusiva de vanilla  -----
    assert.equal(taskMap.keys.includes('copyFrameworkVanillaSpaCore'), false);
});



test('A1: SPA_ENGINE no vacío pisa al motor de spa.config.js', (t) => {

    /** - `mapa con config vanilla y entorno jquery` */
    const fromVanilla = loadTaskMap(t, 'vanilla', 'jquery');

    //  -----  el entorno jquery gana sobre el config vanilla  -----
    assert.deepEqual([...fromVanilla.keys].sort(), [...JQUERY_TASKS].sort());

    /** - `mapa con config jquery y entorno vanilla` */
    const fromJquery = loadTaskMap(t, 'jquery', 'vanilla');

    //  -----  el entorno vanilla gana sobre el config jquery  -----
    assert.deepEqual([...fromJquery.keys].sort(), [...VANILLA_TASKS].sort());

    /** - `mapa con config jquery y SPA_ENGINE vacía` */
    const emptyEnv = loadTaskMap(t, 'jquery', '');

    //  -----  con la variable vacía manda el config jquery  -----
    assert.deepEqual([...emptyEnv.keys].sort(), [...JQUERY_TASKS].sort());
});



test('A1: el gulpfile raíz desestructura 40 nombres y vanilla core queda undefined en jquery', (t) => {

    /** - `código del gulpfile raíz del repositorio` */
    const rootGulpfile = readFileSync(new URL('../../../gulpfile.js', import.meta.url), 'utf8');

    /** - `bloque de desestructuración de tareas del gulpfile raíz` */
    const destructuring = rootGulpfile.match(/export const \{([\s\S]*?)\} = tasks;/);

    //  -----  el gulpfile raíz debe desestructurar el mapa de tareas  -----
    assert.ok(destructuring, 'no se encontró la desestructuración de tareas en gulpfile.js');

    /** - `nombres desestructurados por el gulpfile raíz` */
    const rootTaskNames = destructuring[1]
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);

    //  -----  el gulpfile raíz desestructura exactamente 40 nombres  -----
    assert.equal(rootTaskNames.length, 40);

    //  -----  la lista raíz incluye la tarea de vanilla  -----
    assert.ok(rootTaskNames.includes('copyFrameworkVanillaSpaCore'));

    /** - `mapa de tareas con config jquery` */
    const jqueryMap = loadTaskMap(t, 'jquery', undefined);

    //  -----  en jquery todos los nombres raíz son funciones menos vanilla core  -----
    for (const name of rootTaskNames) {

        //  -----  vanilla core no existe en el mapa de jquery  -----
        if (name === 'copyFrameworkVanillaSpaCore') {

            //  -----  la tarea ausente queda undefined  -----
            assert.equal(jqueryMap.types[name], undefined);
        }
        //  -----  el resto de nombres raíz deben ser funciones  -----
        else {

            //  -----  el nombre existe en el mapa de jquery  -----
            assert.equal(jqueryMap.types[name], 'function', name);
        }
    }
});

/*
    *  ---------------------------------------------------------------------------------  *
    *  -----  gulp-tasks.test.js  --  /packages/spa-build/test/gulp-tasks.test.js  -----  *
    *  --------------------------------------------------------------------------------- *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  comprobar y leer salidas de las tareas  -----
import { existsSync, readFileSync } from 'node:fs';

//  -----  rutas de disco  -----
import path from 'node:path';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  helpers de proyectos temporales  -----
import {
    createTempConfig,
    createTempProject,
    runGulp,
    writeGulpfile,
    writeMinimalProjectFiles,
    writeSpaConfig,
} from './helpers/spa-build-project.js';



/**
 * ----------------------------------------
 * -----  `setupProject(t, options)`  -----
 * ----------------------------------------
 * - Crea un proyecto temporal con fuentes mínimas, config y gulpfile.
 * @param {import('node:test').TestContext} t - Contexto del test.
 * @param {{ engine?: 'jquery' | 'vanilla', tasks: string[], siteBase?: string, prefix?: string }} options - Opciones del proyecto.
 * @return {string} - `Raíz del proyecto temporal`.
 */
const setupProject = (t, options) => {

    /** - `motor del spa.config.js temporal` */
    const engine = options.engine ?? 'vanilla';

    /** - `proyecto temporal creado` */
    const projectRoot = createTempProject(t, options.prefix ?? 'spa-build-gulp-');

    //  -----  escribir los fuentes mínimos del proyecto  -----
    writeMinimalProjectFiles(projectRoot, { siteBase: options.siteBase ?? '/demo' });

    //  -----  fijar el motor del config temporal si no es vanilla  -----
    if (engine !== 'vanilla')
        //  -----  reescribir el config con el motor pedido  -----
        writeSpaConfig(projectRoot, createTempConfig({ engine }));

    //  -----  escribir el gulpfile con las tareas a probar  -----
    writeGulpfile(projectRoot, options.tasks);

    //  -----  devolver la raíz del proyecto  -----
    return projectRoot;
};



/**
 * ------------------------------------------
 * -----  `assertGulpOk(run, context)`  -----
 * ------------------------------------------
 * - Afirma que una ejecución de gulp terminó sin error ni timeout.
 * @param {{ status: number | null, timedOut: boolean, output: string }} run - Resultado de gulp.
 * @param {string} context - Texto para el mensaje de error.
 * @return {void}
 */
const assertGulpOk = (run, context) => {

    //  -----  comprobar que gulp terminó con código 0  -----
    assert.equal(run.status, 0, `fallo de gulp en ${context}: ${run.output}`);

    //  -----  comprobar que gulp no agotó el deadline  -----
    assert.equal(run.timedOut, false, `gulp agotó el deadline en ${context}: ${run.output}`);
};



/**
 * ----------------------------------------------
 * -----  `projectPath(root, ...segments)`  -----
 * ----------------------------------------------
 * - Compone una ruta absoluta dentro del proyecto temporal.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {...string} segments - Segmentos relativos de la ruta.
 * @return {string} - `Ruta absoluta dentro del proyecto`.
 */
const projectPath = (projectRoot, ...segments) => path.join(projectRoot, ...segments);



/**
 * ------------------------------------------------------
 * -----  `assertBuildOutputs(root, engine, base)`  -----
 * ------------------------------------------------------
 * - Comprueba todas las salidas esperadas de un build completo.
 * @param {string} projectRoot - Raíz del proyecto temporal.
 * @param {'jquery' | 'vanilla'} engine - Motor construido.
 * @param {string} siteBase - Base pública usada en el build.
 * @return {void}
 */
const assertBuildOutputs = (projectRoot, engine, siteBase) => {

    /** - `motor contrario al construido` */
    const otherEngine = engine === 'jquery' ? 'vanilla' : 'jquery';

    /** - `marcador del shell del motor elegido` */
    const shellMarker = engine === 'jquery' ? 'JQUERY-SHELL-ONLY' : 'VANILLA-SHELL-ONLY';

    /** - `marcador del shell del motor descartado` */
    const otherShellMarker = engine === 'jquery' ? 'VANILLA-SHELL-ONLY' : 'JQUERY-SHELL-ONLY';

    /** - `html del shell en dist` */
    const distIndex = readFileSync(projectPath(projectRoot, 'dist', 'index.html'), 'utf8');

    //  -----  el shell queda filtrado al motor elegido  -----
    assert.ok(distIndex.includes(shellMarker));
    assert.ok(distIndex.includes(`${siteBase}/app/engines/${engine}/main.js`));
    assert.equal(distIndex.includes(otherShellMarker), false);
    assert.equal(distIndex.includes('@engine:'), false);
    assert.equal(distIndex.includes('%SITE_BASE%'), false);
    assert.equal(distIndex.includes('SHELL-COMMENT-TO-REMOVE'), false);

    /** - `htaccess de dist con la base sustituida` */
    const distHtaccess = readFileSync(projectPath(projectRoot, 'dist', '.htaccess'), 'utf8');

    //  -----  el htaccess lleva la base del entorno  -----
    assert.ok(distHtaccess.includes(`RewriteBase ${siteBase}/`));
    assert.equal(distHtaccess.includes('%SITE_BASE%'), false);

    /** - `site-base.js copiado y minificado en dist` */
    const distSiteBase = readFileSync(projectPath(projectRoot, 'dist', 'app', 'config', 'site-base.js'), 'utf8');

    //  -----  el site-base conserva su marcador tras el build  -----
    assert.ok(distSiteBase.includes('SITE_BASE_TEMP_MARKER'));

    /** - `entrada del motor elegido en dist` */
    const distEngine = readFileSync(projectPath(projectRoot, 'dist', 'app', 'engines', engine, 'main.js'), 'utf8');

    //  -----  el motor elegido se copia y el otro no  -----
    assert.ok(distEngine.includes(`${engine.toUpperCase()}_ENGINE_MARKER`));
    assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'engines', otherEngine)), false);

    /** - `html generado por shiki en dist` */
    const distShiki = readFileSync(projectPath(projectRoot, 'dist', 'app', 'markdown-shiki', 'pages', 'home', 'home-demo.html'), 'utf8');

    //  -----  el html de shiki llega al build con su marcador  -----
    assert.ok(distShiki.includes('DEMO-SHIKI-MARKER'));
    assert.ok(distShiki.includes('shiki dark-plus'));

    /** - `css global minificado en dist` */
    const distCss = readFileSync(projectPath(projectRoot, 'dist', 'app', 'css', 'globals.css'), 'utf8');

    //  -----  el css global está minificado y conserva la base  -----
    assert.ok(distCss.includes('.caja'));
    assert.ok(distCss.includes(`${siteBase}/img.png`));
    assert.equal(distCss.includes('SCSS-COMMENT-TO-REMOVE'), false);

    /** - `css de página en dist` */
    const distPageCss = readFileSync(projectPath(projectRoot, 'dist', 'app', 'css', 'pages', 'home.css'), 'utf8');

    //  -----  el css de página existe minificado  -----
    assert.ok(distPageCss.includes('.home'));
    assert.equal(distPageCss.includes('PAGE-SCSS-COMMENT-TO-REMOVE'), false);

    /** - `código fuente del script de página` */
    const sourceJs = readFileSync(projectPath(projectRoot, 'src', 'scripts', 'page.js'), 'utf8');

    /** - `javascript minificado en dist` */
    const distJs = readFileSync(projectPath(projectRoot, 'dist', 'app', 'js', 'page.js'), 'utf8');

    //  -----  el js de página se minifica sin comentarios  -----
    assert.ok(distJs.includes('PAGE_JS_MARKER'));
    assert.equal(distJs.includes('PAGE-JS-COMMENT-TO-REMOVE'), false);
    assert.ok(distJs.length < sourceJs.length);

    /** - `entrypoint del logger en dist` */
    const distLoggerEntry = readFileSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'dev-logger', 'index.js'), 'utf8');

    //  -----  el logger de dist es el no-op y borra los archivos de desarrollo  -----
    assert.ok(distLoggerEntry.includes('PROD_LOGGER_NOOP'));
    assert.equal(distLoggerEntry.includes('DEV_LOGGER_ENTRY'), false);
    assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'dev-logger', 'index.prod.js')), false);
    assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'dev-logger', 'levels.js')), false);
    assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'dev-logger', 'renderers.js')), false);

    //  -----  el puente global del logger se conserva  -----
    assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'dev-logger', 'global.js')), true);

    /** - `entrypoint del loading effect en dist` */
    const distLoading = readFileSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'spa-loading-effect', 'index.js'), 'utf8');

    //  -----  el loading effect se copia con su marcador  -----
    assert.ok(distLoading.includes('LOADING_EFFECT_MARKER'));

    //  -----  comprobar el framework según el motor  -----
    if (engine === 'jquery') {

        /** - `entrypoint de jquery-spa-core en dist` */
        const distJqueryCore = readFileSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'jquery-spa-core', 'index.js'), 'utf8');

        //  -----  jquery-spa-core se copia con su marcador  -----
        assert.ok(distJqueryCore.includes('JQUERY_CORE_MARKER'));

        /** - `vendor de jquery en dist` */
        const distJqueryVendor = readFileSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'jquery-spa-core', 'libs', 'jquery-module', 'jquery', 'jquery.module.min.js'), 'utf8');

        //  -----  el vendor de jquery se copia  -----
        assert.ok(distJqueryVendor.includes('JQUERY_VENDOR_MARKER'));

        /** - `widget de jquery-ui en dist` */
        const distJqueryUiWidget = readFileSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'jquery-spa-core', 'libs', 'jquery-module', 'jquery-ui', 'ui', 'widget.js'), 'utf8');

        //  -----  el widget de jquery-ui se copia  -----
        assert.ok(distJqueryUiWidget.includes('JQUERY_UI_WIDGET_MARKER'));

        //  -----  vanilla-spa-core no se copia en jquery  -----
        assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'vanilla-spa-core')), false);
    }
    
    //  -----  comprobar el framework vanilla  -----
    else {

        /** - `entrypoint de vanilla-spa-core en dist` */
        const distVanillaCore = readFileSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'vanilla-spa-core', 'index.js'), 'utf8');

        //  -----  vanilla-spa-core se copia con su marcador  -----
        assert.ok(distVanillaCore.includes('VANILLA_CORE_MARKER'));

        //  -----  jquery-spa-core y su vendor no se copian en vanilla  -----
        assert.equal(existsSync(projectPath(projectRoot, 'dist', 'app', 'framework', 'jquery-spa-core')), false);
    }

    /** - `servicio php minificado en dist` */
    const distService = readFileSync(projectPath(projectRoot, 'dist', 'app', 'services', 'service.php'), 'utf8');

    //  -----  el php se minifica sin comentarios  -----
    assert.ok(distService.includes('SERVICE-MARKER'));
    assert.equal(distService.includes('comentario temporal'), false);
};



test('A5: copyConfig escribe app/config/site-base.js idéntico al site-base del config', (t) => {

    /** - `proyecto temporal con la tarea copyConfig` */
    const projectRoot = setupProject(t, { tasks: ['copyConfig'] });

    //  -----  ejecutar copyConfig en subproceso  -----
    const run = runGulp(projectRoot, ['copyConfig'], { siteBase: '/demo' });
    assertGulpOk(run, 'copyConfig');

    /** - `contenido del site-base fuente` */
    const source = readFileSync(projectPath(projectRoot, 'packages', 'spa-server', 'src', 'site-base.js'), 'utf8');

    /** - `contenido del site-base copiado` */
    const copied = readFileSync(projectPath(projectRoot, 'app', 'config', 'site-base.js'), 'utf8');

    //  -----  la copia es idéntica al fuente  -----
    assert.equal(copied, source);
});



test('A5: copyRoutes copia src/routes a app/routes', (t) => {

    /** - `proyecto temporal con la tarea copyRoutes` */
    const projectRoot = setupProject(t, { tasks: ['copyRoutes'] });

    //  -----  ejecutar copyRoutes en subproceso  -----
    const run = runGulp(projectRoot, ['copyRoutes'], { siteBase: '/demo' });
    assertGulpOk(run, 'copyRoutes');

    /** - `ruta fuente de la ruta home` */
    const sourceRoute = readFileSync(projectPath(projectRoot, 'src', 'routes', 'route-home.js'), 'utf8');

    /** - `ruta copiada de la ruta home` */
    const copiedRoute = readFileSync(projectPath(projectRoot, 'app', 'routes', 'route-home.js'), 'utf8');

    //  -----  las rutas se copian completas  -----
    assert.equal(copiedRoute, sourceRoute);
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'routes', 'route-manifest.js')), true);
});



test('A5: copyEngine copia solo el motor elegido en el config', (t) => {

    /** - `proyecto temporal vanilla con copyEngine` */
    const projectRoot = setupProject(t, { tasks: ['copyEngine'] });

    //  -----  ejecutar copyEngine sin SPA_ENGINE  -----
    const run = runGulp(projectRoot, ['copyEngine'], { siteBase: '/demo' });
    assertGulpOk(run, 'copyEngine vanilla');

    /** - `motor copiado en app/engines/vanilla` */
    const copiedEngine = readFileSync(projectPath(projectRoot, 'app', 'engines', 'vanilla', 'main.js'), 'utf8');

    //  -----  solo se copia el motor vanilla  -----
    assert.ok(copiedEngine.includes('VANILLA_ENGINE_MARKER'));
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'engines', 'jquery')), false);
});



test('A5: copyEngine con SPA_ENGINE cambiado copia el otro motor', (t) => {

    /** - `proyecto temporal vanilla con copyEngine` */
    const projectRoot = setupProject(t, { tasks: ['copyEngine'] });

    //  -----  ejecutar copyEngine con SPA_ENGINE=jquery  -----
    const run = runGulp(projectRoot, ['copyEngine'], { siteBase: '/demo', engine: 'jquery' });
    assertGulpOk(run, 'copyEngine jquery');

    /** - `motor copiado en app/engines/jquery` */
    const copiedEngine = readFileSync(projectPath(projectRoot, 'app', 'engines', 'jquery', 'main.js'), 'utf8');

    //  -----  el entorno cambia el motor copiado  -----
    assert.ok(copiedEngine.includes('JQUERY_ENGINE_MARKER'));
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'engines', 'vanilla')), false);
});



test('A5: las tareas de framework copian vanilla, loading effect y dev-logger', (t) => {

    /** - `proyecto temporal vanilla con tareas de framework` */
    const projectRoot = setupProject(t, {
        tasks: [
            'copyFrameworkDevLogger',
            'copyFrameworkSpaLoadingEffect',
            'copyFrameworkVanillaSpaCore',
        ],
    });

    //  -----  ejecutar las tres tareas de framework  -----
    const run = runGulp(projectRoot, [
        'copyFrameworkDevLogger',
        'copyFrameworkSpaLoadingEffect',
        'copyFrameworkVanillaSpaCore',
    ], { siteBase: '/demo' });
    assertGulpOk(run, 'frameworks vanilla');

    //  -----  dev-logger se copia con todos sus archivos  -----
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'dev-logger', 'index.js'), 'utf8').includes('DEV_LOGGER_ENTRY'));
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'framework', 'dev-logger', 'levels.js')), true);
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'framework', 'dev-logger', 'renderers.js')), true);

    //  -----  loading effect y vanilla-spa-core se copian  -----
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'spa-loading-effect', 'index.js'), 'utf8').includes('LOADING_EFFECT_MARKER'));
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'vanilla-spa-core', 'index.js'), 'utf8').includes('VANILLA_CORE_MARKER'));

    //  -----  jquery-spa-core no se copia en vanilla  -----
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'framework', 'jquery-spa-core')), false);
});



test('A5: las tareas de vendor y framework copian jquery desde el spa.config.js temporal', (t) => {

    /** - `proyecto temporal jquery con tareas de framework y vendor` */
    const projectRoot = setupProject(t, {
        engine: 'jquery',
        tasks: [
            'copyFrameworkDevLogger',
            'copyFrameworkSpaLoadingEffect',
            'copyFrameworkJquerySpaCore',
            'copyVendorJQuery',
            'copyVendorJQueryUI',
        ],
    });

    //  -----  ejecutar las tareas de framework y vendor de jquery  -----
    const run = runGulp(projectRoot, [
        'copyFrameworkDevLogger',
        'copyFrameworkSpaLoadingEffect',
        'copyFrameworkJquerySpaCore',
        'copyVendorJQuery',
        'copyVendorJQueryUI',
    ], { siteBase: '/demo' });
    assertGulpOk(run, 'frameworks y vendor jquery');

    //  -----  jquery-spa-core se copia con sus plugins  -----
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'jquery-spa-core', 'index.js'), 'utf8').includes('JQUERY_CORE_MARKER'));
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'jquery-spa-core', 'plugins', 'plugin.js'), 'utf8').includes('JQUERY_CORE_PLUGIN_MARKER'));

    //  -----  el vendor de jquery se copia en el árbol del core  -----
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'jquery-spa-core', 'libs', 'jquery-module', 'jquery', 'jquery.module.min.js'), 'utf8').includes('JQUERY_VENDOR_MARKER'));

    //  -----  los widgets de jquery-ui se copian bajo ui  -----
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'jquery-spa-core', 'libs', 'jquery-module', 'jquery-ui', 'ui', 'widget.js'), 'utf8').includes('JQUERY_UI_WIDGET_MARKER'));
    assert.ok(readFileSync(projectPath(projectRoot, 'app', 'framework', 'jquery-spa-core', 'libs', 'jquery-module', 'jquery-ui', 'ui', 'version.js'), 'utf8').includes('JQUERY_UI_VERSION_MARKER'));

    //  -----  dev-logger y loading effect también se copian  -----
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'framework', 'dev-logger', 'index.js')), true);
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'framework', 'spa-loading-effect', 'index.js')), true);

    //  -----  vanilla-spa-core no se copia en jquery  -----
    assert.equal(existsSync(projectPath(projectRoot, 'app', 'framework', 'vanilla-spa-core')), false);
});



test('A6: minifyRootIndex y htaccessToDist filtran vanilla con SITE_BASE=/demo', (t) => {

    /** - `proyecto temporal vanilla con tareas de raíz` */
    const projectRoot = setupProject(t, {
        tasks: ['minifyRootIndex', 'htaccessToDist'],
    });

    //  -----  ejecutar minifyRootIndex y htaccessToDist  -----
    const run = runGulp(projectRoot, ['minifyRootIndex', 'htaccessToDist'], { siteBase: '/demo' });
    assertGulpOk(run, 'minifyRootIndex/htaccessToDist vanilla');

    /** - `html minificado de dist` */
    const distIndex = readFileSync(projectPath(projectRoot, 'dist', 'index.html'), 'utf8');

    //  -----  queda solo el bloque de vanilla con la base y minificado  -----
    assert.ok(distIndex.includes('VANILLA-SHELL-ONLY'));
    assert.ok(distIndex.includes('/demo/app/engines/vanilla/main.js'));
    assert.equal(distIndex.includes('JQUERY-SHELL-ONLY'), false);
    assert.equal(distIndex.includes('@engine:'), false);
    assert.equal(distIndex.includes('%SITE_BASE%'), false);
    assert.equal(distIndex.includes('SHELL-COMMENT-TO-REMOVE'), false);
    assert.equal(distIndex.trim().split('\n').length, 1);

    /** - `htaccess con la base sustituida` */
    const distHtaccess = readFileSync(projectPath(projectRoot, 'dist', '.htaccess'), 'utf8');

    //  -----  el htaccess lleva /demo en sus dos líneas  -----
    assert.ok(distHtaccess.includes('RewriteBase /demo/'));
    assert.ok(distHtaccess.includes('RewriteRule ^ /demo/index.html [L]'));
    assert.equal(distHtaccess.includes('%SITE_BASE%'), false);
});



test('A6: minifyRootIndex y htaccessToDist filtran jquery con SITE_BASE vacía', (t) => {

    /** - `proyecto temporal jquery con tareas de raíz` */
    const projectRoot = setupProject(t, {
        engine: 'jquery',
        tasks: ['minifyRootIndex', 'htaccessToDist'],
    });

    //  -----  ejecutar las tareas con la base vacía  -----
    const run = runGulp(projectRoot, ['minifyRootIndex', 'htaccessToDist'], { siteBase: '' });
    assertGulpOk(run, 'minifyRootIndex/htaccessToDist jquery');

    /** - `html minificado de dist` */
    const distIndex = readFileSync(projectPath(projectRoot, 'dist', 'index.html'), 'utf8');

    //  -----  queda solo jquery con la base vacía sustituida  -----
    assert.ok(distIndex.includes('JQUERY-SHELL-ONLY'));
    assert.ok(distIndex.includes('/app/engines/jquery/main.js'));
    assert.equal(distIndex.includes('VANILLA-SHELL-ONLY'), false);
    assert.equal(distIndex.includes('@engine:'), false);
    assert.equal(distIndex.includes('%SITE_BASE%'), false);

    /** - `htaccess con la base vacía sustituida` */
    const distHtaccess = readFileSync(projectPath(projectRoot, 'dist', '.htaccess'), 'utf8');

    //  -----  los marcadores quedan como raíz /  -----
    assert.ok(distHtaccess.includes('RewriteBase /'));
    assert.ok(distHtaccess.includes('RewriteRule ^ /index.html [L]'));
    assert.equal(distHtaccess.includes('%SITE_BASE%'), false);
});



test('A7: build completo en vanilla con SPA_ENGINE=vanilla y no-op del logger', (t) => {

    /** - `proyecto temporal vanilla para build` */
    const projectRoot = setupProject(t, {
        engine: 'vanilla',
        tasks: ['build'],
        prefix: 'spa-build-build-vanilla-',
    });

    //  -----  ejecutar build completo con SPA_ENGINE=vanilla  -----
    const run = runGulp(projectRoot, ['build'], { siteBase: '/demo', engine: 'vanilla' });
    assertGulpOk(run, 'build vanilla');

    //  -----  comprobar todas las salidas del build vanilla  -----
    assertBuildOutputs(projectRoot, 'vanilla', '/demo');
});



test('A7: build completo en jquery con SPA_ENGINE=jquery y no-op del logger', (t) => {

    /** - `proyecto temporal jquery para build` */
    const projectRoot = setupProject(t, {
        engine: 'jquery',
        tasks: ['build'],
        prefix: 'spa-build-build-jquery-',
    });

    //  -----  ejecutar build completo con SPA_ENGINE=jquery  -----
    const run = runGulp(projectRoot, ['build'], { siteBase: '/demo', engine: 'jquery' });
    assertGulpOk(run, 'build jquery');

    //  -----  comprobar todas las salidas del build jquery  -----
    assertBuildOutputs(projectRoot, 'jquery', '/demo');
});

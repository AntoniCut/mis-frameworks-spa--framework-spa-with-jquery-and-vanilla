/*
    *  -----------------------------------------------------------------------------------  *
    *  -----  build-paths.test.js  --  /packages/spa-build/test/build-paths.test.js  -----  *
    *  -----------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  runner de tests de node  -----
import test from 'node:test';

//  -----  tipos del config de spa-build  -----
/// <reference path="../types/spa-build-config.d.js" />

//  -----  constructor de rutas del pipeline  -----
import { buildPaths } from '../src/build-paths.js';



/**
 * ------------------------------
 * -----  `createConfig()`  -----
 * ------------------------------
 * - Crea un config mínimo y válido para buildPaths.
 * @param {Partial<import('../types/spa-build-config.d.js').SpaBuildConfig>} [overrides={}] - Campos que pisa el test.
 * @return {import('../types/spa-build-config.d.js').SpaBuildConfig} - `Config listo para buildPaths`.
 */
const createConfig = (overrides = {}) => ({

    engine: 'jquery',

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
        pngGlob: 'src/assets/img/**/*.png',
    },

    vendor: {
        jqueryModule: 'node_modules/jquery/dist-module/jquery.module.min.js',
        jqueryUiWidgets: [],
    },

    framework: {
        jquerySpaCore: 'packages/jquery-spa-core/src',
    },

    extraCopy: [],

    ...overrides,

});



/**
 * ----------------------------
 * -----  `withEngine()`  -----
 * ----------------------------
 * - Fija SPA_ENGINE durante un test y restaura el valor anterior.
 * @param {() => void} run - Cuerpo del test.
 * @return {void}
 */
const withEngine = (run) => {

    /** - `valor previo de SPA_ENGINE` */
    const previous = process.env.SPA_ENGINE;

    //  -----  fijar el motor jQuery  -----
    process.env.SPA_ENGINE = 'jquery';

    //  -----  ejecutar el test y restaurar el entorno  -----
    try {
        //  -----  correr el cuerpo del test  -----
        run();
    }
    finally {
        //  -----  restaurar el valor previo  -----
        if (previous === undefined)
            //  -----  borrar la variable si no existía  -----
            delete process.env.SPA_ENGINE;
        else
            //  -----  devolver el valor original  -----
            process.env.SPA_ENGINE = previous;
    }

};



test('buildPaths resuelve devLogger por defecto', () => {

    //  -----  construir las rutas con el config mínimo  -----
    withEngine(() => {

        /** - `rutas resueltas` */
        const paths = buildPaths(createConfig());

        //  -----  comprobar la raíz publicable  -----
        assert.equal(paths.devLogger.root, 'packages/dev-logger/src');

        //  -----  comprobar el destino en app  -----
        assert.equal(paths.devLogger.appDir, 'app/framework/dev-logger');

        //  -----  comprobar el glob de publicación  -----
        assert.equal(paths.devLogger.publish, 'packages/dev-logger/src/**/*');
    });
});



test('buildPaths respeta los overrides de devLogger', () => {

    //  -----  construir las rutas con overrides  -----
    withEngine(() => {

        /** - `rutas con overrides` */
        const paths = buildPaths(createConfig({
            framework: {
                jquerySpaCore: 'packages/jquery-spa-core/src',
                devLogger: 'custom/dev-logger/src',
                devLoggerApp: 'app/custom/dev-logger',
            },
        }));

        //  -----  comprobar la raíz custom  -----
        assert.equal(paths.devLogger.root, 'custom/dev-logger/src');

        //  -----  comprobar el destino custom  -----
        assert.equal(paths.devLogger.appDir, 'app/custom/dev-logger');

        //  -----  comprobar el glob custom  -----
        assert.equal(paths.devLogger.publish, 'custom/dev-logger/src/**/*');
    });
});



/**
 * -----------------------------------------
 * -----  `withEnvEngine(value, run)`  -----
 * -----------------------------------------
 * - Fija o borra SPA_ENGINE durante un test y restaura el valor anterior.
 * @param {string | undefined} value - Valor de SPA_ENGINE, o undefined para ausente.
 * @param {() => void} run - Cuerpo del test.
 * @return {void}
 */
const withEnvEngine = (value, run) => {

    /** - `valor previo de SPA_ENGINE` */
    const previous = process.env.SPA_ENGINE;

    //  -----  borrar la variable si el caso no la fija  -----
    if (value === undefined)
        //  -----  dejar SPA_ENGINE ausente  -----
        delete process.env.SPA_ENGINE;
    else
        //  -----  fijar el valor del caso  -----
        process.env.SPA_ENGINE = value;

    //  -----  ejecutar el test y restaurar el entorno  -----
    try {
        //  -----  correr el cuerpo del test  -----
        run();
    }
    //  -----  restaurar el valor previo aunque falle  -----
    finally {
        //  -----  borrar la variable si antes no existía  -----
        if (previous === undefined)
            //  -----  dejar el entorno como estaba  -----
            delete process.env.SPA_ENGINE;
        else
            //  -----  devolver el valor original  -----
            process.env.SPA_ENGINE = previous;
    }
};



test('A2: buildPaths resuelve el engine desde resolveConfiguredEngine', () => {

    //  -----  sin SPA_ENGINE manda el engine del config  -----
    withEnvEngine(undefined, () => {

        /** - `rutas con engine vanilla` */
        const paths = buildPaths(createConfig({ engine: 'vanilla' }));

        //  -----  el engine es vanilla con sus tres rutas  -----
        assert.deepEqual(paths.engine, {
            name: 'vanilla',
            root: 'src/engines/vanilla',
            appDir: 'app/engines/vanilla',
            publish: 'src/engines/vanilla/**/*',
        });
    });

    //  -----  SPA_ENGINE jquery pisa al config vanilla  -----
    withEnvEngine('jquery', () => {

        /** - `rutas con entorno jquery` */
        const paths = buildPaths(createConfig({ engine: 'vanilla' }));

        //  -----  el engine resuelto es jquery  -----
        assert.equal(paths.engine.name, 'jquery');
        assert.equal(paths.engine.root, 'src/engines/jquery');
        assert.equal(paths.engine.appDir, 'app/engines/jquery');
        assert.equal(paths.engine.publish, 'src/engines/jquery/**/*');
    });

    //  -----  SPA_ENGINE vanilla pisa al config jquery  -----
    withEnvEngine('vanilla', () => {

        /** - `rutas con entorno vanilla` */
        const paths = buildPaths(createConfig({ engine: 'jquery' }));

        //  -----  el engine resuelto es vanilla  -----
        assert.equal(paths.engine.name, 'vanilla');
    });
});



test('A2: buildPaths resuelve los defaults de framework', () => {

    //  -----  resolver rutas con el config mínimo  -----
    withEnvEngine('vanilla', () => {

        /** - `rutas con framework por defecto` */
        const paths = buildPaths(createConfig());

        //  -----  jquery-spa-core sale de packages por defecto  -----
        assert.deepEqual(paths.jquerySpaCore, {
            root: 'packages/jquery-spa-core/src',
            appDir: 'app/framework/jquery-spa-core',
            publish: 'packages/jquery-spa-core/src/**/*',
            libsDir: 'packages/jquery-spa-core/src/libs',
            libs: 'packages/jquery-spa-core/src/libs/**/*',
            pluginsDir: 'packages/jquery-spa-core/src/plugins',
            plugins: 'packages/jquery-spa-core/src/plugins/**/*',
            vendorJqueryDest: 'app/framework/jquery-spa-core/libs/jquery-module/jquery',
            vendorJqueryUiDest: 'app/framework/jquery-spa-core/libs/jquery-module/jquery-ui',
        });

        //  -----  vanilla-spa-core sale de packages por defecto  -----
        assert.deepEqual(paths.vanillaSpaCore, {
            root: 'packages/vanilla-spa-core/src',
            appDir: 'app/framework/vanilla-spa-core',
            publish: 'packages/vanilla-spa-core/src/**/*',
        });

        //  -----  spa-loading-effect sale de packages por defecto  -----
        assert.deepEqual(paths.spaLoadingEffect, {
            root: 'packages/spa-loading-effect/src',
            appDir: 'app/framework/spa-loading-effect',
            publish: 'packages/spa-loading-effect/src/**/*',
        });
    });
});



test('A2: buildPaths respeta los overrides de framework', () => {

    //  -----  resolver rutas con overrides de framework  -----
    withEnvEngine('vanilla', () => {

        /** - `rutas con todos los framework personalizados` */
        const paths = buildPaths(createConfig({
            framework: {
                jquerySpaCore: 'custom/jquery-spa-core/src',
                jquerySpaCoreApp: 'app/custom/jquery-spa-core',
                vanillaSpaCore: 'custom/vanilla-spa-core/src',
                vanillaSpaCoreApp: 'app/custom/vanilla-spa-core',
                spaLoadingEffect: 'custom/spa-loading-effect/src',
                spaLoadingEffectApp: 'app/custom/spa-loading-effect',
                devLogger: 'custom/dev-logger/src',
                devLoggerApp: 'app/custom/dev-logger',
            },
        }));

        //  -----  el core de jquery usa raíz y destino custom  -----
        assert.equal(paths.jquerySpaCore.root, 'custom/jquery-spa-core/src');
        assert.equal(paths.jquerySpaCore.appDir, 'app/custom/jquery-spa-core');
        assert.equal(paths.jquerySpaCore.publish, 'custom/jquery-spa-core/src/**/*');
        assert.equal(paths.jquerySpaCore.libsDir, 'custom/jquery-spa-core/src/libs');
        assert.equal(paths.jquerySpaCore.libs, 'custom/jquery-spa-core/src/libs/**/*');
        assert.equal(paths.jquerySpaCore.pluginsDir, 'custom/jquery-spa-core/src/plugins');
        assert.equal(paths.jquerySpaCore.plugins, 'custom/jquery-spa-core/src/plugins/**/*');
        assert.equal(paths.jquerySpaCore.vendorJqueryDest, 'app/custom/jquery-spa-core/libs/jquery-module/jquery');
        assert.equal(paths.jquerySpaCore.vendorJqueryUiDest, 'app/custom/jquery-spa-core/libs/jquery-module/jquery-ui');

        //  -----  vanilla, loading effect y devLogger usan sus overrides  -----
        assert.equal(paths.vanillaSpaCore.root, 'custom/vanilla-spa-core/src');
        assert.equal(paths.vanillaSpaCore.appDir, 'app/custom/vanilla-spa-core');
        assert.equal(paths.vanillaSpaCore.publish, 'custom/vanilla-spa-core/src/**/*');
        assert.equal(paths.spaLoadingEffect.root, 'custom/spa-loading-effect/src');
        assert.equal(paths.spaLoadingEffect.appDir, 'app/custom/spa-loading-effect');
        assert.equal(paths.spaLoadingEffect.publish, 'custom/spa-loading-effect/src/**/*');
        assert.equal(paths.devLogger.root, 'custom/dev-logger/src');
        assert.equal(paths.devLogger.appDir, 'app/custom/dev-logger');
        assert.equal(paths.devLogger.publish, 'custom/dev-logger/src/**/*');
    });
});



test('A2: buildPaths resuelve vendor y siteBase del config', () => {

    //  -----  resolver rutas con vendor y siteBase personalizados  -----
    withEnvEngine('vanilla', () => {

        /** - `widgets de jquery-ui declarados en el config` */
        const widgets = ['node_modules/jquery-ui/ui/widget.js', 'node_modules/jquery-ui/ui/version.js'];

        /** - `rutas con el vendor y siteBase del caso` */
        const paths = buildPaths(createConfig({
            siteBase: {
                packageFile: 'custom/spa-server/src/site-base.js',
                appConfigFile: 'app/config/site-base.js',
                srcReexportDir: 'src/config',
            },
            vendor: {
                jqueryModule: 'custom/jquery/dist-module/jquery.module.min.js',
                jqueryUiWidgets: widgets,
            },
        }));

        //  -----  el vendor sale del config y de node_modules  -----
        assert.deepEqual(paths.vendor, {
            jqueryDir: 'node_modules/jquery',
            jqueryDistModuleDir: 'custom/jquery/dist-module',
            jqueryDistModule: 'custom/jquery/dist-module/jquery.module.min.js',
            jqueryUIDir: 'node_modules/jquery-ui',
            jqueryUIUiDir: 'node_modules/jquery-ui/ui',
            jqueryUIUi: widgets,
        });

        //  -----  siteBase sale del config  -----
        assert.equal(paths.packages.spaServerSiteBaseFile, 'custom/spa-server/src/site-base.js');
        assert.equal(paths.packages.spaServerSiteBaseDir, 'custom/spa-server/src');
    });
});



test('A2: buildPaths deriva los globs de src y app desde dirs y config', () => {

    //  -----  resolver rutas con dirs y globs personalizados  -----
    withEnvEngine('vanilla', () => {

        /** - `glob de png del config` */
        const pngGlob = 'fuentes/assets/img/**/*.png';

        /** - `rutas derivadas de los dirs personalizados` */
        const paths = buildPaths(createConfig({
            dirs: {
                src: 'fuentes',
                app: 'salida',
                dist: 'publicado',
                markdownShiki: 'fuentes/markdown-shiki',
                routes: 'fuentes/rutas',
            },
            siteBase: {
                packageFile: 'packages/spa-server/src/site-base.js',
                appConfigFile: 'salida/config/site-base.js',
                srcReexportDir: 'fuentes/config',
            },
            convertImages: {
                pngGlob,
            },
        }));

        //  -----  las raíces salen de dirs  -----
        assert.equal(paths.srcRoot, 'fuentes');
        assert.equal(paths.appRoot, 'salida');
        assert.equal(paths.distRoot, 'publicado');

        //  -----  los globs de src salen de dirs y del config  -----
        assert.equal(paths.src.assets, 'fuentes/assets/**/*');
        assert.equal(paths.src.components, 'fuentes/components/**/*');
        assert.equal(paths.src.fonts, 'fuentes/fonts/**/*');
        assert.equal(paths.src.libs, 'fuentes/libs/**/*');
        assert.equal(paths.src.markdownShiki, 'fuentes/markdown-shiki/**/*');
        assert.equal(paths.src.pages, 'fuentes/pages/**/*');
        assert.equal(paths.src.pagesComponents, 'fuentes/pages-components/**/*');
        assert.equal(paths.src.pdfs, 'fuentes/pdfs/**/*');
        assert.equal(paths.src.plugins, 'fuentes/plugins/**/*');
        assert.equal(paths.src.routes, 'fuentes/routes/**/*');
        assert.equal(paths.src.services, 'fuentes/services/**/*.{php,js,json,sql,html}');
        assert.equal(paths.src.scripts, 'fuentes/scripts/**/*.js');
        assert.equal(paths.src.scriptsNoMap, '!fuentes/scripts/**/*.map');
        assert.equal(paths.src.scssGlobals, 'fuentes/scss/globals.scss');
        assert.equal(paths.src.scssPages, 'fuentes/scss/pages/**/*.scss');
        assert.equal(paths.src.scssAll, 'fuentes/scss/**/*.scss');
        assert.equal(paths.src.claseImagesPng, pngGlob);
        assert.equal(paths.src.config, 'fuentes/config/**/*');
        assert.equal(paths.src.configDir, 'fuentes/config');

        //  -----  los globs de app salen de dirs  -----
        assert.equal(paths.app.html, 'salida/**/*.html');
        assert.equal(paths.app.css, 'salida/**/*.css');
        assert.equal(paths.app.js, 'salida/**/*.js');
        assert.equal(paths.app.jsNoMap, '!salida/**/*.map');
        assert.equal(paths.app.php, 'salida/**/*.php');
    });
});

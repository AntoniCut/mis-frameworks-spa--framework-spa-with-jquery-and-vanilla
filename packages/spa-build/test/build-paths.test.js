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
 * ---------------------------------
 * -----  `createConfig()`  -----
 * ---------------------------------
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
 * --------------------------------
 * -----  `withEngine()`  -----
 * --------------------------------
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

/*
    *  ------------------------------------------------------------------------------------------  *
    *  -----  public-types.test.js  --  /packages/jquery-spa-core/test/public-types.test.js -----  *
    *  ------------------------------------------------------------------------------------------  *
*/



//  -----  aserciones de node  -----
import assert from 'node:assert/strict';

//  -----  ejecución del tsc del workspace  -----
import { spawnSync } from 'node:child_process';

//  -----  utilidades de archivos para el consumidor temporal  -----
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';

//  -----  comprobación de archivos eliminados  -----
import { existsSync } from 'node:fs';

//  -----  rutas y resolución de dependencias  -----
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

//  -----  runner de tests de node  -----
import test from 'node:test';



/** - `raíz del paquete cuando pnpm ejecuta sus tests` */
const packageRoot = process.cwd();

/** - `resolutor desde el manifiesto del paquete` */
const require = createRequire(join(packageRoot, 'package.json'));

/** - `binario de tsc del workspace` */
const tsc = require.resolve('typescript/bin/tsc');

/** - `carpeta instalada de @types/jquery` */
const jqueryTypes = dirname(require.resolve('@types/jquery/package.json'));



/** - `contrato público declarado y ausencia de archivos eliminados` */
test('S2/S3: contrato público y fuente única', async () => {

    /** - `manifiesto del paquete` */
    const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));

    /** - `entry público de tipos` */
    const entry = await readFile(join(packageRoot, 'types/jquery-spa-core-package.d.ts'), 'utf8');

    /** - `declaración del plugin SPA v6` */
    const plugin = await readFile(join(packageRoot, 'src/plugins/spa-with-method-load-from-jquery/jquery-spa-plugin.d.ts'), 'utf8');

    //  -----  la dependencia de tipos sale del catálogo del workspace  -----
    assert.equal(manifest.dependencies['@types/jquery'], 'catalog:');

    //  -----  el entry referencia @types/jquery y la declaración del plugin  -----
    assert.match(entry, /reference types="jquery"/);
    assert.match(entry, /reference path="\.\.\/src\/plugins\/spa-with-method-load-from-jquery\/jquery-spa-plugin\.d\.ts"/);

    //  -----  los tres tipos públicos se exportan como interfaces  -----
    for (const name of ['RouteManifestEntry', 'SpaPluginOptions', 'JquerySpaCoreStartOptions']) {
        //  -----  cada interfaz pública debe existir en el entry  -----
        assert.match(entry, new RegExp(`export interface ${name}`));
    }

    //  -----  start conserva su firma pública  -----
    assert.match(entry, /export function start\(options: JquerySpaCoreStartOptions\): void/);

    //  -----  el plugin declara la augmentación global de JQuery  -----
    assert.match(plugin, /declare global[\s\S]*interface JQuery[\s\S]*spaWithMethodLoadFromJQuery\(options: SpaPluginOptions\): JQuery/);

    //  -----  la declaración interna vieja de jQuery ya no existe  -----
    assert.equal(existsSync(join(packageRoot, 'src/libs/jquery/jquery-global.d.ts')), false);
});



/** - `consumidor temporal con @types/jquery explícito y anidado en el paquete` */
test('S1/S2/S6: consumidor con @types/jquery explícito y anidado', async (t) => {

    /** - `carpeta temporal de trabajo del consumidor` */
    const scratch = await mkdtemp(join(tmpdir(), 'jquery-spa-core-types-'));

    //  -----  borrar la carpeta temporal al terminar  -----
    t.after(() => rm(scratch, { recursive: true, force: true }));

    //  -----  probar las dos ubicaciones posibles de @types/jquery  -----
    for (const variant of ['explicit', 'nested']) {

        //  -----  cada variante es un subtest independiente  -----
        await t.test(variant, async () => {

            /** - `raíz del consumidor` */
            const root = join(scratch, variant);

            /** - `paquete instalado en el consumidor` */
            const installed = join(root, 'node_modules/@antonydevtech/jquery-spa-core');

            //  -----  crear la carpeta del paquete instalado  -----
            await mkdir(installed, { recursive: true });

            //  -----  copiar src y types como hace el tarball  -----
            await Promise.all(['src', 'types'].map((entry) => cp(join(packageRoot, entry), join(installed, entry), { recursive: true })));

            /** - `manifiesto del paquete con la dependencia resuelta del tarball` */
            const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));

            //  -----  simular el rango publicado en lugar de catalog:  -----
            manifest.dependencies['@types/jquery'] = '^4.0.0';

            //  -----  escribir el manifiesto del paquete instalado  -----
            await writeFile(join(installed, 'package.json'), JSON.stringify(manifest));

            /** - `ubicación de @types/jquery según la variante` */
            const typesParent = variant === 'explicit' ? join(root, 'node_modules/@types') : join(installed, 'node_modules/@types');

            //  -----  crear la carpeta de tipos del consumidor  -----
            await mkdir(typesParent, { recursive: true });

            //  -----  copiar @types/jquery del workspace  -----
            await cp(jqueryTypes, join(typesParent, 'jquery'), { recursive: true });

            //  -----  jsconfig del consumidor sin paths  -----
            await writeFile(join(root, 'jsconfig.json'), JSON.stringify({ compilerOptions: {
                target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', lib: ['ES2022', 'DOM'],
                allowJs: true, checkJs: true, strict: true, noImplicitAny: true, noEmit: true, skipLibCheck: false,
                types: [],
            }, include: ['consumer.js', 'consumer.ts'] }));

            //  -----  consumidor JavaScript con el uso del spike  -----
            await writeFile(join(root, 'consumer.js'), `
                    import { start } from '@antonydevtech/jquery-spa-core';
                    /** @typedef {import('@antonydevtech/jquery-spa-core').SpaPluginOptions} SpaPluginOptions */
                    /** @typedef {import('@antonydevtech/jquery-spa-core').RouteManifestEntry} RouteManifestEntry */
                    /** @type {RouteManifestEntry[]} */
                    const routeManifest = [{ id: 'home', path: '/', file: 'route-home' }];
                    /** @type {SpaPluginOptions} */
                    const options = { routeManifest, routeModulesBase: '/app/routes', base: '', draggable: false,
                        libLoader: async (name) => { void name; }, pathThemes: '/themes' };
                    $('#layout').spaWithMethodLoadFromJQuery(options).fadeIn();
                    jQuery('#layout').spaWithMethodLoadFromJQuery({});
                    $.fn.spaWithMethodLoadFromJQuery(options).fadeIn();
                    window.$('#layout').spaWithMethodLoadFromJQuery(options);
                    window.jQuery('#layout').spaWithMethodLoadFromJQuery(options);
                    window.__spaFirstRouteLoaded = true;
                    start({ initSpa: () => {} });
                    // @ts-expect-error draggable debe ser boolean
                    $('#layout').spaWithMethodLoadFromJQuery({ draggable: 'yes' });
                    // @ts-expect-error falta initSpa
                    start({});
                `);

            //  -----  consumidor TypeScript con imports de tipos  -----
            await writeFile(join(root, 'consumer.ts'), `
                    import { start, type SpaPluginOptions, type RouteManifestEntry } from '@antonydevtech/jquery-spa-core';
                    const entry: RouteManifestEntry = { id: 'home', path: '/', file: 'route-home' };
                    const options: SpaPluginOptions = { routeManifest: [entry] };
                    start({ initSpa: () => { $('#layout').spaWithMethodLoadFromJQuery(options).fadeIn(); } });
                `);

            /** - `resultado de compilar el consumidor` */
            const result = spawnSync(process.execPath, [tsc, '-p', join(root, 'jsconfig.json')], { cwd: root, encoding: 'utf8' });

            //  -----  el consumidor debe compilar sin errores  -----
            assert.equal(result.status, 0, result.stdout + result.stderr);
        });
    }
});

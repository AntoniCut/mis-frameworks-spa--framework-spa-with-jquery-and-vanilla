#!/usr/bin/env node

/*
    *  ----------------------------------------------------------------------  *
    *  -----  dev-server.js  --  packages/spa-server/src/dev-server.js  -----  *
    *  ---------------------------------------------------------------------- *
*/


//  -----  cargar las variables de entorno  -----
import 'dotenv/config';

//  -----  recarga del navegador  -----
import browserSync from 'browser-sync';

//  -----  servidor http  -----
import express from 'express';

//  -----  lanzar php-cgi  -----
import { spawn } from 'node:child_process';

//  -----  comprobar archivos en disco  -----
import fs from 'node:fs';

//  -----  unir rutas  -----
import path from 'node:path';

//  -----  convertir rutas absolutas a url para import dinámico  -----
import { pathToFileURL } from 'node:url';

//  -----  base pública del sitio, leída de SITE_BASE  -----
import { base } from './site-base.js';

//  -----  validación y filtrado del shell por motor (SPEC 07)  -----
import { resolveConfiguredEngine, resolveEngineShell } from './engine-shell.js';

//  -----  primer puerto libre a partir del de partida  -----
import { findAvailablePort } from './find-available-port.js';

//  -----  entrypoint opcional del API del proyecto  -----
import { loadProjectApiApp } from './project-api.js';

//  -----  logger de desarrollo del servidor  -----
import { createLogger } from '@antonydevtech/dev-logger';



/** - `logger del servidor de desarrollo` */
const log = createLogger({
    scope: 'spa-server/dev-server',
    version: '0.1.1',
});


/** - `prefijo URL que usa el base href del proyecto (SITE_BASE del .env)` */
const DEV_ROUTE_BASE = base;

/** - `puerto público de BrowserSync` */
const DEV_SERVER_PORT = Number(process.env.DEV_SERVER_PORT || 9876);

/** - `raíz del proyecto donde corre pnpm dev (process.cwd())` */
const PROJECT_ROOT = process.cwd();

/** - `entrada principal de la SPA` */
const SPA_ENTRY_FILE = path.join(PROJECT_ROOT, 'index.html');



/** 
 * -------------------------------------
 * -----  `BROWSER_SYNC_FILES []`  -----
 * -------------------------------------
 * - `archivos que disparan el live reload` 
 */
const BROWSER_SYNC_FILES = [
    'index.html',
    'app/**/*',
    '!app/**/*.map',
];


/**
 * --------------------------------
 * -----  `WATCH_OPTIONS {}`  -----
 * --------------------------------
 * - `Opciones de sondeo para el watch de BrowserSync`
 */
const WATCH_OPTIONS = {

    /** - `usar polling si CHOKIDAR_USEPOLLING es true` */
    usePolling: process.env.CHOKIDAR_USEPOLLING === 'true',

    /** - `intervalo de polling en milisegundos` */
    interval: Number(process.env.CHOKIDAR_INTERVAL || 250),

};


/** - `aplicación Express` */
const app = express();

/** - `instancia de BrowserSync` */
const bs = browserSync.create();

//  -----  ocultar la cabecera X-Powered-By  -----
app.disable('x-powered-by');



/**
 * --------------------------------------------
 * -----  `loadProjectEngine(projectRoot)`  -----
 * --------------------------------------------
 * - Lee spa.config.js y aplica SPA_ENGINE si tiene valor (default jQuery).
 * @param {string} projectRoot - Raíz del proyecto consumidor.
 * @return {Promise<'jquery' | 'vanilla'>} - `Motor válido`.
 */
const loadProjectEngine = async (projectRoot) => {

    /** - `url del config del proyecto` */
    const configModuleUrl = pathToFileURL(path.join(projectRoot, 'spa.config.js')).href;

    /** @type {{ default?: { engine?: unknown } }} - `módulo del config del proyecto` */
    const configModule = await import(configModuleUrl);

    //  -----  devolver el motor validado  -----
    return resolveConfiguredEngine(configModule.default?.engine);
};



/** - `motor efectivo al arrancar; cambiar SPA_ENGINE o engine exige reiniciar pnpm dev` */
const PROJECT_ENGINE = await loadProjectEngine(PROJECT_ROOT);



/**
 * ---------------------------------
 * -----  `sendSpaEntry(res)`  -----
 * ---------------------------------
 * - Responde con index.html filtrado por motor y con %SITE_BASE% resuelto.
 * @param {import('express').Response} res - Respuesta de Express.
 * @return {void}
 */
const sendSpaEntry = (res) => {

    /** - `contenido de index.html con el marcador sin resolver` */
    const template = fs.readFileSync(SPA_ENTRY_FILE, 'utf-8');

    /** - `contenido con solo el motor elegido` */
    const engineTemplate = resolveEngineShell(template, PROJECT_ENGINE);

    /** - `contenido de index.html con la base real` */
    const html = engineTemplate.replaceAll('%SITE_BASE%', base);

    //  -----  responder con el html ya resuelto  -----
    res.type('html').send(html);
};



/**
 * --------------------------------------------------
 * -----  `redirectRootToBase(req, res, next)`  -----
 * --------------------------------------------------
 * - Redirige la raíz del servidor a la base pública de la SPA.
 * @param {import('express').Request} req - Petición entrante.
 * @param {import('express').Response} res - Respuesta HTTP.
 * @param {import('express').NextFunction} next - Siguiente middleware.
 */
const redirectRootToBase = (req, res, next) => {

    //  -----  con SITE_BASE vacío, / ya es la entrada: no redirigir a sí misma  -----
    if (DEV_ROUTE_BASE === '') {

        //  -----  servir la entrada filtrada si piden index.html  -----
        if (req.path === '/index.html') {

            //  -----  responder con el shell del motor elegido  -----
            sendSpaEntry(res);

            //  -----  fin de la rama index.html  -----
            return;
        }

        //  -----  pasar al static y al fallback de la SPA  -----
        next();

        //  -----  fin de la rama raíz  -----
        return;
    }

    //  -----  si piden la raíz o index.html, ir a la base de la SPA  -----
    if (req.path === '/' || req.path === '/index.html' || req.path === `${DEV_ROUTE_BASE}/index.html`) {

        //  -----  redirigir a la base con barra final  -----
        res.redirect(302, `${DEV_ROUTE_BASE}/`);

        //  -----  no seguir con la cadena  -----
        return;
    }

    //  -----  si piden la base sin barra, añadirla  -----
    if (req.path === DEV_ROUTE_BASE) {

        //  -----  redirigir a la base con barra final  -----
        res.redirect(302, `${DEV_ROUTE_BASE}/`);

        //  -----  no seguir con la cadena  -----
        return;
    }

    //  -----  dejar pasar el resto de rutas  -----
    next();

};



/**
 * ------------------------------------------------
 * -----  `serveSpaFallback(req, res, next)`  -----
 * ------------------------------------------------
 * - Sirve index.html cuando la ruta interna de la SPA no es un archivo.
 * @param {import('express').Request} req - Petición entrante.
 * @param {import('express').Response} res - Respuesta HTTP.
 * @param {import('express').NextFunction} next - Siguiente middleware.
 */
const serveSpaFallback = (req, res, next) => {

    //  -----  si la ruta no es de la SPA, seguir  -----
    if (!req.path.startsWith(DEV_ROUTE_BASE)) {

        //  -----  pasar al siguiente middleware  -----
        next();

        //  -----  no servir el index  -----
        return;
    }

    /** - `ruta dentro de la SPA, sin la base` */
    const relativePath = req.path.slice(DEV_ROUTE_BASE.length).replace(/^\//, '');

    //  -----  si piden la base, servir el index  -----
    if (relativePath === '') {

        //  -----  responder con index.html y la base ya sustituida  -----
        sendSpaEntry(res);

        //  -----  no seguir  -----
        return;

    }

    /** - `archivo pedido, resuelto en el proyecto` */
    const requestedPath = path.join(PROJECT_ROOT, relativePath);

    /** - `si la ruta trae extensión de archivo` */
    const hasFileExtension = path.extname(relativePath) !== '';

    /** - `si ese archivo existe en disco` */
    const fileExists = fs.existsSync(requestedPath);

    //  -----  si no es un archivo y no existe, servir el index  -----
    if (!hasFileExtension && !fileExists) {

        //  -----  responder con index.html y la base ya sustituida  -----
        sendSpaEntry(res);

        //  -----  no seguir  -----
        return;
    }

    //  -----  dejar que el estático o el 404 resuelvan el resto  -----
    next();

};



/**
 * ---------------------------------------------------
 * -----  `makePhpHandler(rootDir, serverPort)`  -----
 * ---------------------------------------------------
 * - Ejecuta los .php con php-cgi y devuelve la respuesta CGI.
 * @param {string} rootDir - Directorio donde se resuelven los PHP.
 * @param {number} serverPort - Puerto que php-cgi ve como SERVER_PORT.
 * @return {import('express').RequestHandler} - Middleware de PHP.
 */
const makePhpHandler = (rootDir, serverPort) => {

    /**
     * @param {import('express').Request} req - Petición entrante.
     * @param {import('express').Response} res - Respuesta HTTP.
     * @param {import('express').NextFunction} next - Siguiente middleware.
     */
    const handlePhp = (req, res, next) => {

        //  -----  si no es un php, seguir  -----
        if (!req.path.endsWith('.php')) {

            //  -----  pasar al siguiente middleware  -----
            next();

            //  -----  no ejecutar php  -----
            return;
        }

        /** - `ruta del php dentro de la base, o desde la raíz` */
        const relativePath = req.path.startsWith(DEV_ROUTE_BASE)
            ? req.path.slice(DEV_ROUTE_BASE.length).replace(/^\//, '')
            : req.path.replace(/^\//, '');

        /** - `archivo php en disco` */
        const phpFile = path.join(rootDir, relativePath);

        //  -----  si el php no existe, seguir  -----
        if (!fs.existsSync(phpFile)) {

            //  -----  pasar al siguiente middleware  -----
            next();

            //  -----  no ejecutar php  -----
            return;
        }

        /** - `query string de la url original` */
        const queryString = req.originalUrl.includes('?')
            ? req.originalUrl.split('?')[1]
            : '';

        /**
         * -------------------------
         * -----  `cgiEnv {}`  -----
         * -------------------------
         * - `Variables CGI que recibe php-cgi`
         */
        const cgiEnv = {

            /** - `entorno del proceso` */
            ...process.env,

            /** - `estado interno que exige php-cgi` */
            REDIRECT_STATUS: '200',

            /** - `ruta absoluta del script` */
            SCRIPT_FILENAME: phpFile,

            /** - `ruta pública del script` */
            SCRIPT_NAME: req.path,

            /** - `método HTTP` */
            REQUEST_METHOD: req.method,

            /** - `parámetros de la query` */
            QUERY_STRING: queryString,

            /** - `tipo del cuerpo` */
            CONTENT_TYPE: req.headers['content-type'] ?? '',

            /** - `longitud del cuerpo` */
            CONTENT_LENGTH: req.headers['content-length'] ?? '0',

            /** - `nombre del servidor` */
            SERVER_NAME: 'localhost',

            /** - `puerto público` */
            SERVER_PORT: String(serverPort),

            /** - `protocolo HTTP` */
            SERVER_PROTOCOL: 'HTTP/1.1',

            /** - `interfaz CGI` */
            GATEWAY_INTERFACE: 'CGI/1.1',

            /** - `cabecera Host` */
            HTTP_HOST: req.headers['host'] ?? 'localhost',

            /** - `raíz de documentos` */
            DOCUMENT_ROOT: rootDir,

        };

        /** - `proceso php-cgi` */
        const php = spawn('php-cgi', [], { env: cgiEnv });

        /** - `salida estándar acumulada` */
        let stdout = Buffer.alloc(0);

        /** - `salida de error acumulada` */
        let stderr = '';

        //  -----  acumular la salida estándar de php  -----
        php.stdout.on('data', (
            /** @type {Buffer} - `trozo de la salida de php` */
            chunk
        ) => {

            //  -----  añadir el trozo al buffer  -----
            stdout = Buffer.concat([stdout, chunk]);

        });

        //  -----  acumular la salida de error de php  -----
        php.stderr.on('data', (
            /** @type {Buffer} - `trozo del error de php` */
            chunk
        ) => {

            //  -----  añadir el texto de error  -----
            stderr += chunk.toString();

        });

        //  -----  responder cuando php termina  -----
        php.on('close', () => {

            //  -----  si php escribió en stderr, mostrarlo  -----
            if (stderr)
                //  -----  escribir el error de php  -----
                log.error(`[php-cgi] ${stderr.trim()}`);

            /** - `posición del separador de cabeceras` */
            let sepIndex = stdout.indexOf('\r\n\r\n');

            /** - `longitud del separador CRLF` */
            let sepLen = 4;

            //  -----  si no hay CRLF, buscar dos saltos de línea  -----
            if (sepIndex === -1) {

                //  -----  usar el separador LF  -----
                sepIndex = stdout.indexOf('\n\n');

                //  -----  el separador LF ocupa dos caracteres  -----
                sepLen = 2;
            }

            //  -----  si no hay separador, la respuesta CGI no es válida  -----
            if (sepIndex === -1) {

                //  -----  responder 500  -----
                res.status(500).send('Error: PHP no devolvió una respuesta CGI válida.');

                //  -----  no enviar un cuerpo a medias  -----
                return;
            }

            /** - `cabeceras CGI en texto` */
            const headersRaw = stdout.subarray(0, sepIndex).toString();

            /** - `cuerpo de la respuesta` */
            const body = stdout.subarray(sepIndex + sepLen);

            //  -----  copiar cada cabecera que devolvió php  -----
            for (const line of headersRaw.split(/\r?\n/)) {

                /** - `posición de los dos puntos` */
                const colonIndex = line.indexOf(':');

                //  -----  si la línea no es una cabecera, saltarla  -----
                if (colonIndex === -1) {

                    //  -----  pasar a la siguiente línea  -----
                    continue;
                }

                /** - `nombre de la cabecera` */
                const name = line.slice(0, colonIndex).trim();

                /** - `valor de la cabecera` */
                const value = line.slice(colonIndex + 1).trim();

                //  -----  si php manda Status, usarlo como código HTTP  -----
                if (name.toLowerCase() === 'status') {

                    //  -----  fijar el código de estado  -----
                    res.status(parseInt(value, 10));
                }

                //  -----  el resto de cabeceras se copian tal cual  -----
                else
                    //  -----  copiar la cabecera  -----
                    res.setHeader(name, value);

            }

            //  -----  enviar el cuerpo  -----
            res.send(body);

        });

        //  -----  si php-cgi no arranca, responder 500  -----
        php.on('error', () => {

            //  -----  avisar de que falta php-cgi  -----
            res.status(500).send('Error interno: php-cgi no está disponible. Instálalo con: sudo apt install php-cgi');
        });

        //  -----  pasar el cuerpo de la petición a php  -----
        req.pipe(php.stdin);

    };

    //  -----  devolver el middleware  -----
    return handlePhp;

};



/** @type {number} - `puerto público real: el primero libre a partir de DEV_SERVER_PORT` */
let devServerPort;

//  -----  resolver el puerto público antes de registrar middlewares, porque php-cgi necesita el puerto real  -----
try {

    //  -----  buscar el primer puerto libre desde el de partida  -----
    devServerPort = await findAvailablePort(DEV_SERVER_PORT, { envName: 'DEV_SERVER_PORT' });

}

//  -----  si no hay puerto libre o el valor del .env no es válido, terminar  -----
catch (error) {

    //  -----  mostrar el mensaje del error  -----
    log.error(error instanceof Error ? error.message : error);

    //  -----  terminar con código de error  -----
    process.exit(1);
}

//  -----  avisar cuando el puerto cambia respecto al configurado  -----
if (devServerPort !== DEV_SERVER_PORT) {

    //  -----  mostrar el puerto ocupado y el puerto que se usa  -----
    log.warn(`El puerto ${DEV_SERVER_PORT} está ocupado. Se usa el ${devServerPort}.`);
}


/** - `fábrica de la app del API del proyecto, o null si no existe` */
const createProjectApiApp = await loadProjectApiApp(PROJECT_ROOT);

//  -----  avisar si el proyecto no expone API  -----
if (!createProjectApiApp)
    //  -----  informar que no se monta /api  -----
    log.info('API del proyecto no montada: no existe api/src/app.js.');



//  -----  redirigir la raíz a la base de la SPA  -----
app.use(redirectRootToBase);

//  -----  ejecutar los php con php-cgi  -----
app.use(makePhpHandler(PROJECT_ROOT, devServerPort));

//  -----  montar la API del proyecto si existe  -----
if (createProjectApiApp) {

    //  -----  montar la app del proyecto bajo /api  -----
    app.use(`${DEV_ROUTE_BASE}/api`, createProjectApiApp());

    //  -----  avisar la ruta de la API  -----
    log.success(`API del proyecto montada en ${DEV_ROUTE_BASE}/api.`);
}

//  -----  servir estáticos bajo la base, sin index automático  -----
app.use(DEV_ROUTE_BASE, express.static(PROJECT_ROOT, { index: false }));

//  -----  caer en index.html en las rutas internas  -----
app.use(serveSpaFallback);

//  -----  responder 404 al resto de rutas  -----
app.use((
    /** @type {import('express').Request} - `petición no resuelta` */
    req,
    /** @type {import('express').Response} - `respuesta 404` */
    res
) => {

    //  -----  informar del método y la url  -----
    res.status(404).send(`Cannot ${req.method} ${req.originalUrl}`);

});


/** 
 * ------------------------------
 * -----  `internalServer`  -----
 * ------------------------------
 * - `servidor Express interno, en un puerto libre`
 */
const internalServer = app.listen(0, '127.0.0.1', () => {

    /** - `dirección real del servidor interno` */
    const address = internalServer.address();

    //  -----  si la dirección no es un puerto, abortar  -----
    if (!address || typeof address === 'string')
        //  -----  no se puede montar el proxy  -----
        throw new Error('No se pudo resolver el puerto interno del servidor Express.');

    //  -----  mostrar la dirección interna  -----
    log.success(`Servidor de desarrollo Express escuchando en http://${address.address}:${address.port}\n`);

    //  -----  publicar el proxy y el live reload  -----
    bs.init({

        proxy: `http://127.0.0.1:${address.port}`,
        port: devServerPort,
        open: 'local',
        notify: false,
        ui: false,
        startPath: `${DEV_ROUTE_BASE}/`,
        files: BROWSER_SYNC_FILES,
        watchOptions: WATCH_OPTIONS,

    });

});



/**
 * --------------------------
 * -----  `shutdown()`  -----
 * --------------------------
 * - Cierra BrowserSync y el servidor Express.
 */
const shutdown = () => {

    //  -----  cerrar BrowserSync  -----
    bs.exit();

    //  -----  cerrar Express y terminar el proceso  -----
    internalServer.close(() => {

        //  -----  salir cuando el servidor ya cerró  -----
        process.exit(0);

    });

};


//  -----  cerrar al recibir SIGINT  -----
process.on('SIGINT', shutdown);

//  -----  cerrar al recibir SIGTERM  -----
process.on('SIGTERM', shutdown);

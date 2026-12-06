/*
    *  ---------------------------------------------------------------------------------------------  *
    *  -----  dev-logger-package.d.ts  --  /packages/dev-logger/types/dev-logger-package.d.ts  -----  *
    *  ---------------------------------------------------------------------------------------------  *
*/


//  -----  resolución de tipos para imports @antonydevtech/dev-logger en checkJs  -----


declare module '@antonydevtech/dev-logger' {

    /** - `nivel de salida del logger` */
    export type DevLoggerLevel = 'debug' | 'info' | 'success' | 'warn' | 'error' | 'silent';

    /** - `consola mínima que el logger necesita` */
    export interface DevLoggerConsole {

        /** - `salida base obligatoria` */
        log(...data: unknown[]): void;

        /** - `salida de depuración opcional` */
        debug?(...data: unknown[]): void;

        /** - `salida de aviso opcional` */
        warn?(...data: unknown[]): void;

        /** - `salida de error opcional` */
        error?(...data: unknown[]): void;
    }

    /** - `opciones de createLogger` */
    export interface DevLoggerOptions {

        /** - `alcance obligatorio y no vacío` */
        scope: string;

        /** - `versión mostrada en el banner` */
        version?: string;

        /** - `severidad mínima que se imprime` */
        level?: DevLoggerLevel;

        /** - `modo de color de la salida` */
        color?: boolean | 'auto';

        /** - `consola de salida` */
        console?: DevLoggerConsole;
    }

    /** - `logger de desarrollo` */
    export interface DevLogger {

        /** - `imprime el banner de arranque` */
        banner(message?: string): void;

        /** - `imprime un separador de sección` */
        section(title?: string): void;

        /** - `imprime detalle de depuración` */
        debug(...args: unknown[]): void;

        /** - `imprime información general` */
        info(...args: unknown[]): void;

        /** - `imprime una confirmación` */
        success(...args: unknown[]): void;

        /** - `imprime un aviso` */
        warn(...args: unknown[]): void;

        /** - `imprime un error` */
        error(...args: unknown[]): void;
    }

    /** - `crea un logger con alcance y nivel propios` */
    export function createLogger(options: DevLoggerOptions): DevLogger;
}

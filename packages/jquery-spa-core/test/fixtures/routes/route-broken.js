/*
    *  -------------------------------------------------------------------------------------------------  *
    *  -----  route-broken.js  --  /packages/jquery-spa-core/test/fixtures/routes/route-broken.js  -----  *
    *  -------------------------------------------------------------------------------------------------  *
*/


//  -----  contar los intentos de import del módulo roto  -----
globalThis.__brokenRouteImports = (globalThis.__brokenRouteImports ?? 0) + 1;



//  -----  lanzar durante la evaluación: el import() del plugin siempre falla  -----
throw new Error('fixture route-broken: el módulo lanza al importarse');

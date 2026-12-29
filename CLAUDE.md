# 8-02 rsc-city · CLAUDE.md

Al empezar, lee solo este archivo. El estado está en `ESTADO.md` y las tareas en `TAREAS.md`.

## Qué es

Mi versión de **RSC City** (https://github.com/ericrisco/rsc-city, licencia MIT, de Eric Risco): un edificio 3D en el navegador que enseña en directo mis sesiones de Claude Code (y Codex o Antigravity) leyendo `C:\Users\Josep\.claude\projects`. Lo he adaptado para que **cada zona del edificio sea un proyecto de `01 Proyectos`**, con su código y su nombre de la leyenda.

El `LICENSE` con el copyright de Eric Risco se queda siempre (lo pide la MIT).

## Dónde vive

- Código: `C:\Users\Josep\GitHub\8-02 rsc-city`, rama `josep` (la principal de mi fork). `origin` es mi fork, https://github.com/joseplopez1999-del/rsc-city: GitHub es el original y los cambios se suben con push. `upstream` es el repo de Eric Risco, de donde se traen sus versiones nuevas.
- En `01 Proyectos` solo hay un acceso directo, `8-02 rsc-city.lnk`.

## Cómo se arranca

La primera vez, o después de traer cambios del autor:

```
npm install
npm run build
```

Para usarlo (abre http://localhost:4317):

```
node "C:\Users\Josep\GitHub\8-02 rsc-city\server\index.mjs" --no-updates
```

`--port 4318` para otro puerto, `--no-open` para que no abra el navegador. Hay que reiniciarlo para que coja cambios del servidor.

## Cómo reparte las sesiones (`server/proyectos.mjs`)

1. Lee los proyectos de `Desktop\01 Proyectos` (carpetas y accesos directos con código «0-00 ») y sus clones en `GitHub\<código> …`. El nombre sale de la tabla de `0-00 LEYENDA.md`, sin las notas entre paréntesis que llevan espacios.
2. Una sesión cuya carpeta esté dentro de un proyecto (o de su clon, o de una subcarpeta) va a esa zona.
3. Carpetas viejas (`Desktop\Reunión con Alcalde`, `GitHub\42 escritor-erotico`, `Desktop\06 Universidad`): si colgaban del Escritorio, de 01 Proyectos, de GitHub o de la carpeta de usuario, se comparan por nombre (sin tildes, mayúsculas, signos ni el número de delante). Las que no se deducen solas van en `proyectos.json` («nombre de carpeta» → código; `""` = de ningún proyecto).
4. Las sesiones abiertas fuera de un proyecto (Escritorio, carpeta de usuario, scratch, temporales) caen en el proyecto de las rutas que leen y escriben (lo último y lo escrito pesa más). Si no tocan ninguno, van a la zona **Sin proyecto**, que solo sale si tiene agentes.
5. Solo salen los proyectos con actividad en los últimos 30 días. Sin límite de zonas (el original cortaba en 24).

Si `01 Proyectos` no existe, o se arranca con otra carpeta de registros (`RSC_CITY_CLAUDE_DIR`, las pruebas), todo funciona como el original. Variables para cambiar rutas: `RSC_CITY_PROJECTS_DIR`, `RSC_CITY_GITHUB_DIR`, `RSC_CITY_LEGEND`, `RSC_CITY_ALIASES`.

## Arreglos de Windows (el autor no lo prueba en Windows)

- `collect.mjs`, `projectRoot`: el bucle subía para siempre al llegar a `C:\`; las marcas `/.worktrees/`, `/.git/` no se encontraban con `\`.
- `copies.mjs`: las rutas `C:\…`, `C:/…` y `/c/…` (Git Bash) dentro de órdenes de terminal no se reconocían.
- `code.mjs`: `git ls-files` da `a/b` y Windows `a\b`, así que todo el código contaba como «ignorado por git».
- `index.mjs`, `api.mjs`: JSON, JS y CSS sin `charset=utf-8`; PowerShell 5.1 leía las tildes mal («ReuniÃ³n»).

## Pruebas

`npm test`. En Windows ya fallan unas 32 pruebas del original (saltos de línea CRLF, rutas POSIX, señales); compara siempre con el original antes de dar algo por roto. Dos de `copies` fallan solo porque la carpeta «8-02 rsc-city» lleva un espacio.

## Traer versiones nuevas del autor

```
git fetch upstream
git merge upstream/main
git push
```

Los cambios propios están casi todos en `server/proyectos.mjs` y en pocas líneas de `collect.mjs`, para que los conflictos sean pequeños.

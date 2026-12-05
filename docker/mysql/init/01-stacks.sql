-- base creada por MYSQL_DATABASE en el primer arranque del volumen
-- el cliente de docker lee el fichero como utf8mb4

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS stacks (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(64) NOT NULL,
    title VARCHAR(128) NOT NULL,
    path VARCHAR(255) NOT NULL,
    sort_order INT UNSIGNED NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_stacks_slug (slug),
    UNIQUE KEY uq_stacks_path (path)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO stacks (slug, title, path, sort_order) VALUES
    ('html', 'HTML5 — HyperText Markup Language', 'demos/frontend/html5', 1),
    ('css', 'CSS3 — Cascading Style Sheets', 'demos/frontend/css3', 2),
    ('javascript', 'JavaScript ES6+ — El Lenguaje de la Web', 'demos/frontend/javascript', 3),
    ('jquery', 'jQuery — The Write Less, Do More Library', 'demos/frontend/jquery', 4),
    ('jquery-ui', 'jQuery UI — Interactions, Widgets & Effects', 'demos/frontend/jquery-ui', 5),
    ('react', 'React — Biblioteca UI Declarativa', 'demos/frontend/react', 6),
    ('astro', 'Astro — Framework de Sitios Estáticos', 'demos/frontend/astro', 7),
    ('php', 'PHP — Validación en el servidor', 'demos/backend/php', 8),
    ('php-con-mysql', 'PHP con MySQL — Consultas de solo lectura', 'demos/backend/php-con-mysql', 9),
    ('node-express', 'Node con Express — CRUD REST en memoria', 'demos/backend/node-express', 10),
    ('node-mysql', 'Node con MySQL — Consultas de solo lectura', 'demos/backend/node-mysql', 11),
    ('jquery-spa-core', 'jQuery SPA Core — Motor SPA jQuery', 'engine/jquery-spa-core', 12),
    ('vanilla-spa-core', 'Vanilla SPA Core — Motor SPA sin jQuery', 'engine/vanilla-spa-core', 13)
AS seed
ON DUPLICATE KEY UPDATE
    title = seed.title,
    path = seed.path,
    sort_order = seed.sort_order;

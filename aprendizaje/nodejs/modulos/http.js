var http = require('http');  // Importa el módulo 'http' para crear un servidor HTTP.
var url = require('url');    // Importa el módulo 'url' para trabajar con URLs y manejar las cadenas de consulta (query strings).

http.createServer(function (req, res) {  // Crea un servidor HTTP que maneja las solicitudes (req) y respuestas (res).
    res.writeHead(200, { 'Content-Type': 'text/html' });  // Establece el encabezado de la respuesta con el código de estado 200 (OK) y el tipo de contenido como HTML.

    /* Usa el módulo 'url' para convertir la cadena de consulta (query string) en un objeto JavaScript: */
    var q = url.parse(req.url, true).query;  // Analiza la URL de la solicitud (req.url) y extrae los parámetros de la consulta en forma de objeto.

    /* Devuelve el año y el mes desde el objeto de consulta: */
    var txt = q.year + " " + q.month;  // Combina los valores 'year' y 'month' obtenidos de la cadena de consulta en un solo texto.

    res.end(txt);  // Envía la respuesta con el texto combinado (año y mes) y cierra la conexión.
}).listen(8080);  // El servidor escucha en el puerto 8080.

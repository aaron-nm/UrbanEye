var http = require('http');  // Importa el módulo 'http' para crear un servidor HTTP.
var dt = require('./myfirstmodule');  // Importa un módulo personalizado llamado 'myfirstmodule' (este archivo debe existir en el mismo directorio).

http.createServer(function (req, res) {  // Crea un servidor HTTP que maneja las solicitudes (req) y respuestas (res).
    res.writeHead(200, { 'Content-Type': 'text:html' });  // Establece el encabezado de la respuesta con el código de estado 200 (OK) y el tipo de contenido como HTML.

    // Escribe el contenido de la respuesta utilizando una función del módulo 'myfirstmodule' (dt.myDateTime()).
    res.write("The date and time are currently: " + dt.myDateTime());

    res.end();  // Finaliza la respuesta y cierra la conexión.

    // res.end('Hello World!');  // Esta línea está comentada, pero podría ser utilizada para enviar un mensaje simple de "Hello World!".
}).listen(8080);  // El servidor escucha en el puerto 8080.

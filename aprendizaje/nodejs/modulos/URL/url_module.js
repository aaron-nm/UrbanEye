var http = require('http'); // Cargar el módulo HTTP para crear el servidor.
var url = require('url'); // Cargar el módulo URL para analizar la URL de la solicitud.
var fs = require('fs'); // Cargar el módulo del sistema de archivos para interactuar con los archivos.

http.createServer(function (req, res) {
    var q = url.parse(req.url, true); // Analizar la URL de la solicitud.
    var filename = "." + q.pathname; // Construir el nombre del archivo usando la ruta de la URL.

    fs.readFile(filename, function (err, data) { // Leer el archivo especificado.
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/html' }); // Si ocurre un error (archivo no encontrado), responder con error 404.
            return res.end("404 Not Found"); // Responder con el mensaje "404 No Encontrado".
        }
        res.writeHead(200, { 'Content-Type': 'text/html' }); // Si el archivo se encuentra, responder con éxito (código 200).
        res.write(data); // Escribir el contenido del archivo en la respuesta.
        return res.end(); // Finalizar la respuesta.
    });
}).listen(8080); // El servidor escucha en el puerto 8080.

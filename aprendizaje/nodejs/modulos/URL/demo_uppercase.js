var http = require('http'); // Cargar el módulo HTTP para crear el servidor.
var uc = require('upper-case'); // Cargar el módulo "upper-case" para convertir texto a mayúsculas.

http.createServer(function (req, res) {
    res.writeHead(200, { 'Content-Type': 'text/html' }); // Establecer el encabezado de la respuesta como HTML.

    /*Usar nuestro módulo upper-case para convertir una cadena a mayúsculas:*/
    res.write(uc.upperCase("¡Hola Mundo!")); // Convertir el texto "¡Hola Mundo!" a mayúsculas y escribirlo en la respuesta.
    
    res.end(); // Terminar la respuesta.
}).listen(8080); // El servidor escucha en el puerto 8080.

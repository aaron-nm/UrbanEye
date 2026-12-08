var http = require('http'); // Cargar el módulo HTTP para crear el servidor.
var formidable = require('formidable'); // Cargar el módulo formidable para manejar la subida de archivos.
var fs = require('fs'); // Cargar el módulo del sistema de archivos para manejar la manipulación de archivos.

http.createServer(function (req, res) {
    // Si la URL es '/fileupload', procesamos la subida de archivo.
    if (req.url == '/fileupload') {
        var form = new formidable.IncomingForm(); // Crear un nuevo formulario para la subida de archivos.

        // Parsear la solicitud (req) para obtener los campos y archivos subidos.
        form.parse(req, function (err, fields, files) {
            // Definir la ruta antigua del archivo subido (temporal).
            var oldpath = files.filetoupload.filepath;
            // Definir la nueva ruta donde se moverá el archivo subido.
            var newpath = 'C:/Users/Your Name/' + files.filetoupload.originalFilename;

            // Mover el archivo desde la ruta temporal a la nueva ruta.
            fs.rename(oldpath, newpath, function (err) {
                if (err) throw err; // Si ocurre un error, lanzar una excepción.
                res.write('¡Archivo subido y movido!'); // Responder que el archivo fue subido y movido correctamente.
                res.end(); // Terminar la respuesta.
            });
        });
    } else {
        // Si la URL no es '/fileupload', mostrar un formulario HTML para la subida de archivos.
        res.writeHead(200, { 'Content-Type': 'text/html' }); // Establecer los encabezados de la respuesta como HTML.
        res.write('<form action="fileupload" method="post" enctype="multipart/form-data">');
        res.write('<input type="file" name="filetoupload"><br>'); // Crear un campo de entrada de archivo.
        res.write('<input type="submit">'); // Crear un botón de envío.
        res.write('</form>'); // Cerrar el formulario HTML.
        return res.end(); // Terminar la respuesta.
    }
}).listen(8080); // El servidor escucha en el puerto 8080.

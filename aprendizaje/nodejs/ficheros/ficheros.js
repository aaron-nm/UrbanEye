var http = require('http');
var fs = require('fs');

// Crear un servidor que responda con el contenido de un archivo
http.createServer(function (req, res) {
    // Abrir un archivo en el servidor y devolver su contenido:
    fs.readFile('demofile1.html', function (err, data) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.write(data);
        return res.end();
    });
}).listen(8080);

var fs = require('fs');

// Crear un archivo llamado mynewfile1.txt:
fs.appendFile('mynewfile1.txt', '¡Hola contenido!', function (err) {
    if (err) throw err;
    console.log('¡Guardado!');
});

var fs = require('fs');
// Crear un archivo vacío llamado mynewfile2.txt:
fs.open('mynewfile2.txt', 'w', function (err, file) {
    if (err) throw err;
    console.log('¡Guardado!');
});

var fs = require('fs');

// Crear un archivo llamado mynewfile3.txt:
fs.writeFile('mynewfile3.txt', '¡Hola contenido!', function (err) {
    if (err) throw err;
    console.log('¡Guardado!');
});

var fs = require('fs');

// Eliminar el archivo mynewfile2.txt:
fs.unlink('mynewfile2.txt', function (err) {
    if (err) throw err;
    console.log('¡Archivo eliminado!');
});

var fs = require('fs');

// Renombrar el archivo "mynewfile1.txt" a "myrenamedfile.txt":
fs.rename('mynewfile1.txt', 'myrenamedfile.txt', function (err) {
    if (err) throw err;
    console.log('¡Archivo renombrado!');
});

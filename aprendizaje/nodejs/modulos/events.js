var events = require('events'); // Se importa el módulo 'events' para trabajar con eventos en Node.js.
var eventEmitter = new events.EventEmitter(); // Se crea una nueva instancia de EventEmitter para manejar eventos personalizados.


// Crear un manejador de eventos:
var myEventHandler = function () {
  console.log('I hear a scream!'); // Esta función se ejecutará cuando se dispare el evento 'scream'.
}

// Asignar el manejador de eventos a un evento:
eventEmitter.on('scream', myEventHandler); // Se asocia el evento 'scream' con la función myEventHandler.

// Disparar el evento 'scream':
eventEmitter.emit('scream'); // Se emite el evento 'scream', lo que provoca la ejecución de myEventHandler.

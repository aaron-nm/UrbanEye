import { getConnection } from "./connectionMongoDB.js"; // Importa la función getConnection desde otro archivo para establecer la conexión a MongoDB

const getLanguages = async () => { // Definimos una función asíncrona llamada getLanguages
    try {
        // Creamos la conexión a la base de datos
        const database = await getConnection(); // Llamamos a la función getConnection que nos proporciona el cliente de MongoDB

        // Realizamos una consulta (find) para obtener todos los lenguajes en la colección "languages"
        const languages = await database.collection("languages").find().toArray(); // Convierte el cursor de la consulta en un array

        // Mostramos los lenguajes obtenidos en formato tabla en la consola
        console.table(languages); // Muestra los lenguajes de manera estructurada como una tabla

        console.log("languages listed"); // Mensaje indicando que los lenguajes han sido listados exitosamente
    } catch (error) {
        // Si ocurre un error, lo capturamos y lo mostramos en la consola
        console.error(error);
    }
};

// Llamamos a la función getLanguages para ejecutar el código
getLanguages();

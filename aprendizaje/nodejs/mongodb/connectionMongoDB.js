import { MongoClient } from "mongodb"; // Importa el MongoClient para interactuar con MongoDB

// Función asíncrona que establece una conexión con la base de datos MongoDB
const getConnection = async () => {
    try {
        // URL de conexión a MongoDB (en este caso está usando localhost en el puerto 27017)
        const mongoUrl = "mongodb://localhost:27017/test";

        // Se realiza la conexión a MongoDB y se obtiene el cliente de la base de datos
        const client = await MongoClient.connect(mongoUrl);

        // Retorna la base de datos a la que se conecta (en este caso, la base de datos "test")
        return client.db();
    } catch (error) {
        // En caso de error, lo imprime en la consola
        console.error(error);
    }
}

// Se exporta la función para que pueda ser utilizada en otros archivos
export { getConnection };

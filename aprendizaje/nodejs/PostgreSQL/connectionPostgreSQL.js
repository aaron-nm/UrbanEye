import pg from "pg";  // Importamos el módulo `pg`, que es el cliente para interactuar con bases de datos PostgreSQL desde Node.js.

export const pool = new pg.Pool({
    host: "localhost",   // Especificamos la dirección del servidor de la base de datos (en este caso, el servidor está en la misma máquina).
    port: 5432,          // Puerto en el que PostgreSQL está escuchando (el puerto por defecto es 5432).
    database: "demo",    // Nombre de la base de datos a la que nos conectamos (en este caso, "demo").
    user: "postgres",    // El nombre de usuario para la autenticación con la base de datos.
    password: process.env.PGPASSWORD // La contraseña (variable de entorno PGPASSWORD) para la autenticación con la base de datos.
});

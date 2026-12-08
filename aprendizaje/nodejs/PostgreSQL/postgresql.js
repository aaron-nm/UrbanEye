// Importamos el pool de conexiones desde el archivo connectionPostgreSQL.js
import { pool } from "./connectionPostgreSQL.js";

// Función que obtiene todos los empleados de la base de datos
const getEmployees = async () => {
    try {
        // Realizamos una consulta SELECT para obtener los campos id, name, salary, dept_id de la tabla 'employee'
        const result = await pool.query("SELECT id, name, salary, dept_id FROM employee");

        // Imprime los resultados de la consulta en formato tabla para mejor visualización
        console.table(result.rows);

        // Mensaje indicando que los empleados fueron listados
        console.log("Employees listed");
    } catch (error) {
        // Si ocurre un error, lo mostramos en consola
        console.error(error);
    }
}

// Función que inserta un nuevo empleado en la base de datos
const insertEmployees = async () => {
    try {
        // Realizamos una consulta INSERT para añadir un nuevo empleado a la tabla 'employee'
        // Usamos parámetros ($1, $2, $3, $4) para evitar inyecciones SQL y hacer la consulta más segura
        const result = await pool.query("INSERT INTO employee (id, name, salary, dept_id) VALUES ($1, $2, $3, $4);", [27, "Jonathan", 11000, "P1"]);

        // Imprimimos el resultado de la inserción (información sobre la consulta ejecutada)
        console.log(result);

        // Mensaje indicando que el/los empleados fueron añadidos correctamente
        console.log("Employee/s added");
    } catch (error) {
        // Si ocurre un error durante la inserción, lo mostramos en consola
        console.error(error);
    }
}

// Llamamos a las funciones para insertar y luego listar los empleados
insertEmployees(); // Inserta un nuevo empleado
getEmployees();    // Lista todos los empleados

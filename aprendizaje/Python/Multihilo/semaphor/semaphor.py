import threading
import time

# Creamos un semáforo que permite acceso a un solo hilo a la vez.
# Es similar a un Lock, pero más flexible si se quiere permitir más de un hilo.
file_semaphore = threading.Semaphore(1)

def escribir_con_semaforo(nombre_hilo, mensaje):
    """
    Función que simula la escritura de un hilo en un archivo, usando un semáforo
    para asegurar que solo un hilo pueda escribir a la vez.

    Args:
        nombre_hilo (str): Nombre identificador del hilo.
        mensaje (str): Mensaje que el hilo va a escribir en el archivo.
    """
    for i in range(5):  # Cada hilo intentará escribir 5 veces
        print(f"{nombre_hilo} esperando acceso...")

        # Bloque que asegura exclusión mutua gracias al semáforo
        with file_semaphore:
            print(f"{nombre_hilo} está escribiendo.")
            with open("semaphor.txt", "a") as f:
                f.write(f"{nombre_hilo}: {mensaje} ({i + 1})\n")
                time.sleep(1)  # Simula el tiempo que toma escribir
            print(f"{nombre_hilo} terminó de escribir.")

        time.sleep(1)  # Espera antes de intentar escribir de nuevo

# 🧵 Se crean dos hilos que compiten por el acceso al recurso compartido (el archivo)
h1 = threading.Thread(target=escribir_con_semaforo, args=("Escritor A", "Soy el escritor A"))
h2 = threading.Thread(target=escribir_con_semaforo, args=("Escritor B", "Soy el escritor B"))

# Se inician ambos hilos
h1.start()
h2.start()

# Se espera a que ambos hilos terminen su ejecución
h1.join()
h2.join()

# Mensaje final indicando que toda la escritura ha terminado
print("Escritura terminada.")

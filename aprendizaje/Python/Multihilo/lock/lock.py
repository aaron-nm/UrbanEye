import threading
import time

# 🔒 Se crea un lock para controlar el acceso al archivo compartido
file_lock = threading.Lock()

def escribir_fichero(nombre_hilo, mensaje):
    """
    Función que permite a un hilo escribir en un archivo usando un Lock
    para evitar conflictos por acceso simultáneo.

    Args:
        nombre_hilo (str): Identificador del hilo (para los mensajes).
        mensaje (str): Mensaje que se escribirá en el archivo.
    """
    for i in range(5):  # Cada hilo intenta escribir 5 veces
        print(f"{nombre_hilo} esperando para escribir...")

        # 🔐 Adquiere el lock antes de escribir
        with file_lock:
            print(f"{nombre_hilo} está escribiendo en el archivo.")
            with open("lock.txt", "a") as f:
                f.write(f"{nombre_hilo} escribe: {mensaje} ({i + 1})\n")
                time.sleep(1)  # Simula el tiempo de escritura
            print(f"{nombre_hilo} ha terminado de escribir.")

        # Espera antes de volver a intentar escribir
        time.sleep(1)

# 🧵 Se crean dos hilos que escribirán en el mismo archivo
hilo1 = threading.Thread(target=escribir_fichero, args=("Escritor 1", "Hola desde el hilo 1"))
hilo2 = threading.Thread(target=escribir_fichero, args=("Escritor 2", "Saludos desde el hilo 2"))

# 🟢 Se inician los hilos
hilo1.start()
hilo2.start()

# 🛑 Se espera a que ambos hilos terminen su ejecución
hilo1.join()
hilo2.join()

# ✅ Confirmación final
print("Escritura completada.")

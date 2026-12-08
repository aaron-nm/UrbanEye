import threading
import time

# 🔁 Creamos una condición para coordinar los hilos y una lista con una variable de turno.
# Usamos lista para que sea mutable y compartida entre los hilos.
condicion = threading.Condition()
turno = [0]  # 0 indica el turno del hilo1, 1 indica el turno del hilo2

def escribir_turnado(nombre_hilo, mensaje, mi_turno):
    """
    Función que permite a un hilo escribir en un archivo solo cuando sea su turno,
    coordinado con otro hilo mediante una condición.

    Args:
        nombre_hilo (str): Nombre del hilo que se usa para mostrar en consola y en el archivo.
        mensaje (str): Mensaje a escribir en el archivo.
        mi_turno (int): Número que identifica el turno de este hilo (0 o 1).
    """
    for i in range(5):  # Cada hilo escribe 5 veces
        with condicion:
            # Esperamos hasta que sea nuestro turno
            while turno[0] != mi_turno:
                condicion.wait()

            # 🔓 Es nuestro turno, accedemos al recurso compartido
            print(f"{nombre_hilo} está escribiendo.")
            with open("condition.txt", "a") as f:
                f.write(f"{nombre_hilo}: {mensaje} ({i + 1})\n")
                time.sleep(1)
            print(f"{nombre_hilo} terminó de escribir.")

            # 🔁 Cambiamos el turno y notificamos al otro hilo
            turno[0] = 1 - mi_turno  # Alterna entre 0 y 1
            condicion.notify_all()

        # ⏳ Simula tiempo de espera antes del siguiente intento
        time.sleep(1)

# 🧵 Creamos dos hilos, cada uno con un turno específico
hilo1 = threading.Thread(target=escribir_turnado, args=("Hilo 1", "Hola desde el hilo 1", 0))
hilo2 = threading.Thread(target=escribir_turnado, args=("Hilo 2", "Hola desde el hilo 2", 1))

# 🚀 Iniciamos los hilos
hilo1.start()
hilo2.start()

# 🛑 Esperamos a que ambos hilos terminen
hilo1.join()
hilo2.join()

# ✅ Mensaje final
print("Escritura terminada.")

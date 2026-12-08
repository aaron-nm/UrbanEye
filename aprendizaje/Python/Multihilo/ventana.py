import threading  # 🧵 Para trabajar con hilos
import time       # ⏱️ Para simular una tarea lenta
from tkinter import *  # 🖼️ Para la interfaz gráfica

def tarea_larga():
    """
    Simula una tarea larga que tarda 5 segundos en completarse.
    Se ejecuta en segundo plano.
    """
    time.sleep(5)
    print("¡Tarea completada!")  # Mensaje en la consola

def iniciar_tarea():
    """
    Inicia un hilo para ejecutar la tarea larga sin bloquear la interfaz.
    """
    threading.Thread(target=tarea_larga).start()

# 🪟 Crear la ventana principal UNA SOLA VEZ
ventana = Tk()
ventana.title("App Multihilo")  # (Opcional) Título de la ventana

# ➕ Botón que lanza la tarea larga al hacer clic
Button(ventana, text="Iniciar tarea", command=iniciar_tarea).pack(pady=20)

# 🔁 Iniciar el bucle principal de la interfaz
ventana.mainloop()

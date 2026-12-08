# Importamos las bibliotecas necesarias
import matplotlib.pyplot as plt  # Para crear gráficos
import numpy as np  # Para manejar datos numéricos y crear arrays

# Datos para el gráfico
x = [1, 2, 3, 4, 5]  # Valores para el eje X
y = [2, 4, 6, 8, 10]  # Valores correspondientes para el eje Y

# Crear un gráfico de línea
plt.plot(x, y)

# Añadir título y etiquetas a los ejes
plt.title("Gráfico de ejemplo")  # Título del gráfico
plt.xlabel("Eje X")  # Etiqueta del eje X
plt.ylabel("Eje Y")  # Etiqueta del eje Y

# Mostrar el gráfico
plt.show()

# Ahora, vamos a crear un gráfico con varias líneas y personalizarlo

# Datos para varias líneas
y1 = np.array([3, 8, 1, 10])  # Valores para la primera línea
y2 = np.array([6, 2, 7, 11])  # Valores para la segunda línea

# Crear dos líneas en el gráfico
plt.plot(y1)  # Línea 1
plt.plot(y2)  # Línea 2

# Configuración de fuentes y colores para el título y etiquetas
font1 = {'family': 'serif', 'color': 'blue', 'size': 20}  # Fuente para el título
font2 = {'family': 'serif', 'color': 'darkred', 'size': 15}  # Fuente para etiquetas

# Añadir título con fuente personalizada y alineado a la izquierda
plt.title("Sports Watch Data", fontdict=font1, loc='left')

# Añadir etiquetas con fuente personalizada
plt.xlabel("Average Pulse", fontdict=font2)
plt.ylabel("Calorie Burnage", fontdict=font2)

# Añadir cuadrícula al gráfico
plt.grid()  # Muestra la cuadrícula

# Opciones adicionales para la cuadrícula
plt.grid(axis='y')  # Mostrar solo la cuadrícula en el eje Y
plt.grid(axis='x')  # Mostrar solo la cuadrícula en el eje X
plt.grid(color='green', linestyle='--', linewidth=0.5)  # Configurar color, estilo y grosor de la cuadrícula

# Mostrar el gráfico con múltiples líneas y cuadrícula
plt.show()

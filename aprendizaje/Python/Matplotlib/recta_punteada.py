# Importamos las bibliotecas necesarias
import matplotlib.pyplot as plt  # Para crear gráficos
import numpy as np  # Para manejar datos numéricos

# Datos para el gráfico
ypoints = np.array([3, 8, 1, 10])  # Conjunto de puntos para graficar

# Crear un gráfico de línea con puntos personalizados
# 'o' marca los puntos con círculos, ':r' crea una línea punteada de color rojo
plt.plot(ypoints, 'o:r')

plt.show()

# Personalización adicional de los puntos:
# Ahora añadimos los parámetros de personalización de los puntos
plt.plot(ypoints,
         marker='o',          # Forma del marcador (círculo)
         ms=15,               # Tamaño de los puntos (aumentamos el tamaño a 15)
         mec='r',             # Color del borde de los puntos (rojo)
         mfc='yellow',        # Color de relleno de los puntos (amarillo)
         mew=2,               # Grosor del borde de los puntos (grosor de 2)
         linestyle='--',      # Línea punteada
         color='b')           # Color de la línea (azul)

# Mostrar el gráfico generado
plt.show()

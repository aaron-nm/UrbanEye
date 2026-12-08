# Importamos las bibliotecas necesarias
import matplotlib.pyplot as plt  # Para crear gráficos
import pandas as pd  # Aunque no se usa aquí, es común usar pandas para gestionar datos

# Datos para el gráfico
x = [1, 2, 3, 4, 5]  # Valores del eje X
y = [1, 8, 27, 64, 125]  # Valores del eje Y, que corresponden a x^3

# Crear un gráfico de línea
plt.plot(x, y)

# Añadir título y etiquetas a los ejes
plt.title("Gráfico de ejemplo")  # Título del gráfico
plt.xlabel("Eje X")  # Etiqueta del eje X
plt.ylabel("Eje Y")  # Etiqueta del eje Y

# Mostrar el gráfico generado
plt.show()

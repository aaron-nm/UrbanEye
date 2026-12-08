# Importamos las bibliotecas necesarias
import matplotlib.pyplot as plt  # Para crear gráficos
import numpy as np  # Para manejar datos numéricos y generar distribuciones

# Generamos 250 datos de una distribución normal (media = 170, desviación estándar = 10)
x = np.random.normal(170, 10, 250)

# Crear un histograma con los datos generados
plt.hist(x, color='coral')  # El histograma será de color 'coral'

# Mostrar el gráfico
plt.show()

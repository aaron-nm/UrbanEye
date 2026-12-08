# Importamos las bibliotecas necesarias
import matplotlib.pyplot as plt  # Para crear gráficos
import numpy as np  # Para generar arrays de datos

# Primer conjunto de subgráficos (1 fila, 2 columnas)

# Datos para el primer gráfico (ventas)
x = np.array([0, 1, 2, 3])
y = np.array([3, 8, 1, 10])

# Crear el primer subgráfico, en la posición (1, 2, 1): 1 fila, 2 columnas, primer gráfico
plt.subplot(1, 2, 1)
plt.plot(x, y)
plt.title("SALES")  # Título del primer gráfico

# Datos para el segundo gráfico (ingresos)
x = np.array([0, 1, 2, 3])
y = np.array([10, 20, 30, 40])

# Crear el segundo subgráfico, en la posición (1, 2, 2): 1 fila, 2 columnas, segundo gráfico
plt.subplot(1, 2, 2)
plt.plot(x, y)
plt.title("INCOME")  # Título del segundo gráfico

# Título general para ambos subgráficos
plt.suptitle("MY SHOP")  # Título principal que cubre ambos subgráficos

# Mostrar los gráficos
plt.show()

# Segundo conjunto de subgráficos (2 filas, 3 columnas)

# Datos para el primer gráfico (ventas)
x = np.array([0, 1, 2, 3])
y = np.array([3, 8, 1, 10])

# Crear el primer subgráfico, en la posición (2, 3, 1): 2 filas, 3 columnas, primer gráfico
plt.subplot(2, 3, 1)
plt.plot(x, y)

# Datos para el segundo gráfico (ingresos)
x = np.array([0, 1, 2, 3])
y = np.array([10, 20, 30, 40])

# Crear el segundo subgráfico, en la posición (2, 3, 2): 2 filas, 3 columnas, segundo gráfico
plt.subplot(2, 3, 2)
plt.plot(x, y)

# Datos para el tercer gráfico (ventas)
x = np.array([0, 1, 2, 3])
y = np.array([3, 8, 1, 10])

# Crear el tercer subgráfico, en la posición (2, 3, 3): 2 filas, 3 columnas, tercer gráfico
plt.subplot(2, 3, 3)
plt.plot(x, y)

# Datos para el cuarto gráfico (ingresos)
x = np.array([0, 1, 2, 3])
y = np.array([10, 20, 30, 40])

# Crear el cuarto subgráfico, en la posición (2, 3, 4): 2 filas, 3 columnas, cuarto gráfico
plt.subplot(2, 3, 4)
plt.plot(x, y)

# Datos para el quinto gráfico (ventas)
x = np.array([0, 1, 2, 3])
y = np.array([3, 8, 1, 10])

# Crear el quinto subgráfico, en la posición (2, 3, 5): 2 filas, 3 columnas, quinto gráfico
plt.subplot(2, 3, 5)
plt.plot(x, y)

# Datos para el sexto gráfico (ingresos)
x = np.array([0, 1, 2, 3])
y = np.array([10, 20, 30, 40])

# Crear el sexto subgráfico, en la posición (2, 3, 6): 2 filas, 3 columnas, sexto gráfico
plt.subplot(2, 3, 6)
plt.plot(x, y)

# Mostrar todos los subgráficos
plt.show()

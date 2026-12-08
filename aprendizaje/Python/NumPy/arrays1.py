import numpy as np

# Definimos un array tridimensional de forma 2x2x3
mi_array = np.array([[[1, 2, 3], [4, 5, 6]],
                     [[7, 8, 9], [10, 11, 12]]])

# Imprimir el número 8 dentro del array
# Para acceder al número 8, tenemos que hacerlo mediante índices
# El primer índice '1' accede a la segunda "sub-matriz", el segundo índice '0' accede a la primera fila de la sub-matriz
# El tercer índice '1' selecciona el segundo valor de esa fila, que es 8.
print(mi_array[1, 0, 1])  # Salida: 8

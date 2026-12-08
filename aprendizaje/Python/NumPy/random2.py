from numpy import random

# Genera un array de 20 números enteros aleatorios entre 0 y 9 (inclusive)
# Esto genera 20 valores aleatorios de tipo entero en el rango [0, 10)
numeros_enteros = random.randint(10, size=(20))
print("Array de 20 números enteros aleatorios entre 0 y 9:")
print(numeros_enteros)

# Genera un array de 3x5 con números enteros aleatorios entre 0 y 9
# Esto genera una matriz de 3 filas y 5 columnas, con números en el rango [0, 10)
numeros_2d = random.randint(10, size=(3, 5))
print("\nArray de 3x5 números enteros aleatorios entre 0 y 9:")
print(numeros_2d)

# Genera una matriz de 1x5 de números decimales aleatorios entre 0 y 1
# Esto crea una matriz de 1 fila y 5 columnas, con números flotantes en el rango [0, 1)
numeros_decimales = random.rand(5)
print("\nMatriz de 1x5 de números decimales aleatorios entre 0 y 1:")
print(numeros_decimales)

# Genera una matriz de 3x5 de números decimales aleatorios entre 0 y 1
# Esto crea una matriz de 3 filas y 5 columnas, con números flotantes en el rango [0, 1)
numeros_decimales_2d = random.rand(3, 5)
print("\nMatriz de 3x5 de números decimales aleatorios entre 0 y 1:")
print(numeros_decimales_2d)

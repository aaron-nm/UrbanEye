import numpy as np

# Concatenar dos arrays unidimensionales
arr1 = np.array([1, 2, 3])
arr2 = np.array([4, 5, 6])

# Concatenación de arr1 y arr2 en una sola dimensión
arr = np.concatenate((arr1, arr2))
print("Concatenación de dos arrays unidimensionales:")
print(arr)  # Resultado: [1 2 3 4 5 6]

# Concatenar dos arrays bidimensionales
arr1 = np.array([[1, 2], [3, 4]])
arr2 = np.array([[7, 8], [9, 10]])

# Concatenación de arr1 y arr2 a lo largo del eje 1 (columnas)
arr = np.concatenate((arr1, arr2), axis=1)
print("\nConcatenación de arrays bidimensionales a lo largo del eje 1 (columnas):")
print(arr)
# Resultado esperado:
# [[ 1  2  7  8]
#  [ 3  4  9 10]]

# Concatenar y dividir un array
arr1 = np.array([1, 2, 3])
arr2 = np.array([4, 5, 6])

# Concatenar los arrays arr1 y arr2 en un solo array
arr = np.concatenate((arr1, arr2))

# Dividir el array resultante en 3 partes iguales
newarr = np.array_split(arr, 3)
print("\nDivisión del array en 3 partes iguales:")
print(newarr)  # Resultado: [array([1, 2]), array([3, 4]), array([5, 6])]

# Buscar la posición del número 4 en el array
x = np.where(arr == 4)
print("\nPosición del número 4 en el array:")
print(x)  # Resultado: (array([3]),)

# Ordenar el array
arr = np.array([5, 4, 8, 9, 6, 5, 4, 7, 2, 3, 1, 0, 2, 5])
print("\nArray ordenado:")
print(np.sort(arr))  # Resultado: [0 1 2 2 3 4 4 5 5 5 6 7 8 9]

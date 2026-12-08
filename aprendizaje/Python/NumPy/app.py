import numpy as np

# Crear un array unidimensional con 5 elementos
arr = np.array([1, 2, 3, 4, 5])
print("Array unidimensional (arr):")
print(arr)  # Salida: [1 2 3 4 5]
print()

# Crear una matriz 3x3 (matriz bidimensional)
mat = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
print("Matriz 3x3 (mat):")
print(mat)
print("Tipo de mat:", type(mat))  # Mostramos el tipo de la variable
print()

# Crear un array de ceros con 4 elementos
zeros = np.zeros(4)
print("Array de ceros (zeros):")
print(zeros)  # Salida: [0. 0. 0. 0.]
print()

# Crear un array de unos con 5 elementos
ones = np.ones(5)
print("Array de unos (ones):")
print(ones)  # Salida: [1. 1. 1. 1. 1.]
print()

# Crear un array con valores desde 0 hasta 12, con un paso de 3
arange = np.arange(0, 12, 3)
print("Array con valores de 0 a 12 (arange) con paso 3:")
print(arange)  # Salida: [ 0  3  6  9]
print()

# Crear un array con 5 valores equidistantes entre 0 y 10
lines = np.linspace(0, 10, 5)
print("Array con valores equidistantes de 0 a 10 (lines):")
print(lines)  # Salida: [ 0.   2.5  5.   7.5 10. ]
print()

# Crear una matriz identidad de 3x3
print("Matriz identidad 3x3:")
print(np.eye(3))  # Salida: [[1. 0. 0.], [0. 1. 0.], [0. 0. 1.]]
print()

# Generar números aleatorios en un array de 2 elementos
random_array_1d = np.random.rand(2)
print("Array aleatorio unidimensional:")
print(random_array_1d)  # Salida: números aleatorios
print()

# Generar un array 2x5 con números aleatorios
random_array_2d = np.random.rand(2, 5)
print("Array aleatorio 2x5:")
print(random_array_2d)  # Salida: números aleatorios en una matriz 2x5
print()

# Operaciones element-wise entre arrays
a = np.array([1, 2, 3])
b = np.array([4, 5, 6])

# Sumar los arrays
print("Suma de arrays a + b:")
print(a + b)  # Salida: [5 7 9]

# Restar los arrays
print("Resta de arrays a - b:")
print(a - b)  # Salida: [-3 -3 -3]

# Multiplicar los arrays
print("Multiplicación de arrays a * b:")
print(a * b)  # Salida: [ 4 10 18]

# Dividir los arrays
print("División de arrays a / b:")
print(a / b)  # Salida: [0.25 0.4  0.5 ]
print()

# Multiplicar un array por un escalar
print("Multiplicación del array a por un escalar (5):")
print(a * 5)  # Salida: [ 5 10 15]
print()

# Acceso a elementos dentro de un array
print("Acceder al primer elemento del array a:")
print(a[0])  # Salida: 1

# Acceder a un rango de elementos
print("Acceder al primer rango del array a (a[0:1]):")
print(a[0:1])  # Salida: [1]

# Acceder a filas y columnas de una matriz
print("Acceder a la primera fila de la matriz (mat[0]):")
print(mat[0])  # Salida: [1 2 3]

# Acceder a un valor específico dentro de la matriz
print("Acceder a un valor específico de la matriz (mat[0][1]):")
print(mat[0][1])  # Salida: 2

# Acceder a un rango de filas y columnas en la matriz
print("Acceder a un rango de filas y columnas en la matriz (mat[:2, 1:3]):")
print(mat[:2, 1:3])  # Salida: [[2 3], [5 6]]
print()

# Ver la forma (dimensiones) de la matriz
print("Dimensiones de la matriz mat (shape):")
print(mat.shape)  # Salida: (3, 3)

# Ver el número total de elementos en la matriz
print("Número total de elementos en la matriz (size):")
print(mat.size)  # Salida: 9

# Ver el tipo de datos de los elementos en la matriz
print("Tipo de datos de los elementos en la matriz (dtype):")
print(mat.dtype)  # Salida: int64
print()

# Crear un array con un tipo de dato específico (float)
dtypetest = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]], dtype='float')
print("Matriz con tipo de datos float (dtypetest):")
print(dtypetest)
print("Tipo de datos de dtypetest:", dtypetest.dtype)  # Salida: float64
print()

# Cambiar la forma de un array de 1D a 2D (reshape)
lista = np.array([1, 2, 3, 4, 5, 6])
print("Array de 1D (lista):")
print(lista)  # Salida: [1 2 3 4 5 6]
print("Array con nueva forma 2x3 (reshape):")
print(lista.reshape(2, 3))  # Salida: [[1 2 3], [4 5 6]]

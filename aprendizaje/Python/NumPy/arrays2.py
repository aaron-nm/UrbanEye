import numpy as np

# Crear un array bidimensional de 2x4
miarray = np.array([[1, 2, 3, 4], [5, 6, 7, 8]])

# Mostrar las dimensiones del array y el propio array
print("Dimensiones del array:", np.shape(miarray))  # Muestra la forma del array (2 filas, 4 columnas)
print("Contenido del array:")
print(miarray)

# Si descomentamos el siguiente código, podríamos cambiar la forma del array a 4x2
# miarray = miarray.reshape(4, 2)
# print("Array remodelado (4x2):")
# print(miarray)

# Mostrar las filas del array de forma individual (uno por uno)
print("\nMostrando las filas del array:")
for fila in miarray:
    print(fila)  # Muestra cada fila por separado

# Crear un array tridimensional de tamaño 2x2x3
mi_array = np.array([[[1, 2, 3], [4, 5, 6]],
                     [[7, 8, 9], [10, 11, 12]]])

# Mostrar un array tridimensional. Tantos bucles como dimensiones tenga el array.
print("\nMostrando el array tridimensional (mostrando filas):")
for matriz in mi_array:  # Itera sobre las "capas" del array (en este caso, dos matrices 2x3)
    for fila in matriz:  # Itera sobre las filas de cada capa
        print(fila)  # Muestra cada fila de las "capas" por separado

# Mostrar todos los elementos del array tridimensional
print("\nMostrando todos los elementos del array tridimensional:")
for matriz in mi_array:
    for fila in matriz:
        for elemento in fila:  # Accede a cada elemento de la fila
            print(elemento)  # Muestra cada elemento de la fila

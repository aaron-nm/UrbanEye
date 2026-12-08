from numpy import random

# Genera 5 números aleatorios enteros entre 0 y 9 (inclusive)
print("Generando 5 números enteros aleatorios entre 0 y 9:")
for z in range(5):
    numero = random.randint(10)  # Genera un número aleatorio entre 0 y 9
    print(numero)

# Genera 5 números decimales aleatorios entre 0 y 1, los redondea a 3 decimales y les suma 5
print("\nGenerando 5 números decimales aleatorios entre 0 y 1, con +5:")
for z in range(5):
    numero = random.rand()  # Genera un número decimal aleatorio entre 0 y 1
    print(round(numero, 3) + 5)  # Redondea a 3 decimales y le suma 5

# Importamos las bibliotecas necesarias
import matplotlib.pyplot as plt  # Para crear gráficos
import pandas as pd  # Para trabajar con DataFrames y manejar datos

# Datos de redes sociales en 2020
fbk = ['Facebook', 2499, True, 2006]  # Datos de Facebook: Nombre, Cantidad de usuarios (en millones), Si es FBK (True/False), Año de lanzamiento
twt = ['Twitter', 339, False, 2006]   # Datos de Twitter
ig = ['Instagram', 1000, True, 2010]  # Datos de Instagram
yt = ['YouTube', 2000, False, 2005]   # Datos de YouTube
lkn = ['LinkedIn', 663, False, 2003]  # Datos de LinkedIn
wsp = ['WhatsApp', 1600, True, 2009] # Datos de WhatsApp

# Lista con los datos de las redes sociales
lista_rrss = [fbk, twt, ig, yt, lkn, wsp]

# Crear un DataFrame a partir de la lista de datos
df_rrss = pd.DataFrame(lista_rrss,
                       columns=['Nombre', 'Cantidad', 'ES_FBK', 'AÑO'])

# Mostrar el DataFrame generado (opcional, para ver los datos)
print(df_rrss)

# Crear un gráfico de pastel (Pie Chart) con los datos
# df_rrss['Cantidad'] define los tamaños de las "porciones" del pastel
# df_rrss['Nombre'] se usa para etiquetar las porciones del gráfico
# Los colores se especifican con códigos hexadecimales para cada porción
plt.pie(df_rrss['Cantidad'], 
        labels=df_rrss['Nombre'],
        colors=['#0000FF', '#00FFFF', '#FF00FF', '#FF0000', '#000000', '#008000'])

# Mostrar el gráfico generado
plt.show()

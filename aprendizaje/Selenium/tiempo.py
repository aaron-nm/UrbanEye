# Importamos las bibliotecas necesarias
from selenium import webdriver  # Selenium para controlar el navegador
from selenium.webdriver.chrome.service import Service  # Servicio para conectar con el chromedriver
from selenium.webdriver.chrome.options import Options  # Opciones de configuración del navegador
from selenium.webdriver.common.by import By  # Para localizar elementos en la página
from selenium.webdriver.common.keys import Keys  # Para enviar teclas como 'Enter'
from selenium.webdriver.support import expected_conditions as EC  # Para esperar condiciones en los elementos
import time  # Para hacer pausas en el código
import pandas as pd  # Para trabajar con DataFrames y almacenar los datos
from selenium.webdriver.support.wait import WebDriverWait  # Para esperar de forma explícita a que los elementos estén listos

# Configuración del navegador: opciones para personalizar su comportamiento
options = Options()
options.add_argument('--start-maximized')  # Iniciar el navegador maximizado
options.add_argument('--disable-extensions')  # Deshabilitar extensiones para mejorar el rendimiento

# Especificamos la ruta del chromedriver, debe ser compatible con la versión de Chrome instalada
driver_path = "C:\\TU_RUTA_HACIA_CHROMEDRIVER_AQUI\\chromedriver-win64\\chromedriver.exe"

# Creamos el objeto Service con la ruta del chromedriver
service = Service(driver_path)

# Iniciamos el navegador con las opciones y el servicio configurados
driver = webdriver.Chrome(service=service, options=options)

# Hacemos una pausa corta para que el navegador cargue correctamente
time.sleep(1)

# Accedemos al sitio web de Eltiempo
driver.get("https://eltiempo.es")

# Esperamos que el primer enlace sea clickeable y lo seleccionamos (enlace de búsqueda)
WebDriverWait(driver, 5).until(
    EC.element_to_be_clickable((By.CSS_SELECTOR, 'a._3kalix4'.replace(' ', '.')))
).click()

# Esperamos que el campo de búsqueda de ciudades esté disponible y buscamos 'Madrid'
WebDriverWait(driver, 5).until(
    EC.element_to_be_clickable((By.CSS_SELECTOR, 'input#term'.replace(' ', '.')))
).send_keys('Madrid')

# Enviamos la búsqueda presionando Enter
WebDriverWait(driver, 5).until(
    EC.element_to_be_clickable((By.CSS_SELECTOR, 'input#term'.replace(' ', '.')))
).send_keys(Keys.ENTER)

# Esperamos que la ciudad seleccionada aparezca en los resultados y la seleccionamos
WebDriverWait(driver, 5).until(
    EC.element_to_be_clickable((By.CSS_SELECTOR, 'i.icon.icon-sm.icon-city'.replace(' ', '.')))
).click()

# Esperamos que los datos del clima de mañana estén disponibles y los seleccionamos
WebDriverWait(driver, 5).until(
    EC.element_to_be_clickable((By.XPATH, '/html/body/div[8]/div[1]/div[4]/div/main/section[3]/section/section/ul/li[2]/h2/a'))
).click()

# Esperamos que los detalles del clima se muestren correctamente
WebDriverWait(driver, 5).until(
    EC.element_to_be_clickable((By.XPATH, '/html/body/div[8]/div[1]/div[4]/div/main/section[3]/article/ul/li[2]/ul'))
)

# Extraemos el texto de las columnas que contienen la información meteorológica
texto_columnas = driver.find_element(By.XPATH, '/html/body/div[8]/div[1]/div[4]/div/main/section[3]/article/ul/li[2]/ul')
texto_columnas = texto_columnas.text

# Procesamos el texto para separar los datos de las horas, temperaturas, viento y nubes
tiempo_hoy = texto_columnas.split('\n')[1:-1]

# Inicializamos listas vacías para almacenar los datos
horas = list()
temp = list()
viento = list()
nubes = list()

# Recorremos el texto dividido y extraemos los datos correspondientes
for i in range(0, len(tiempo_hoy), 4):
    horas.append(tiempo_hoy[i + 1])   # Hora
    temp.append(tiempo_hoy[i])        # Temperatura
    viento.append(tiempo_hoy[i + 2]) # Velocidad del viento
    nubes.append(tiempo_hoy[i + 1])  # Nubes

# Creamos un DataFrame de Pandas con los datos obtenidos
df = pd.DataFrame({'Horas': horas, 'Temperatura': temp, 'Vel_Viento': viento, 'Nubes': nubes})

# Imprimimos el DataFrame con la información del clima
print(df)

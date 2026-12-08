# Importamos las bibliotecas necesarias
from IPython.core.release import author  # Este import no se usa en el código actual, se puede eliminar
from selenium import webdriver  # Selenium es la librería que usaremos para controlar el navegador
from selenium.webdriver.chrome.service import Service  # Necesario para configurar el 'chromedriver' con Selenium

# Especificamos la URL que queremos abrir en el navegador
web = 'https://audible.com/search'

# Ruta al archivo 'chromedriver'.
# Además, el chromedriver debe ser de la misma versión que tu navegador Chrome
driver_path = "C:\\TU_RUTA_HACIA_CHROMEDRIVER_AQUI\\chromedriver-win64\\chromedriver.exe"

# Configuramos el servicio para el driver de Chrome
service = Service(executable_path=driver_path)

# Iniciamos el navegador Chrome a través de Selenium
# Este paso lanza una instancia del navegador de forma controlada
driver = webdriver.Chrome(service=service)

# Abrimos la página web que queremos analizar (en este caso, Audible)
driver.get(web)

# Localizamos todos los elementos que contienen los productos en la página
# Usamos 'xpath' para encontrar estos elementos. XPath es una forma de identificar elementos dentro del HTML.
products = driver.find_elements(by='xpath', value='//li[contains(@class, "productListItem")]')

# Ahora recorremos cada uno de los productos encontrados en la página
for product in products:
    # Extraemos el título de cada producto. Buscamos el elemento que contiene el título dentro de cada 'product'.
    title = product.find_element(by='xpath', value='.//h3[contains(@class, "bc-heading")]').text
    print("Title: ", title)

    # Extraemos el autor de cada producto. Buscamos el texto dentro de la etiqueta que contiene el autor.
    author = product.find_element(by='xpath', value='.//li[contains(@class, "authorLabel")]').text
    print("Author: ", author)

    # Extraemos la duración del producto. Esto puede ser útil para saber cuánto tiempo dura un audiolibro.
    runtime = product.find_element(by='xpath', value='.//li[contains(@class, "runtimeLabel")]').text
    print("Runtime: ", runtime)

# Finalmente, cerramos el navegador después de obtener la información necesaria
driver.quit()

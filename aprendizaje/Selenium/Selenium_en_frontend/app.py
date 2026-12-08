# Importamos las bibliotecas necesarias
from flask import Flask, render_template  # Flask para crear la aplicación web
from selenium import webdriver  # Selenium para controlar el navegador
from selenium.webdriver.chrome.service import Service  # Servicio para conectar con el chromedriver
from webdriver_manager.chrome import ChromeDriverManager  # Para gestionar la instalación de ChromeDriver

# Creamos una aplicación Flask
app = Flask(__name__)

# Función para obtener datos de Audible utilizando Selenium
def obtener_datos_selenium():
    # URL de la página que vamos a automatizar
    web = 'https://audible.com/search'

    # Instalamos automáticamente el ChromeDriver usando webdriver_manager
    driver_path = ChromeDriverManager().install()
    service = Service(executable_path=driver_path)

    # Inicializamos el navegador
    driver = webdriver.Chrome(service=service)

    # Abrimos la página web
    driver.get(web)

    # Localizamos todos los productos de la página utilizando XPath
    products = driver.find_elements(by='xpath', value='//li[contains(@class, "productListItem")]')

    # Creamos una lista para almacenar los datos extraídos
    data = []
    for product in products:
        # Extraemos el título del producto
        title = product.find_element(by='xpath', value='.//h3[contains(@class, "bc-heading")]').text

        # Extraemos el autor, limpiando el texto para eliminar "By:"
        author = product.find_element(by='xpath', value='.//li[contains(@class, "authorLabel")]').text
        author = author.replace("By:", "").strip()

        # Extraemos la duración del producto y limpiamos el texto
        runtime = product.find_element(by='xpath', value='.//li[contains(@class, "runtimeLabel")]').text
        runtime = runtime.replace("Length:", "").strip()

        # Agregamos los datos del producto a la lista
        data.append({"title": title, "author": author, "runtime": runtime})

    # Cerramos el navegador después de obtener los datos
    driver.quit()

    # Devolvemos los datos extraídos
    return data

# Ruta principal de la aplicación web
@app.route('/')
def index():
    # Llamamos a la función para obtener los datos de Audible
    tareas = obtener_datos_selenium()

    # Renderizamos la plantilla HTML y pasamos los datos obtenidos
    return render_template('index.html', tareas=tareas)

# Si el archivo se ejecuta directamente, arrancamos el servidor de Flask
if __name__ == '__main__':
    app.run(debug=True)

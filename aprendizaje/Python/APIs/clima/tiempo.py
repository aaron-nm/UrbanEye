import json

from flask import Flask, render_template, jsonify
import requests

app = Flask(__name__)

@app.route('/')
def index():
    # http://el-tiempo.net/api fuente de la api del tiempo
    # Petición a la API pública de el-tiempo.net
    pronostico = requests.get('https://www.el-tiempo.net/api/json/v2/home')

    if pronostico.status_code == 200:
        # Obtener el JSON de la respuesta
        data = pronostico.json()

        # Extraer las ciudades del JSON
        ciudades = data.get('ciudades', [])

        #Convertir objeto a json
        x = ciudades[1]
        print("Es X un objeto?: " + str(isinstance(x, object)))
        print(json.dumps(x))

        return render_template('index.html', ciudades=ciudades, x=x)
    else:
        return jsonify({'error': 'No se pudo obtener el pronóstico.'}), 500

if __name__ == '__main__':
    app.run(debug=True)

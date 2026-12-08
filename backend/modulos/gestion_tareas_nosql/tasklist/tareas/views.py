# Importamos varias librerías necesarias para manejar el contenido de la aplicación:
# - ObjectId para manejar el ID de los documentos en MongoDB
from bson import ObjectId 
# - Funciones de Django como render, redirect y HttpResponse
from django.shortcuts import render, redirect
from django.contrib import messages
from io import BytesIO
# - Matplotlib para generar gráficos
import matplotlib.pyplot as plt
import base64
from .models import Tarea
from django.http import HttpResponse

# Vista para agregar una tarea
def agregar_tarea(request):
    """
    Esta vista maneja la creación de una nueva tarea. 
    Si la solicitud es POST, intenta obtener la descripción de la tarea desde el formulario 
    y la guarda en la base de datos de MongoDB. Si es una solicitud GET, simplemente renderiza el formulario.
    """
    if request.method == 'POST':
        nueva_tarea = request.POST.get('descripcion', '').strip()  # Obtiene el valor del input

        if nueva_tarea:  # Asegura que la tarea no esté vacía
            Tarea.objects.create(nombre=nueva_tarea, completada=False)  # Crea la tarea en MongoDB
            return redirect('lista_tareas')  # Redirige a la lista de tareas

    return render(request, 'tareas/agregar.html')  # Si la solicitud es GET, muestra el formulario de agregar tarea

def lista_tareas(request):
    """
    Esta vista muestra la lista de tareas. 
    Obtiene todas las tareas de la base de datos y las clasifica en completadas y por hacer. 
    Además, genera un gráfico de pastel que muestra la proporción entre tareas completadas y pendientes.
    """
    tareas = Tarea.objects.all()  # Obtiene todas las tareas de la base de datos

    # Asegurarse de que haya tareas en la base de datos
    total_tareas = tareas.count()
    if total_tareas > 0:
        tareas_completadas = tareas.filter(completada=True)
        tareas_por_hacer = tareas.filter(completada=False)

        # Genera el gráfico de pastel mostrando la cantidad de tareas completadas vs pendientes
        grafico_url = grafico_pastel(tareas_completadas, tareas_por_hacer)
    else:
        tareas_completadas = []
        tareas_por_hacer = []
        grafico_url = None  # No se genera gráfico si no hay tareas

    # Renderiza la plantilla y pasa los datos de las tareas y el gráfico
    return render(request, 'tareas/lista.html', {
        'tareas_por_hacer': tareas_por_hacer,
        'tareas_completadas': tareas_completadas,
        'grafico_url': grafico_url
    })

def grafico_pastel(tareas_completadas, tareas_por_hacer):
    """
    Esta función genera un gráfico de pastel que muestra el porcentaje de tareas completadas 
    y tareas pendientes. El gráfico se convierte en una imagen base64 para ser embebida en la plantilla HTML.
    """
    sizes = [tareas_completadas.count(), tareas_por_hacer.count()]

    if sum(sizes) == 0:
        return None  # Si no hay tareas, no se genera el gráfico

    # Crear gráfico de pastel con Matplotlib
    labels = ['Completadas', 'Por Hacer']
    sizes = [tareas_completadas.count(), tareas_por_hacer.count()]

    #plt.figure(figsize=(5, 5))  # Se puede ajustar el tamaño
    plt.figure(figsize=(10, 6))  # Tamaño del gráfico
    plt.pie(sizes, labels=labels, autopct='%1.1f%%', startangle=90)  # Gráfico de pastel
    plt.axis('equal')  # Asegura que el gráfico sea circular

    # Guardamos el gráfico en un buffer de memoria y lo convertimos a base64
    buffer = BytesIO()
    plt.savefig(buffer, format='png')
    buffer.seek(0)
    grafico_url = base64.b64encode(buffer.read()).decode('utf-8')  # Convierte la imagen a base64
    buffer.close()

    return grafico_url  # Devuelve el gráfico en formato base64

# Vista para marcar una tarea como completada
def marcar_completada(request, tarea_id):
    """
    Esta vista marca una tarea como completada. 
    Recibe el ID de la tarea desde la URL, la busca en la base de datos y cambia su estado a completada.
    Si la tarea no existe o el ID es inválido, devuelve un error 404.
    """
    try:
        tarea_id_obj = ObjectId(tarea_id)  # Convierte el ID de tarea en un ObjectId
        tarea = Tarea.objects.get(id=tarea_id_obj)  # Busca la tarea en la base de datos
        tarea.completada = True  # Marca la tarea como completada
        tarea.save()  # Guarda los cambios
    except (Tarea.DoesNotExist, bson.errors.InvalidId):  # Si la tarea no existe o el ID es inválido
        return HttpResponse("Tarea no encontrada", status=404)

    return redirect('lista_tareas')  # Redirige de vuelta a la lista de tareas

# Vista para eliminar una tarea
def eliminar_tarea(request, tarea_id):
    """
    Esta vista elimina una tarea. Recibe el ID de la tarea desde la URL, la busca y la elimina.
    Si no se encuentra la tarea o el ID es inválido, se muestra un mensaje de error.
    """
    try:
        tarea_id_obj = ObjectId(tarea_id)  # Convierte el ID en un ObjectId
        tarea = Tarea.objects.get(id=tarea_id_obj)  # Busca la tarea en la base de datos
        tarea.delete()  # Elimina la tarea de la base de datos
    except (Tarea.DoesNotExist, bson.errors.InvalidId):  # Si la tarea no existe o el ID es inválido
        messages.error(request, f"No se encontró la tarea con ID: {tarea_id}")  # Muestra un mensaje de error

    return redirect('lista_tareas')  # Redirige de vuelta a la lista de tareas

# Importa los módulos necesarios
from django.shortcuts import render, redirect
from django.db import DatabaseError, connection  # Importa DatabaseError para manejar errores de BD
from django.http import HttpResponse  # Importa HttpResponse para manejar respuestas HTTP
from .models import Tarea  # Importa el modelo Tarea
from io import BytesIO  # Importa BytesIO para trabajar con imágenes en memoria
import matplotlib.pyplot as plt  # Importa matplotlib para generar gráficos
import base64  # Importa base64 para convertir gráficos en cadena

# Vista que muestra la lista de tareas
def lista_tareas(request):
    tareas = Tarea.objects.all()  # Obtiene todas las tareas de la base de datos

    # Asegura que haya tareas antes de intentar calcular y generar un gráfico
    total_tareas = tareas.count()
    if total_tareas > 0:
        # Filtra las tareas completadas y las que aún están por hacer
        tareas_completadas = tareas.filter(completada=True)
        tareas_por_hacer = tareas.filter(completada=False)

        # Genera un gráfico de pastel con las tareas
        grafico_url = grafico_pastel(tareas_completadas, tareas_por_hacer)
    else:
        tareas_completadas = []
        tareas_por_hacer = []
        grafico_url = None  # No genera gráfico si no hay tareas

    # Pasa los datos de las tareas y el gráfico al contexto de la plantilla
    return render(request, 'tareas/lista.html', {
        'tareas_por_hacer': tareas_por_hacer,
        'tareas_completadas': tareas_completadas,
        'grafico_url': grafico_url
    })

# Función que genera un gráfico de pastel para las tareas completadas vs por hacer
def grafico_pastel(tareas_completadas, tareas_por_hacer):
    sizes = [tareas_completadas.count(), tareas_por_hacer.count()]

    # Si no hay tareas, no se genera el gráfico
    if sum(sizes) == 0:
        return None

    # Etiquetas para el gráfico
    labels = ['Completadas', 'Por Hacer']

    # Crea el gráfico de pastel
    plt.figure(figsize=(10, 6))  # Ajusta el tamaño de la figura
    plt.pie(sizes, labels=labels, autopct='%1.1f%%', startangle=90)
    plt.axis('equal')  # Hace que el gráfico sea un círculo perfecto

    # Guarda el gráfico en memoria (BytesIO) para enviarlo como base64 a la plantilla
    buffer = BytesIO()
    plt.savefig(buffer, format='png')  # Guarda el gráfico en el buffer en formato PNG
    buffer.seek(0)  # Mueve el puntero al principio del buffer
    grafico_url = base64.b64encode(buffer.read()).decode('utf-8')  # Codifica la imagen en base64
    buffer.close()

    return grafico_url  # Devuelve la URL del gráfico codificada en base64

# Vista para agregar una nueva tarea
def agregar_tarea(request):
    if request.method == 'POST':
        descripcion = request.POST.get('descripcion', '').strip()  # Obtiene la descripción de la tarea

        # Si la descripción está vacía, redirige a la lista de tareas sin agregar nada
        if not descripcion:
            return redirect('lista_tareas')

        # Crea y guarda la nueva tarea en la base de datos
        Tarea.objects.create(descripcion=descripcion)
        return redirect('lista_tareas')  # Redirige a la lista de tareas

    return render(request, 'tareas/agregar.html')  # Si es un GET, muestra el formulario de agregar tarea

# Vista para eliminar una tarea
def eliminar_tarea(request, tarea_id):
    try:
        tarea = Tarea.objects.get(id=tarea_id)  # Intenta obtener la tarea por su ID
        tarea.delete()  # Si la encuentra, la elimina
    except DatabaseError:  # Si hay un error en la base de datos
        return HttpResponse("No se pudo eliminar la tarea: La base de datos no está disponible.", status=503)
    return redirect('lista_tareas')  # Redirige a la lista de tareas

# Vista para marcar una tarea como completada
def marcar_completada(request, tarea_id):
    try:
        tarea = Tarea.objects.get(id=tarea_id)  # Busca la tarea por su ID
        tarea.completada = True  # Marca la tarea como completada
        tarea.save()  # Guarda los cambios en la base de datos
    except Tarea.DoesNotExist:  # Si no se encuentra la tarea
        return HttpResponse("Tarea no encontrada", status=404)

    return redirect('lista_tareas')  # Redirige a la lista de tareas

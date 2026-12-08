import base64
from django import template

register = template.Library()

@register.filter
def base64encode(value):
    """Convierte la imagen a Base64 para usarla en un tag <img>"""
    return base64.b64encode(value).decode('utf-8')
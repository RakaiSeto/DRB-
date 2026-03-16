import json

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST


def _credentials_configured() -> bool:
    return bool(settings.ADMIN_PANEL_USERNAME and settings.ADMIN_PANEL_PASSWORD)


def _is_admin_authenticated(request) -> bool:
    return request.session.get("admin_authenticated") is True


@require_GET
def session_status(request):
    return JsonResponse({"authenticated": _is_admin_authenticated(request)})


@csrf_exempt
@require_POST
def login(request):
    if not _credentials_configured():
        return JsonResponse({"message": "Admin credentials are not configured"}, status=503)

    try:
        payload = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    username = payload.get("username", "")
    password = payload.get("password", "")

    if username == settings.ADMIN_PANEL_USERNAME and password == settings.ADMIN_PANEL_PASSWORD:
        request.session["admin_authenticated"] = True
        return JsonResponse({"authenticated": True})

    request.session.pop("admin_authenticated", None)
    return JsonResponse({"message": "Username atau password salah"}, status=401)


@csrf_exempt
@require_POST
def logout(request):
    request.session.pop("admin_authenticated", None)
    return JsonResponse({"authenticated": False})

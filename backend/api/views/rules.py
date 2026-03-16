import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from api.models.rules import ManulifeRule, RangeRule, RuleCategory


def _is_admin_authenticated(request) -> bool:
    return request.session.get("admin_authenticated") is True


def _to_number(value):
    return float(value)


def _serialize_range(rule: RangeRule):
    return {
        "id": str(rule.id),
        "startYear": _to_number(rule.start_year),
        "endYear": _to_number(rule.end_year),
        "multiplier": _to_number(rule.multiplier),
    }


def _serialize_manulife(rule: ManulifeRule):
    return {
        "id": str(rule.id),
        "startYear": _to_number(rule.start_year),
        "endYear": _to_number(rule.end_year),
        "optionName": rule.option_name,
        "contributionNominal": _to_number(rule.contribution_nominal),
    }


def _parse_payload(request):
    try:
        return json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return None


def _require_admin(request):
    if not _is_admin_authenticated(request):
        return JsonResponse({"message": "Unauthorized"}, status=401)
    return None


@require_http_methods(["GET", "POST"])
@csrf_exempt
def pesangon_rules(request):
    return _handle_range_rules(request, RuleCategory.PESANGON)


@require_http_methods(["GET", "POST"])
@csrf_exempt
def penghargaan_rules(request):
    return _handle_range_rules(request, RuleCategory.PENGHARGAAN)


@require_http_methods(["PUT", "DELETE"])
@csrf_exempt
def pesangon_rule_detail(request, rule_id):
    return _handle_range_rule_detail(request, RuleCategory.PESANGON, rule_id)


@require_http_methods(["PUT", "DELETE"])
@csrf_exempt
def penghargaan_rule_detail(request, rule_id):
    return _handle_range_rule_detail(request, RuleCategory.PENGHARGAAN, rule_id)


@require_http_methods(["GET", "POST"])
@csrf_exempt
def manulife_rules(request):
    if request.method == "GET":
        rules = ManulifeRule.objects.all()
        return JsonResponse([_serialize_manulife(rule) for rule in rules], safe=False)

    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    payload = _parse_payload(request)
    if payload is None:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    try:
        rule = ManulifeRule.objects.create(
            start_year=payload["startYear"],
            end_year=payload["endYear"],
            option_name=payload["optionName"],
            contribution_nominal=payload["contributionNominal"],
            order=(ManulifeRule.objects.count() + 1),
        )
    except KeyError:
        return JsonResponse({"message": "Incomplete request payload"}, status=400)

    return JsonResponse(_serialize_manulife(rule), status=201)


@require_http_methods(["PUT", "DELETE"])
@csrf_exempt
def manulife_rule_detail(request, rule_id):
    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    try:
        rule = ManulifeRule.objects.get(pk=rule_id)
    except ManulifeRule.DoesNotExist:
        return JsonResponse({"message": "Rule not found"}, status=404)

    if request.method == "DELETE":
        rule.delete()
        return JsonResponse({}, status=204)

    payload = _parse_payload(request)
    if payload is None:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    try:
        rule.start_year = payload["startYear"]
        rule.end_year = payload["endYear"]
        rule.option_name = payload["optionName"]
        rule.contribution_nominal = payload["contributionNominal"]
    except KeyError:
        return JsonResponse({"message": "Incomplete request payload"}, status=400)

    rule.save(update_fields=["start_year", "end_year", "option_name", "contribution_nominal"])
    return JsonResponse(_serialize_manulife(rule))


def _handle_range_rules(request, category):
    if request.method == "GET":
        rules = RangeRule.objects.filter(category=category)
        return JsonResponse([_serialize_range(rule) for rule in rules], safe=False)

    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    payload = _parse_payload(request)
    if payload is None:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    try:
        rule = RangeRule.objects.create(
            category=category,
            start_year=payload["startYear"],
            end_year=payload["endYear"],
            multiplier=payload["multiplier"],
            order=(RangeRule.objects.filter(category=category).count() + 1),
        )
    except KeyError:
        return JsonResponse({"message": "Incomplete request payload"}, status=400)

    return JsonResponse(_serialize_range(rule), status=201)


def _handle_range_rule_detail(request, category, rule_id):
    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    try:
        rule = RangeRule.objects.get(pk=rule_id, category=category)
    except RangeRule.DoesNotExist:
        return JsonResponse({"message": "Rule not found"}, status=404)

    if request.method == "DELETE":
        rule.delete()
        return JsonResponse({}, status=204)

    payload = _parse_payload(request)
    if payload is None:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    try:
        rule.start_year = payload["startYear"]
        rule.end_year = payload["endYear"]
        rule.multiplier = payload["multiplier"]
    except KeyError:
        return JsonResponse({"message": "Incomplete request payload"}, status=400)

    rule.save(update_fields=["start_year", "end_year", "multiplier"])
    return JsonResponse(_serialize_range(rule))

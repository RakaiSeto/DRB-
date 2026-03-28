import json
from io import BytesIO
from decimal import Decimal, InvalidOperation
import re
from pathlib import Path

from django.http import HttpResponse, JsonResponse
from django.db import IntegrityError, transaction
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from openpyxl import Workbook, load_workbook

from api.models.rules import ManulifeRule, PositionGrade, RangeRule, RuleCategory

ROMAN_GOLONGAN_PATTERN = re.compile(r"^[IVXLCDM]+$")
TEMPLATE_MANULIFE_PATH = Path(__file__).resolve().parents[2] / "TEMPLATE_MANULIFE.xlsx"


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
        "positionName": rule.golongan_code,
        "masaKerja": int(rule.masa_kerja),
        "minContributionNominal": _to_number(rule.min_contribution_nominal),
        "maxContributionNominal": _to_number(rule.max_contribution_nominal),
    }


def _serialize_position_grade(mapping: PositionGrade):
    return {
        "id": str(mapping.id),
        "positionName": mapping.position_name,
        "golonganCode": mapping.golongan_code,
    }


def _parse_payload(request):
    try:
        return json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return None


def _require_admin(request):
    # Admin protection is intentionally disabled.
    return None


def _normalize_roman_golongan(value):
    normalized = str(value or "").strip().upper()
    if not normalized or not ROMAN_GOLONGAN_PATTERN.match(normalized):
        return None
    return normalized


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
        masa_kerja = int(payload["masaKerja"])
        min_contribution_nominal = Decimal(str(payload["minContributionNominal"]))
        max_contribution_nominal = Decimal(str(payload["maxContributionNominal"]))
        position_name = str(payload["positionName"]).strip()
    except (KeyError, ValueError, TypeError, InvalidOperation):
        return JsonResponse({"message": "Incomplete request payload"}, status=400)

    if not position_name:
        return JsonResponse({"message": "Jabatan wajib diisi"}, status=400)

    if masa_kerja < 0:
        return JsonResponse({"message": "Masa kerja harus bernilai 0 atau lebih"}, status=400)

    if min_contribution_nominal > max_contribution_nominal:
        return JsonResponse({"message": "Nilai minimum tidak boleh lebih besar dari maksimum"}, status=400)

    try:
        rule = ManulifeRule.objects.create(
            golongan_code=position_name,
            masa_kerja=masa_kerja,
            min_contribution_nominal=min_contribution_nominal,
            max_contribution_nominal=max_contribution_nominal,
            order=(ManulifeRule.objects.count() + 1),
        )
    except KeyError:
        return JsonResponse({"message": "Incomplete request payload"}, status=400)
    except IntegrityError:
        return JsonResponse({"message": "Rule Manulife untuk jabatan dan masa kerja ini sudah ada"}, status=400)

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
        masa_kerja = int(payload["masaKerja"])
        min_contribution_nominal = Decimal(str(payload["minContributionNominal"]))
        max_contribution_nominal = Decimal(str(payload["maxContributionNominal"]))
        position_name = str(payload["positionName"]).strip()
    except (KeyError, ValueError, TypeError, InvalidOperation):
        return JsonResponse({"message": "Incomplete request payload"}, status=400)

    if not position_name:
        return JsonResponse({"message": "Jabatan wajib diisi"}, status=400)

    if masa_kerja < 0:
        return JsonResponse({"message": "Masa kerja harus bernilai 0 atau lebih"}, status=400)

    if min_contribution_nominal > max_contribution_nominal:
        return JsonResponse({"message": "Nilai minimum tidak boleh lebih besar dari maksimum"}, status=400)

    rule.golongan_code = position_name
    rule.masa_kerja = masa_kerja
    rule.min_contribution_nominal = min_contribution_nominal
    rule.max_contribution_nominal = max_contribution_nominal

    try:
        rule.save(
            update_fields=[
                "golongan_code",
                "masa_kerja",
                "min_contribution_nominal",
                "max_contribution_nominal",
            ]
        )
    except IntegrityError:
        return JsonResponse({"message": "Rule Manulife untuk jabatan dan masa kerja ini sudah ada"}, status=400)
    return JsonResponse(_serialize_manulife(rule))


@require_http_methods(["GET"])
def manulife_position_grades(request):
    mappings = PositionGrade.objects.all()
    return JsonResponse([_serialize_position_grade(mapping) for mapping in mappings], safe=False)


@require_http_methods(["GET", "POST"])
@csrf_exempt
def position_grades(request):
    if request.method == "GET":
        mappings = PositionGrade.objects.all()
        return JsonResponse([_serialize_position_grade(mapping) for mapping in mappings], safe=False)

    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    payload = _parse_payload(request)
    if payload is None:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    position_name = str(payload.get("positionName", "")).strip()
    golongan_code = _normalize_roman_golongan(payload.get("golonganCode"))

    if not position_name or golongan_code is None:
        return JsonResponse({"message": "Jabatan dan golongan romawi wajib diisi"}, status=400)

    try:
        mapping = PositionGrade.objects.create(position_name=position_name, golongan_code=golongan_code)
    except IntegrityError:
        return JsonResponse({"message": "Jabatan sudah ada, gunakan edit untuk mengubah golongan"}, status=400)
    return JsonResponse(_serialize_position_grade(mapping), status=201)


@require_http_methods(["PUT", "DELETE"])
@csrf_exempt
def position_grade_detail(request, mapping_id):
    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    try:
        mapping = PositionGrade.objects.get(pk=mapping_id)
    except PositionGrade.DoesNotExist:
        return JsonResponse({"message": "Mapping jabatan tidak ditemukan"}, status=404)

    if request.method == "DELETE":
        mapping.delete()
        return JsonResponse({}, status=204)

    payload = _parse_payload(request)
    if payload is None:
        return JsonResponse({"message": "Invalid request payload"}, status=400)

    position_name = str(payload.get("positionName", "")).strip()
    golongan_code = _normalize_roman_golongan(payload.get("golonganCode"))

    if not position_name or golongan_code is None:
        return JsonResponse({"message": "Jabatan dan golongan romawi wajib diisi"}, status=400)

    mapping.position_name = position_name
    mapping.golongan_code = golongan_code
    try:
        mapping.save(update_fields=["position_name", "golongan_code"])
    except IntegrityError:
        return JsonResponse({"message": "Jabatan sudah ada, gunakan nama jabatan lain"}, status=400)
    return JsonResponse(_serialize_position_grade(mapping))


@require_http_methods(["POST"])
@csrf_exempt
def position_grades_import(request):
    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    uploaded_file = request.FILES.get("file")
    if uploaded_file is None:
        return JsonResponse({"message": "File wajib diunggah"}, status=400)

    try:
        workbook = load_workbook(uploaded_file, data_only=True)
    except Exception:
        return JsonResponse({"message": "File Excel tidak valid"}, status=400)

    if "position_grades" not in workbook.sheetnames:
        return JsonResponse({"message": "Sheet 'position_grades' tidak ditemukan"}, status=400)

    sheet = workbook["position_grades"]
    rows = list(sheet.iter_rows(values_only=True))
    if not rows:
        return JsonResponse({"message": "File Excel kosong"}, status=400)

    header = [str(value).strip().lower() if value is not None else "" for value in rows[0]]
    expected_header = ["jabatan", "golongan"]

    if header != expected_header:
        return JsonResponse(
            {
                "message": "Header Excel tidak sesuai",
                "expectedHeader": expected_header,
                "actualHeader": header,
            },
            status=400,
        )

    errors = []
    success_count = 0
    seen_positions = set()

    with transaction.atomic():
        for index, row in enumerate(rows[1:], start=2):
            if len(row) < 2:
                errors.append({"row": index, "message": "Kolom tidak lengkap"})
                continue

            position_name = str(row[0] or "").strip()
            golongan_code = _normalize_roman_golongan(row[1])

            if not position_name:
                errors.append({"row": index, "message": "Jabatan wajib diisi"})
                continue

            if golongan_code is None:
                errors.append({"row": index, "message": "Golongan harus romawi"})
                continue

            normalized_position = position_name.casefold()
            if normalized_position in seen_positions:
                errors.append({"row": index, "message": "Jabatan duplikat pada file import"})
                continue

            seen_positions.add(normalized_position)

            PositionGrade.objects.update_or_create(
                position_name=position_name,
                defaults={"golongan_code": golongan_code},
            )
            success_count += 1

    return JsonResponse(
        {
            "message": "Import selesai",
            "successCount": success_count,
            "errorCount": len(errors),
            "errors": errors,
        }
    )


@require_http_methods(["GET"])
def position_grades_template(request):
    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "position_grades"

    sheet.append(["jabatan", "golongan"])
    sheet.append(["Staff", "I"])
    sheet.append(["Supervisor", "II"])

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    response = HttpResponse(
        output.getvalue(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = 'attachment; filename="position_grade_template.xlsx"'
    return response


@require_http_methods(["POST"])
@csrf_exempt
def manulife_import(request):
    unauthorized_response = _require_admin(request)
    if unauthorized_response:
        return unauthorized_response

    uploaded_file = request.FILES.get("file")
    if uploaded_file is None:
        return JsonResponse({"message": "File wajib diunggah"}, status=400)

    try:
        workbook = load_workbook(uploaded_file, data_only=True)
    except Exception:
        return JsonResponse({"message": "File Excel tidak valid"}, status=400)

    sheet = workbook.active
    if sheet.max_row < 7:
        return JsonResponse({"message": "Format template Manulife tidak sesuai"}, status=400)

    year_row = 5
    label_row = 6
    position_start_row = 7

    year_columns = []
    errors = []

    for column in range(2, sheet.max_column + 1, 2):
        year_value = sheet.cell(row=year_row, column=column).value
        if year_value in (None, ""):
            continue

        try:
            masa_kerja = int(year_value)
        except (TypeError, ValueError):
            errors.append(
                {
                    "row": year_row,
                    "message": f"Tahun kerja pada kolom {column} tidak valid",
                }
            )
            continue

        if masa_kerja < 0:
            errors.append(
                {
                    "row": year_row,
                    "message": f"Tahun kerja pada kolom {column} tidak boleh negatif",
                }
            )
            continue

        min_label = str(sheet.cell(row=label_row, column=column).value or "").strip().lower()
        max_label = str(sheet.cell(row=label_row, column=column + 1).value or "").strip().lower()
        if min_label != "min" or max_label != "max":
            errors.append(
                {
                    "row": label_row,
                    "message": f"Kolom tahun kerja {masa_kerja} harus berpasangan Min/Max",
                }
            )
            continue

        year_columns.append((masa_kerja, column, column + 1))

    if not year_columns:
        return JsonResponse({"message": "Kolom tahun kerja tidak ditemukan pada template"}, status=400)

    parsed_rules = []
    seen_rule_keys = set()

    def _parse_nominal(value):
        if value is None:
            return None

        text = str(value).strip()
        if text == "":
            return None

        normalized = text.replace(",", "")
        return Decimal(normalized)

    for row in range(position_start_row, sheet.max_row + 1):
        position_name = str(sheet.cell(row=row, column=1).value or "").strip()
        if not position_name:
            continue

        for masa_kerja, min_column, max_column in year_columns:
            min_raw = sheet.cell(row=row, column=min_column).value
            max_raw = sheet.cell(row=row, column=max_column).value

            if (min_raw in (None, "")) and (max_raw in (None, "")):
                continue

            try:
                min_nominal = _parse_nominal(min_raw)
                max_nominal = _parse_nominal(max_raw)
            except (TypeError, ValueError, InvalidOperation):
                errors.append(
                    {
                        "row": row,
                        "message": f"Nilai Min/Max tidak valid untuk {position_name} tahun kerja {masa_kerja}",
                    }
                )
                continue

            if min_nominal is None or max_nominal is None:
                errors.append(
                    {
                        "row": row,
                        "message": f"Min/Max harus terisi berpasangan untuk {position_name} tahun kerja {masa_kerja}",
                    }
                )
                continue

            if min_nominal < 0 or max_nominal < 0:
                errors.append(
                    {
                        "row": row,
                        "message": f"Nilai nominal tidak boleh negatif untuk {position_name} tahun kerja {masa_kerja}",
                    }
                )
                continue

            if min_nominal > max_nominal:
                errors.append(
                    {
                        "row": row,
                        "message": f"Min nominal tidak boleh lebih besar dari Max untuk {position_name} tahun kerja {masa_kerja}",
                    }
                )
                continue

            rule_key = (position_name.casefold(), masa_kerja)
            if rule_key in seen_rule_keys:
                errors.append(
                    {
                        "row": row,
                        "message": f"Duplikasi rule untuk {position_name} tahun kerja {masa_kerja}",
                    }
                )
                continue

            seen_rule_keys.add(rule_key)
            parsed_rules.append(
                {
                    "position_name": position_name,
                    "masa_kerja": masa_kerja,
                    "min_nominal": min_nominal,
                    "max_nominal": max_nominal,
                }
            )

    if errors:
        return JsonResponse(
            {
                "message": "Import gagal karena ada data tidak valid",
                "successCount": 0,
                "errorCount": len(errors),
                "errors": errors,
            },
            status=400,
        )

    with transaction.atomic():
        ManulifeRule.objects.all().delete()
        ManulifeRule.objects.bulk_create(
            [
                ManulifeRule(
                    golongan_code=rule["position_name"],
                    masa_kerja=rule["masa_kerja"],
                    min_contribution_nominal=rule["min_nominal"],
                    max_contribution_nominal=rule["max_nominal"],
                    order=index,
                )
                for index, rule in enumerate(parsed_rules, start=1)
            ]
        )

    return JsonResponse(
        {
            "message": "Import selesai. Data Manulife lama diganti seluruhnya",
            "successCount": len(parsed_rules),
            "errorCount": 0,
            "errors": [],
        }
    )


@require_http_methods(["GET"])
def manulife_template(request):
    if not TEMPLATE_MANULIFE_PATH.exists():
        return JsonResponse({"message": "Template Manulife tidak ditemukan"}, status=404)

    response = HttpResponse(
        TEMPLATE_MANULIFE_PATH.read_bytes(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = 'attachment; filename="TEMPLATE_MANULIFE.xlsx"'
    return response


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

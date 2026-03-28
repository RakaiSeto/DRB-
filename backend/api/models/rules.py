from django.db import models


class RuleCategory(models.TextChoices):
    PESANGON = "pesangon", "Pesangon"
    PENGHARGAAN = "penghargaan", "Penghargaan Masa Kerja"


class RangeRule(models.Model):
    category = models.CharField(max_length=32, choices=RuleCategory.choices)
    start_year = models.DecimalField(max_digits=7, decimal_places=2)
    end_year = models.DecimalField(max_digits=7, decimal_places=2)
    multiplier = models.DecimalField(max_digits=7, decimal_places=2)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["category", "order", "start_year", "id"]


class ManulifeRule(models.Model):
    golongan_code = models.CharField(max_length=32)
    masa_kerja = models.PositiveIntegerField()
    min_contribution_nominal = models.DecimalField(max_digits=16, decimal_places=2)
    max_contribution_nominal = models.DecimalField(max_digits=16, decimal_places=2)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "golongan_code", "masa_kerja", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["golongan_code", "masa_kerja"],
                name="uniq_manulife_golongan_masa_kerja",
            ),
            models.CheckConstraint(
                check=models.Q(min_contribution_nominal__gte=0),
                name="manulife_min_nominal_non_negative",
            ),
            models.CheckConstraint(
                check=models.Q(max_contribution_nominal__gte=0),
                name="manulife_max_nominal_non_negative",
            ),
            models.CheckConstraint(
                check=models.Q(max_contribution_nominal__gte=models.F("min_contribution_nominal")),
                name="manulife_max_gte_min",
            ),
        ]


class PositionGrade(models.Model):
    position_name = models.CharField(max_length=120, unique=True)
    golongan_code = models.CharField(max_length=32)

    class Meta:
        ordering = ["position_name", "id"]

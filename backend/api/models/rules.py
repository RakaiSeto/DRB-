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
    start_year = models.DecimalField(max_digits=7, decimal_places=2)
    end_year = models.DecimalField(max_digits=7, decimal_places=2)
    option_name = models.CharField(max_length=120)
    contribution_nominal = models.DecimalField(max_digits=16, decimal_places=2)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "start_year", "end_year", "option_name", "id"]

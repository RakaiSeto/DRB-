from django.db import migrations, models


def clear_existing_manulife_rules(apps, schema_editor):
    ManulifeRule = apps.get_model("api", "ManulifeRule")
    ManulifeRule.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0003_seed_rules"),
    ]

    operations = [
        migrations.CreateModel(
            name="PositionGrade",
            fields=[
                ("id", models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("position_name", models.CharField(max_length=120, unique=True)),
                ("golongan_code", models.CharField(max_length=32)),
            ],
            options={
                "ordering": ["position_name", "id"],
            },
        ),
        migrations.AddField(
            model_name="manuliferule",
            name="golongan_code",
            field=models.CharField(default="1", max_length=32),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="manuliferule",
            name="masa_kerja",
            field=models.PositiveIntegerField(default=0),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="manuliferule",
            name="max_contribution_nominal",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=16),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="manuliferule",
            name="min_contribution_nominal",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=16),
            preserve_default=False,
        ),
        migrations.RunPython(clear_existing_manulife_rules, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name="manuliferule",
            name="contribution_nominal",
        ),
        migrations.RemoveField(
            model_name="manuliferule",
            name="end_year",
        ),
        migrations.RemoveField(
            model_name="manuliferule",
            name="option_name",
        ),
        migrations.RemoveField(
            model_name="manuliferule",
            name="start_year",
        ),
        migrations.AlterModelOptions(
            name="manuliferule",
            options={"ordering": ["order", "golongan_code", "masa_kerja", "id"]},
        ),
        migrations.AddConstraint(
            model_name="manuliferule",
            constraint=models.UniqueConstraint(fields=("golongan_code", "masa_kerja"), name="uniq_manulife_golongan_masa_kerja"),
        ),
        migrations.AddConstraint(
            model_name="manuliferule",
            constraint=models.CheckConstraint(condition=models.Q(("min_contribution_nominal__gte", 0)), name="manulife_min_nominal_non_negative"),
        ),
        migrations.AddConstraint(
            model_name="manuliferule",
            constraint=models.CheckConstraint(condition=models.Q(("max_contribution_nominal__gte", 0)), name="manulife_max_nominal_non_negative"),
        ),
        migrations.AddConstraint(
            model_name="manuliferule",
            constraint=models.CheckConstraint(condition=models.Q(("max_contribution_nominal__gte", models.F("min_contribution_nominal"))), name="manulife_max_gte_min"),
        ),
    ]

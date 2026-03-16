from django.db import migrations


def seed_rules(apps, schema_editor):
    RangeRule = apps.get_model("api", "RangeRule")
    ManulifeRule = apps.get_model("api", "ManulifeRule")

    range_rules = [
        ("pesangon", "0", "1", "1", 1),
        ("pesangon", "1", "2", "2", 2),
        ("pesangon", "2", "3", "3", 3),
        ("pesangon", "3", "4", "4", 4),
        ("pesangon", "4", "5", "5", 5),
        ("pesangon", "5", "6", "6", 6),
        ("pesangon", "6", "7", "7", 7),
        ("pesangon", "7", "8", "8", 8),
        ("pesangon", "8", "999", "9", 9),
        ("penghargaan", "3", "6", "2", 1),
        ("penghargaan", "6", "9", "3", 2),
        ("penghargaan", "9", "12", "4", 3),
        ("penghargaan", "12", "15", "5", 4),
        ("penghargaan", "15", "18", "6", 5),
        ("penghargaan", "18", "21", "7", 6),
        ("penghargaan", "21", "24", "8", 7),
        ("penghargaan", "24", "999", "10", 8),
    ]

    for category, start_year, end_year, multiplier, order in range_rules:
        RangeRule.objects.create(
            category=category,
            start_year=start_year,
            end_year=end_year,
            multiplier=multiplier,
            order=order,
        )

    manulife_rules = [
        ("0", "3", "Opsi Dasar", "4000000", 1),
        ("3", "5", "Opsi A", "6000000", 2),
        ("3", "5", "Opsi B", "8000000", 3),
        ("3", "5", "Opsi C", "10000000", 4),
        ("5", "10", "Opsi Stabil", "14000000", 5),
        ("5", "10", "Opsi Plus", "18000000", 6),
        ("10", "999", "Opsi Premium", "25000000", 7),
    ]

    for start_year, end_year, option_name, contribution_nominal, order in manulife_rules:
        ManulifeRule.objects.create(
            start_year=start_year,
            end_year=end_year,
            option_name=option_name,
            contribution_nominal=contribution_nominal,
            order=order,
        )


def rollback_seed_rules(apps, schema_editor):
    RangeRule = apps.get_model("api", "RangeRule")
    ManulifeRule = apps.get_model("api", "ManulifeRule")
    RangeRule.objects.all().delete()
    ManulifeRule.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0002_manuliferule_rangerule"),
    ]

    operations = [
        migrations.RunPython(seed_rules, rollback_seed_rules),
    ]

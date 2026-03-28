from django.urls import path
from .views import health as health_views
from .views import admin_auth as admin_auth_views
from .views import rules as rules_views

urlpatterns = [
    # Health Check
    path("ping", health_views.index, name="health"),
    path("admin/session", admin_auth_views.session_status, name="admin-session"),
    path("admin/login", admin_auth_views.login, name="admin-login"),
    path("admin/logout", admin_auth_views.logout, name="admin-logout"),
    path("rules/pesangon", rules_views.pesangon_rules, name="rules-pesangon"),
    path("rules/pesangon/<int:rule_id>", rules_views.pesangon_rule_detail, name="rule-pesangon-detail"),
    path("rules/penghargaan", rules_views.penghargaan_rules, name="rules-penghargaan"),
    path("rules/penghargaan/<int:rule_id>", rules_views.penghargaan_rule_detail, name="rule-penghargaan-detail"),
    path("rules/manulife", rules_views.manulife_rules, name="rules-manulife"),
    path("rules/manulife/<int:rule_id>", rules_views.manulife_rule_detail, name="rule-manulife-detail"),
    path("rules/manulife/position-grades", rules_views.manulife_position_grades, name="rule-manulife-position-grades"),
    path("rules/manulife/import", rules_views.manulife_import, name="rule-manulife-import"),
    path("rules/manulife/template", rules_views.manulife_template, name="rule-manulife-template"),
    path("rules/position-grades", rules_views.position_grades, name="rules-position-grades"),
    path("rules/position-grades/<int:mapping_id>", rules_views.position_grade_detail, name="rule-position-grade-detail"),
    path("rules/position-grades/import", rules_views.position_grades_import, name="rule-position-grade-import"),
    path("rules/position-grades/template", rules_views.position_grades_template, name="rule-position-grade-template"),
]

from django.contrib import admin
from .models import User, Category, Expense


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'email', 'created_at']
    search_fields = ['name', 'email']


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'created_at']
    search_fields = ['name']


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'category', 'amount', 'expense_date', 'created_at']
    list_filter = ['category', 'expense_date']
    search_fields = ['user__name', 'category__name', 'description']
    date_hierarchy = 'expense_date'